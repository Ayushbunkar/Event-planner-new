import Booking from "../models/bookingModel.js";
import Vendor from "../models/vendorModel.js";
import VendorService from "../models/vendorServiceModel.js";
import Package from "../models/packageModel.js";
import VendorAvailability from "../models/vendorAvailabilityModel.js";
import Quotation from "../models/quotationModel.js";
import Coupon from "../models/couponModel.js";
import Review from "../models/reviewModel.js";
import { calculateBookingPricing, generateCode } from "../utils/pricingHelper.js";
import { createNotification } from "../utils/notificationHelper.js";
import { releaseEscrowForBooking } from "./paymentController.js";

const toDateKey = (dateInput) => {
  const d = new Date(dateInput);
  return d.toISOString().slice(0, 10);
};

export const lockVendorDateAtomically = async ({ vendorId, dateKey, bookingId }) => {
  try {
    // Attempt conditional atomic update if an Available/Expired-Held slot exists, else insert
    const existing = await VendorAvailability.findOne({ vendorId, dateKey });
    if (existing) {
      if (
        existing.status === "Booked" &&
        String(existing.bookingId) !== String(bookingId)
      ) {
        return { ok: false, reason: "Vendor already has a confirmed booking on this date." };
      }
      if (existing.status === "Blocked") {
        return { ok: false, reason: "Vendor has blocked this date." };
      }
      existing.status = "Booked";
      existing.bookingId = bookingId;
      existing.holdExpiresAt = null;
      await existing.save();
      return { ok: true };
    }

    await VendorAvailability.create({
      vendorId,
      dateKey,
      status: "Booked",
      bookingId,
    });
    return { ok: true };
  } catch (err) {
    if (err.code === 11000) {
      return { ok: false, reason: "Double-booking prevented: date was just booked." };
    }
    throw err;
  }
};

export const createBooking = async (req, res, next) => {
  try {
    const {
      vendorId,
      eventId = null,
      serviceId = null,
      packageId = null,
      eventDate,
      startTime = "09:00",
      endTime = "22:00",
      eventLocation,
      city = "",
      guestCount = 50,
      categoryAnswers = {},
      couponCode = "",
      specialInstructions = "",
      mode = "enquiry", // "enquiry" or "direct_booking"
    } = req.body;

    if (!vendorId || !eventDate || !eventLocation) {
      return res.status(400).json({ message: "vendorId, eventDate and eventLocation are required" });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor || vendor.isDeleted) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    const dateKey = toDateKey(eventDate);

    // Check availability before creating booking
    const conflict = await VendorAvailability.findOne({
      vendorId: vendor._id,
      dateKey,
      status: { $in: ["Booked", "Blocked"] },
    });
    if (conflict) {
      return res.status(409).json({
        message: "Selected vendor is unavailable or already booked on " + dateKey,
      });
    }

    let basePaise = vendor.startingPricePaise || 0;
    if (serviceId) {
      const svc = await VendorService.findById(serviceId);
      if (!svc) return res.status(404).json({ message: "Service not found" });
      if (["per_plate", "per_guest", "per_person"].includes(svc.pricingModel)) {
        basePaise = svc.basePricePaise * Math.max(1, Number(guestCount));
        if (svc.minBookingPaise && basePaise < svc.minBookingPaise) {
          basePaise = svc.minBookingPaise;
        }
      } else {
        basePaise = svc.basePricePaise;
      }
    } else if (packageId) {
      const pkg = await Package.findById(packageId);
      if (!pkg) return res.status(404).json({ message: "Package not found" });
      basePaise = pkg.basePricePaise;
    }

    let discountPaise = 0;
    let appliedCoupon = "";
    if (couponCode) {
      const coupon = await Coupon.findOne({
        code: couponCode.toUpperCase().trim(),
        isActive: true,
        validUntil: { $gte: new Date() },
      });
      if (coupon && basePaise >= coupon.minOrderPaise && coupon.usedCount < coupon.usageLimit) {
        discountPaise =
          coupon.discountType === "flat"
            ? coupon.discountValue
            : Math.round((basePaise * coupon.discountValue) / 100);
        if (coupon.maxDiscountPaise > 0) {
          discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
        }
        appliedCoupon = coupon.code;
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const pricing = calculateBookingPricing({
      basePaise,
      discountPaise,
      commissionRateBps: vendor.commissionRateBps || 1000,
    });

    const initialStatus = mode === "direct_booking" ? "AwaitingPayment" : "EnquirySubmitted";
    const holdExpiresAt =
      mode === "direct_booking" ? new Date(Date.now() + 30 * 60 * 1000) : null;

    const booking = await Booking.create({
      bookingCode: generateCode("BK"),
      customerId: req.user._id,
      vendorId: vendor._id,
      eventId,
      serviceId,
      packageId,
      eventDate: new Date(eventDate),
      dateKey,
      startTime,
      endTime,
      eventLocation,
      city: city || vendor.city,
      guestCount: Number(guestCount) || 50,
      categoryAnswers,
      couponCode: appliedCoupon,
      pricing,
      status: initialStatus,
      holdExpiresAt,
      specialInstructions,
      statusHistory: [
        {
          status: initialStatus,
          changedBy: req.user._id,
          note: "Booking created by customer",
        },
      ],
    });

    await createNotification({
      userId: vendor.ownerId,
      type: "new_enquiry",
      title: `New Booking ${initialStatus === "EnquirySubmitted" ? "Enquiry" : "Request"}`,
      titleHi: "नई बुकिंग पूछताछ प्राप्त हुई",
      message: `${req.user.name} requested ${booking.bookingCode} for ${dateKey}.`,
      link: "/vendor-dashboard",
    });

    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ customerId: req.user._id })
      .populate("vendorId", "businessName city locality mobile vendorType slug")
      .populate("serviceId", "title pricingModel")
      .populate("packageId", "name")
      .populate("eventId", "name eventDate")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
};

export const getVendorBookings = async (req, res, next) => {
  try {
    const vendor =
      (req.user.vendorId && (await Vendor.findById(req.user.vendorId))) ||
      (await Vendor.findOne({ ownerId: req.user._id, isDeleted: false }));
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const bookings = await Booking.find({ vendorId: vendor._id })
      .populate("customerId", "name email phone city")
      .populate("serviceId", "title pricingModel")
      .populate("packageId", "name")
      .populate("eventId", "name eventCategory")
      .sort({ createdAt: -1 });

    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
};

export const getBookingDetail = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("customerId", "name email phone city")
      .populate("vendorId", "businessName ownerId city locality mobile")
      .populate("serviceId", "title titleHi pricingModel basePricePaise")
      .populate("packageId", "name nameHi")
      .populate("eventId", "name eventCategory eventDate");

    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const isCustomer = String(booking.customerId?._id) === String(req.user._id);
    const isVendorOwner = String(booking.vendorId?.ownerId) === String(req.user._id);
    const isAssignedMgr =
      booking.assignedManagerId && String(booking.assignedManagerId) === String(req.user._id);
    const isStaffRole = ["Admin", "SuperAdmin", "Operations", "Finance", "Support"].includes(
      req.user.role
    );

    if (!isCustomer && !isVendorOwner && !isAssignedMgr && !isStaffRole) {
      return res.status(403).json({ message: "Forbidden: Access denied" });
    }

    const quotations = await Quotation.find({ bookingId: booking._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: { booking, quotations } });
  } catch (err) {
    next(err);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, note = "" } = req.body;
    const booking = await Booking.findById(req.params.id).populate("vendorId", "ownerId businessName");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const isCustomer = String(booking.customerId) === String(req.user._id);
    const isVendorOwner = String(booking.vendorId?.ownerId) === String(req.user._id);
    const isPrivileged = ["Admin", "SuperAdmin", "Operations", "EventManager"].includes(
      req.user.role
    );

    if (!isCustomer && !isVendorOwner && !isPrivileged) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (status === "Confirmed") {
      const lock = await lockVendorDateAtomically({
        vendorId: booking.vendorId._id,
        dateKey: booking.dateKey,
        bookingId: booking._id,
      });
      if (!lock.ok) {
        return res.status(409).json({ message: lock.reason });
      }
    }

    if (status === "Cancelled") {
      booking.cancellationReason = note || "Cancelled";
      await VendorAvailability.deleteOne({
        vendorId: booking.vendorId._id,
        dateKey: booking.dateKey,
        bookingId: booking._id,
      });
    }

    booking.status = status;
    booking.statusHistory.push({
      status,
      changedBy: req.user._id,
      note,
    });
    await booking.save();

    let escrowSettlement = null;
    if (status === "Completed") {
      escrowSettlement = await releaseEscrowForBooking({
        booking,
        actorId: req.user._id,
      });
    }

    await createNotification({
      userId: isCustomer ? booking.vendorId.ownerId : booking.customerId,
      type: "booking_status",
      title: `Booking ${booking.bookingCode} is now ${status}`,
      titleHi: `बुकिंग ${booking.bookingCode} की स्थिति: ${status}`,
      message: escrowSettlement
        ? `Status updated to ${status}. Escrow payout ${escrowSettlement.payoutReference} auto-released.`
        : note || `Status updated to ${status}.`,
      link: isCustomer ? "/vendor-dashboard" : "/dashboard",
    });

    res.json({ success: true, data: booking, escrowSettlement });
  } catch (err) {
    next(err);
  }
};

export const sendQuotation = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate("vendorId", "ownerId commissionRateBps");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (
      String(booking.vendorId.ownerId) !== String(req.user._id) &&
      !["Admin", "SuperAdmin"].includes(req.user.role)
    ) {
      return res.status(403).json({ message: "Forbidden: Only the vendor can send quotations" });
    }

    const {
      items = [],
      additionalChargesPaise = 0,
      travelChargesPaise = 0,
      taxPaise = 0,
      discountPaise = 0,
      advanceRequiredPaise,
      validUntil,
      terms = "",
      notes = "",
    } = req.body;

    const itemsTotalPaise = items.reduce(
      (sum, it) => sum + Math.round(Number(it.unitPricePaise || 0) * Number(it.quantity || 1)),
      0
    );
    const totalPaise = Math.max(
      0,
      itemsTotalPaise +
        Math.round(Number(additionalChargesPaise)) +
        Math.round(Number(travelChargesPaise)) +
        Math.round(Number(taxPaise)) -
        Math.round(Number(discountPaise))
    );
    const advPaise =
      advanceRequiredPaise !== undefined
        ? Math.round(Number(advanceRequiredPaise))
        : Math.round(totalPaise * 0.25);

    let quotation = await Quotation.findOne({ bookingId: booking._id });
    if (quotation && quotation.status === "Accepted") {
      // Never overwrite an accepted quotation; create a new revision
      quotation.currentVersion += 1;
      quotation.status = "Sent";
    } else if (!quotation) {
      quotation = new Quotation({
        bookingId: booking._id,
        vendorId: booking.vendorId._id,
        customerId: booking.customerId,
        currentVersion: 1,
        revisions: [],
      });
    } else {
      quotation.currentVersion += 1;
      quotation.status = "Sent";
    }

    quotation.revisions.push({
      version: quotation.currentVersion,
      items: items.map((it) => ({
        serviceName: it.serviceName,
        quantity: Number(it.quantity || 1),
        unitPricePaise: Math.round(Number(it.unitPricePaise || 0)),
        totalPaise: Math.round(Number(it.unitPricePaise || 0) * Number(it.quantity || 1)),
      })),
      additionalChargesPaise: Math.round(Number(additionalChargesPaise)),
      travelChargesPaise: Math.round(Number(travelChargesPaise)),
      taxPaise: Math.round(Number(taxPaise)),
      discountPaise: Math.round(Number(discountPaise)),
      totalPaise,
      advanceRequiredPaise: advPaise,
      remainingPaise: Math.max(0, totalPaise - advPaise),
      validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 7 * 86400000),
      terms,
      notes,
      createdBy: req.user._id,
    });

    await quotation.save();

    booking.status = "QuotationSent";
    booking.statusHistory.push({
      status: "QuotationSent",
      changedBy: req.user._id,
      note: `Quotation v${quotation.currentVersion} sent`,
    });
    await booking.save();

    await createNotification({
      userId: booking.customerId,
      type: "quotation_received",
      title: `Quotation Received for ${booking.bookingCode}`,
      titleHi: `बुकिंग ${booking.bookingCode} के लिए कोटेशन प्राप्त हुआ`,
      message: `Total ₹${(totalPaise / 100).toLocaleString("en-IN")}. Review and approve.`,
      link: "/dashboard",
    });

    res.status(201).json({ success: true, data: quotation });
  } catch (err) {
    next(err);
  }
};

export const respondToQuotation = async (req, res, next) => {
  try {
    const { action, feedback = "" } = req.body; // Accept | Reject | RequestChanges
    const quotation = await Quotation.findById(req.params.quotationId);
    if (!quotation) return res.status(404).json({ message: "Quotation not found" });

    if (String(quotation.customerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const booking = await Booking.findById(quotation.bookingId).populate("vendorId", "ownerId commissionRateBps");
    const latest = quotation.revisions[quotation.revisions.length - 1];

    if (action === "Accept") {
      quotation.status = "Accepted";
      quotation.acceptedVersion = latest.version;
      quotation.acceptedAt = new Date();

      const subtotal = Math.max(0, latest.totalPaise - latest.taxPaise);
      const bps = booking.vendorId?.commissionRateBps || 1000;
      const commissionPaise = Math.round((subtotal * bps) / 10000);

      booking.pricing = {
        ...booking.pricing,
        basePaise: subtotal,
        travelPaise: latest.travelChargesPaise,
        taxPaise: latest.taxPaise,
        discountPaise: latest.discountPaise,
        totalPaise: latest.totalPaise,
        advancePaise: latest.advanceRequiredPaise,
        remainingPaise: Math.max(0, latest.totalPaise - (booking.pricing?.paidPaise || 0)),
        commissionRateBps: bps,
        commissionPaise,
        vendorPayablePaise: Math.max(0, subtotal - commissionPaise),
        currency: "INR",
      };
      booking.status = "AwaitingPayment";
      booking.statusHistory.push({
        status: "AwaitingPayment",
        changedBy: req.user._id,
        note: `Customer accepted quotation v${latest.version}`,
      });
      await booking.save();
    } else if (action === "Reject") {
      quotation.status = "Rejected";
      quotation.customerFeedback = feedback;
    } else if (action === "RequestChanges") {
      quotation.status = "RevisionRequested";
      quotation.customerFeedback = feedback;
      booking.status = "QuotationPending";
      await booking.save();
    } else {
      return res.status(400).json({ message: "Invalid action" });
    }

    await quotation.save();

    await createNotification({
      userId: booking.vendorId.ownerId,
      type: "quotation_response",
      title: `Quotation ${action} for ${booking.bookingCode}`,
      titleHi: `कोटेशन पर ग्राहक की प्रतिक्रिया: ${action}`,
      message: feedback || `Customer selected: ${action}`,
      link: "/vendor-dashboard",
    });

    res.json({ success: true, data: { quotation, booking } });
  } catch (err) {
    next(err);
  }
};

export const submitBookingReview = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (String(booking.customerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Forbidden: Only booking customer can review" });
    }
    if (booking.status !== "Completed") {
      return res.status(400).json({ message: "Reviews are only allowed for completed bookings" });
    }

    const {
      overallRating,
      serviceQualityRating,
      professionalismRating,
      timelinessRating,
      valueForMoneyRating,
      comment = "",
      photos = [],
    } = req.body;

    const review = await Review.create({
      bookingId: booking._id,
      customerId: req.user._id,
      vendorId: booking.vendorId,
      overallRating: Number(overallRating),
      serviceQualityRating: Number(serviceQualityRating || overallRating),
      professionalismRating: Number(professionalismRating || overallRating),
      timelinessRating: Number(timelinessRating || overallRating),
      valueForMoneyRating: Number(valueForMoneyRating || overallRating),
      comment,
      photos,
    });

    // Recompute vendor average rating
    const agg = await Review.aggregate([
      { $match: { vendorId: booking.vendorId, moderationStatus: "Published" } },
      { $group: { _id: "$vendorId", avg: { $avg: "$overallRating" }, count: { $sum: 1 } } },
    ]);
    if (agg.length > 0) {
      await Vendor.findByIdAndUpdate(booking.vendorId, {
        ratingAvg: Math.round(agg[0].avg * 10) / 10,
        reviewCount: agg[0].count,
      });
    }

    res.status(201).json({ success: true, data: review });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Review already submitted for this booking" });
    }
    next(err);
  }
};

export const addBookingMessage = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ message: "Message text required" });
    const booking = await Booking.findById(req.params.id).populate("vendorId", "ownerId");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const isCustomer = String(booking.customerId) === String(req.user._id);
    const isVendor = String(booking.vendorId?.ownerId) === String(req.user._id);
    const isStaff = ["Admin", "SuperAdmin", "Operations", "EventManager", "Support"].includes(
      req.user.role
    );
    if (!isCustomer && !isVendor && !isStaff) {
      return res.status(403).json({ message: "Forbidden" });
    }

    booking.messages.push({
      senderId: req.user._id,
      senderRole: req.user.role,
      senderName: req.user.name,
      text: text.trim(),
    });
    await booking.save();
    res.status(201).json({ success: true, data: booking.messages });
  } catch (err) {
    next(err);
  }
};

export const updateBookingCRM = async (req, res, next) => {
  try {
    const { crmStage, crmNote, vendorArrivalStatus } = req.body;
    const booking = await Booking.findById(req.params.id).populate("vendorId", "ownerId");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const isVendor = String(booking.vendorId?.ownerId) === String(req.user._id);
    const isOps = ["Admin", "SuperAdmin", "Operations", "EventManager"].includes(req.user.role);
    if (!isVendor && !isOps) return res.status(403).json({ message: "Forbidden" });

    if (crmStage) booking.crmStage = crmStage;
    if (crmNote) booking.crmNotes.push({ note: crmNote });
    if (vendorArrivalStatus) {
      booking.vendorArrivalStatus = vendorArrivalStatus;
      if (vendorArrivalStatus === "Arrived") booking.vendorArrivedAt = new Date();
    }
    await booking.save();
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};

export const updateBookingCateringMenu = async (req, res, next) => {
  try {
    const { items = [], dietaryType = "Pure Veg", approve = false } = req.body;
    const booking = await Booking.findById(req.params.id).populate("vendorId", "ownerId");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const isCustomer = String(booking.customerId) === String(req.user._id);
    const isVendor = String(booking.vendorId?.ownerId) === String(req.user._id);
    if (!isCustomer && !isVendor) return res.status(403).json({ message: "Forbidden" });

    booking.cateringMenu = {
      items,
      dietaryType,
      approvedByCustomer: isCustomer && approve ? true : booking.cateringMenu?.approvedByCustomer || false,
      approvedAt: isCustomer && approve ? new Date() : booking.cateringMenu?.approvedAt || null,
    };
    await booking.save();
    res.json({ success: true, data: booking.cateringMenu });
  } catch (err) {
    next(err);
  }
};

export const replaceBookingVendor = async (req, res, next) => {
  try {
    const { replacementVendorId, reason = "Emergency replacement", approvedByCustomer = false } = req.body;
    if (!approvedByCustomer) {
      return res.status(400).json({ message: "Customer or authorized approval is required before switching vendor" });
    }
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const lock = await lockVendorDateAtomically({
      vendorId: replacementVendorId,
      dateKey: booking.dateKey,
      bookingId: booking._id,
    });
    if (!lock.ok) return res.status(409).json({ message: lock.reason });

    await VendorAvailability.deleteOne({
      vendorId: booking.vendorId,
      dateKey: booking.dateKey,
      bookingId: booking._id,
    });

    booking.replacementHistory.push({
      originalVendorId: booking.vendorId,
      replacementVendorId,
      reason,
      approvedByCustomer: true,
    });
    booking.vendorId = replacementVendorId;
    booking.vendorArrivalStatus = "NotArrived";
    booking.statusHistory.push({
      status: booking.status,
      changedBy: req.user._id,
      note: `Replaced vendor: ${reason}`,
    });
    await booking.save();
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};
