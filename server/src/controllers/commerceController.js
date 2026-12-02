import EventCart from "../models/eventCartModel.js";
import RFQ from "../models/rfqModel.js";
import Consultation from "../models/consultationModel.js";
import {
  SupplierProduct,
  PurchaseOrder,
  DeliveryOrder,
  FeatureFlag,
  VendorSubscription,
} from "../models/commerceModels.js";
import Vendor from "../models/vendorModel.js";
import Booking from "../models/bookingModel.js";
import Quotation from "../models/quotationModel.js";
import WorkerProfile from "../models/workerProfileModel.js";
import WorkerBooking from "../models/workerBookingModel.js";
import { calculateBookingPricing, generateCode } from "../utils/pricingHelper.js";
import { createNotification } from "../utils/notificationHelper.js";

const resolveVendor = async (user) => {
  if (user.vendorId) {
    const v = await Vendor.findById(user.vendorId);
    if (v) return v;
  }
  return await Vendor.findOne({ ownerId: user._id, isDeleted: false });
};

// ==================== MULTI-VENDOR EVENT CART ====================
export const getMyCart = async (req, res, next) => {
  try {
    let cart = await EventCart.findOne({ customerId: req.user._id })
      .populate("vendorId", "businessName city")
      .populate("items.vendorId", "businessName city slug")
      .populate("items.workerId", "displayName categoryLabel city");
    if (!cart) {
      cart = await EventCart.create({ customerId: req.user._id, items: [] });
    }
    const combinedEstimatedPaise = cart.items.reduce(
      (sum, it) => sum + (it.estimatedPricePaise || 0),
      0
    );
    res.json({ success: true, data: { cart, combinedEstimatedPaise } });
  } catch (err) {
    next(err);
  }
};

export const addToCart = async (req, res, next) => {
  try {
    const {
      eventId = null,
      itemType,
      vendorId = null,
      serviceId = null,
      packageId = null,
      workerId = null,
      title,
      eventDate,
      quantity = 1,
      durationUnits = 4,
      estimatedPricePaise = 0,
      eventLocation = "",
      notes = "",
    } = req.body;

    if (!itemType || !title || !eventDate) {
      return res.status(400).json({ message: "itemType, title and eventDate are required" });
    }

    let cart = await EventCart.findOne({ customerId: req.user._id });
    if (!cart) cart = new EventCart({ customerId: req.user._id, eventId, items: [] });
    if (eventId) cart.eventId = eventId;

    cart.items.push({
      itemType,
      vendorId,
      serviceId,
      packageId,
      workerId,
      title,
      eventDate: new Date(eventDate),
      quantity: Number(quantity) || 1,
      durationUnits: Number(durationUnits) || 4,
      estimatedPricePaise: Math.round(Number(estimatedPricePaise) || 0),
      eventLocation,
      notes,
    });
    await cart.save();
    res.status(201).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

export const removeFromCart = async (req, res, next) => {
  try {
    const cart = await EventCart.findOne({ customerId: req.user._id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });
    cart.items = cart.items.filter((it) => String(it._id) !== String(req.params.itemId));
    await cart.save();
    res.json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

export const checkoutCart = async (req, res, next) => {
  try {
    const { eventLocation = "", eventId = null } = req.body;
    const cart = await EventCart.findOne({ customerId: req.user._id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Your event cart is empty" });
    }

    const createdBookings = [];
    const createdWorkerBookings = [];
    const failures = [];

    for (const item of cart.items) {
      const dateKey = new Date(item.eventDate).toISOString().slice(0, 10);
      const location = item.eventLocation || eventLocation || "Customer Event Venue";

      try {
        if (item.itemType === "worker" && item.workerId) {
          const worker = await WorkerProfile.findById(item.workerId);
          if (!worker) throw new Error("Worker no longer available");
          const labour = worker.ratePaise * item.quantity * (worker.pricingModel === "per_hour" ? item.durationUnits : 1);
          const fee = Math.round(labour * 0.05);
          const wb = await WorkerBooking.create({
            bookingCode: generateCode("WK"),
            customerId: req.user._id,
            workerId: worker._id,
            eventId: eventId || cart.eventId,
            categoryLabel: worker.categoryLabel,
            dateKey,
            shift: "FullDay",
            workerCount: item.quantity,
            durationUnits: item.durationUnits,
            pricingModel: worker.pricingModel,
            city: worker.city,
            exactAddress: location,
            pricing: {
              unitRatePaise: worker.ratePaise,
              labourTotalPaise: labour,
              platformFeePaise: fee,
              totalPaise: labour + fee,
              workerPayoutPaise: labour,
              currency: "INR",
            },
            status: "Requested",
          });
          createdWorkerBookings.push(wb);
        } else if (item.vendorId) {
          const vendor = await Vendor.findById(item.vendorId);
          if (!vendor) throw new Error("Vendor not found");
          const pricing = calculateBookingPricing({
            basePaise: item.estimatedPricePaise || vendor.startingPricePaise || 0,
            commissionRateBps: vendor.commissionRateBps || 1000,
          });
          const bk = await Booking.create({
            bookingCode: generateCode("BK"),
            customerId: req.user._id,
            vendorId: vendor._id,
            eventId: eventId || cart.eventId,
            serviceId: item.serviceId,
            packageId: item.packageId,
            eventDate: item.eventDate,
            dateKey,
            eventLocation: location,
            city: vendor.city,
            guestCount: 50,
            pricing,
            status: "EnquirySubmitted",
            specialInstructions: item.notes,
            statusHistory: [{ status: "EnquirySubmitted", changedBy: req.user._id, note: "Submitted via Unified Cart" }],
          });
          createdBookings.push(bk);
        }
      } catch (e) {
        failures.push({ title: item.title, reason: e.message });
      }
    }

    if (failures.length === 0) {
      cart.items = [];
      await cart.save();
    }

    res.status(201).json({
      success: true,
      data: { createdBookings, createdWorkerBookings, failures },
    });
  } catch (err) {
    next(err);
  }
};

// ==================== RFQ MARKETPLACE & REVERSE BIDDING ====================
export const createRFQ = async (req, res, next) => {
  try {
    const { title, categorySlug, city, eventDate, guestCount, maxBudgetPaise, description, eventId = null, isPublic = true } = req.body;
    if (!title || !categorySlug || !city || !eventDate || !maxBudgetPaise) {
      return res.status(400).json({ message: "title, categorySlug, city, eventDate and maxBudgetPaise are required" });
    }
    const rfq = await RFQ.create({
      rfqCode: generateCode("RFQ"),
      customerId: req.user._id,
      eventId,
      title,
      categorySlug,
      city,
      eventDate: new Date(eventDate),
      guestCount: Number(guestCount) || 100,
      maxBudgetPaise: Math.round(Number(maxBudgetPaise)),
      description,
      isPublic,
    });
    res.status(201).json({ success: true, data: rfq });
  } catch (err) {
    next(err);
  }
};

export const listRFQs = async (req, res, next) => {
  try {
    const isVendor = ["Vendor", "VendorManager"].includes(req.user.role);
    const filter = isVendor ? { status: "Open", isPublic: true } : { customerId: req.user._id };
    const rfqs = await RFQ.find(filter).populate("customerId", "name city").sort({ createdAt: -1 });
    res.json({ success: true, data: rfqs });
  } catch (err) {
    next(err);
  }
};

export const submitRFQBid = async (req, res, next) => {
  try {
    const vendor = await resolveVendor(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor profile required" });

    const rfq = await RFQ.findById(req.params.id);
    if (!rfq || rfq.status !== "Open") {
      return res.status(400).json({ message: "RFQ is closed or not found" });
    }

    const { amountPaise, inclusions = "", exclusions = "", notes = "" } = req.body;
    rfq.bids.push({
      vendorId: vendor._id,
      vendorName: vendor.businessName,
      amountPaise: Math.round(Number(amountPaise)),
      inclusions,
      exclusions,
      notes,
    });
    await rfq.save();

    await createNotification({
      userId: rfq.customerId,
      type: "rfq_bid",
      title: `New Bid on ${rfq.rfqCode}`,
      titleHi: `${rfq.rfqCode} पर नया कोटेशन मिला`,
      message: `${vendor.businessName} quoted ₹${Math.round(Number(amountPaise) / 100).toLocaleString("en-IN")}.`,
      link: "/rfq",
    });

    res.status(201).json({ success: true, data: rfq });
  } catch (err) {
    next(err);
  }
};

export const awardRFQBid = async (req, res, next) => {
  try {
    const rfq = await RFQ.findById(req.params.id);
    if (!rfq) return res.status(404).json({ message: "RFQ not found" });
    if (String(rfq.customerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const bid = rfq.bids.id(req.params.bidId);
    if (!bid) return res.status(404).json({ message: "Bid not found" });

    const vendor = await Vendor.findById(bid.vendorId);
    const pricing = calculateBookingPricing({
      basePaise: bid.amountPaise,
      commissionRateBps: vendor?.commissionRateBps || 1000,
    });

    const booking = await Booking.create({
      bookingCode: generateCode("BK"),
      customerId: req.user._id,
      vendorId: bid.vendorId,
      eventId: rfq.eventId,
      eventDate: rfq.eventDate,
      dateKey: new Date(rfq.eventDate).toISOString().slice(0, 10),
      eventLocation: rfq.city,
      city: rfq.city,
      guestCount: rfq.guestCount,
      pricing,
      status: "AwaitingPayment",
      statusHistory: [{ status: "AwaitingPayment", changedBy: req.user._id, note: `Awarded from ${rfq.rfqCode}` }],
    });

    await Quotation.create({
      bookingId: booking._id,
      vendorId: bid.vendorId,
      customerId: req.user._id,
      currentVersion: 1,
      status: "Accepted",
      acceptedVersion: 1,
      acceptedAt: new Date(),
      revisions: [
        {
          version: 1,
          items: [{ serviceName: rfq.title, quantity: 1, unitPricePaise: bid.amountPaise, totalPaise: bid.amountPaise }],
          totalPaise: pricing.totalPaise,
          advanceRequiredPaise: pricing.advancePaise,
          remainingPaise: pricing.remainingPaise,
          validUntil: bid.validUntil,
          terms: bid.inclusions,
        },
      ],
    });

    bid.status = "Accepted";
    rfq.status = "Awarded";
    rfq.awardedBidId = String(bid._id);
    rfq.bookingId = booking._id;
    await rfq.save();

    res.json({ success: true, data: { rfq, booking } });
  } catch (err) {
    next(err);
  }
};

// ==================== SITE VISITS & CONSULTATIONS ====================
export const bookConsultation = async (req, res, next) => {
  try {
    const { vendorId, visitType = "SiteVisit", dateKey, timeSlot, notes = "" } = req.body;
    const consultation = await Consultation.create({
      customerId: req.user._id,
      vendorId,
      visitType,
      dateKey,
      timeSlot,
      notes,
    });
    res.status(201).json({ success: true, data: consultation });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "This consultation slot is already booked." });
    }
    next(err);
  }
};

export const getConsultations = async (req, res, next) => {
  try {
    const vendor = await resolveVendor(req.user);
    const filter = vendor ? { vendorId: vendor._id } : { customerId: req.user._id };
    const items = await Consultation.find(filter)
      .populate("vendorId", "businessName city")
      .populate("customerId", "name phone")
      .sort({ dateKey: 1 });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
};

// ==================== B2B PROCUREMENT, SUBSCRIPTIONS & DELIVERIES ====================
export const listSupplierProducts = async (req, res, next) => {
  try {
    let products = await SupplierProduct.find({ isActive: true });
    if (products.length === 0) {
      products = await SupplierProduct.insertMany([
        { supplierName: "Indore Tent Wholesale Hub", category: "Furniture", title: "Heavy Plastic Chairs (Set of 50)", minOrderQty: 1, wholesalePricePaise: 1450000, retailPricePaise: 1750000 },
        { supplierName: "Shree Decor Mart", category: "Decoration", title: "Marigold Artificial Garland Pack (100 pcs)", minOrderQty: 1, wholesalePricePaise: 320000, retailPricePaise: 420000 },
        { supplierName: "Apex Sound & Lights", category: "Lighting", title: "LED Par Can Stage Lights (Set of 8)", minOrderQty: 1, wholesalePricePaise: 950000, retailPricePaise: 1200000 },
      ]);
    }
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

export const createPurchaseOrder = async (req, res, next) => {
  try {
    const vendor = await resolveVendor(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor required" });
    const { productId, quantity = 1 } = req.body;
    const product = await SupplierProduct.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const po = await PurchaseOrder.create({
      poNumber: generateCode("PO"),
      vendorId: vendor._id,
      productId: product._id,
      productTitle: product.title,
      quantity: Number(quantity),
      totalPaise: product.wholesalePricePaise * Number(quantity),
    });
    res.status(201).json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
};

export const getMyPurchaseOrders = async (req, res, next) => {
  try {
    const vendor = await resolveVendor(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor required" });
    const orders = await PurchaseOrder.find({ vendorId: vendor._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

export const getMySubscription = async (req, res, next) => {
  try {
    const vendor = await resolveVendor(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor required" });
    let sub = await VendorSubscription.findOne({ vendorId: vendor._id });
    if (!sub) sub = await VendorSubscription.create({ vendorId: vendor._id, planName: "Free", monthlyPricePaise: 0 });
    res.json({ success: true, data: sub });
  } catch (err) {
    next(err);
  }
};

export const updateSubscription = async (req, res, next) => {
  try {
    const vendor = await resolveVendor(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor required" });
    const { planName } = req.body;
    const prices = { Free: 0, Professional: 49900, Business: 149900 };
    const sub = await VendorSubscription.findOneAndUpdate(
      { vendorId: vendor._id },
      { planName, monthlyPricePaise: prices[planName] ?? 0, status: "Active", renewsAt: new Date(Date.now() + 30 * 86400000) },
      { upsert: true, new: true }
    );
    res.json({ success: true, data: sub });
  } catch (err) {
    next(err);
  }
};

export const getFeatureFlags = async (req, res, next) => {
  try {
    let flags = await FeatureFlag.find();
    if (flags.length === 0) {
      flags = await FeatureFlag.insertMany([
        { key: "rfq_marketplace", label: "RFQ & Reverse Bidding", enabled: true },
        { key: "multi_vendor_cart", label: "Multi-Vendor Event Cart", enabled: true },
        { key: "b2b_procurement", label: "Vendor B2B Procurement", enabled: true },
        { key: "gift_registry", label: "Event Gift Registry", enabled: true },
      ]);
    }
    res.json({ success: true, data: flags });
  } catch (err) {
    next(err);
  }
};

export const toggleFeatureFlag = async (req, res, next) => {
  try {
    const flag = await FeatureFlag.findOneAndUpdate(
      { key: req.params.key },
      { enabled: Boolean(req.body.enabled) },
      { new: true }
    );
    res.json({ success: true, data: flag });
  } catch (err) {
    next(err);
  }
};
