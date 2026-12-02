import Vendor from "../models/vendorModel.js";
import VendorService from "../models/vendorServiceModel.js";
import Package from "../models/packageModel.js";
import Booking from "../models/bookingModel.js";
import VendorAvailability from "../models/vendorAvailabilityModel.js";
import Settlement from "../models/settlementModel.js";
import Equipment from "../models/equipmentModel.js";
import User from "../models/userModel.js";
import cloudinary from "../config/cloudinary.js";
import { createNotification } from "../utils/notificationHelper.js";

const resolveVendorForUser = async (user) => {
  if (user.vendorId) {
    const v = await Vendor.findById(user.vendorId);
    if (v && !v.isDeleted) return v;
  }
  return await Vendor.findOne({ ownerId: user._id, isDeleted: false });
};

export const registerVendor = async (req, res, next) => {
  try {
    const existing = await Vendor.findOne({ ownerId: req.user._id, isDeleted: false });
    if (existing) {
      return res.status(409).json({ message: "Vendor profile already exists for this account" });
    }

    const {
      ownerName,
      businessName,
      vendorType,
      categories = [],
      mobile,
      email,
      businessAddress,
      showPublicAddress = false,
      city,
      locality,
      pincode,
      serviceAreas = [],
      experienceYears = 1,
      description,
      panNumber = "",
      gstin = "",
      upiId = "",
      termsAccepted = true,
    } = req.body;

    if (!businessName || !city || !mobile) {
      return res.status(400).json({ message: "Business name, city, and mobile are required" });
    }

    const slugBase = `${businessName}-${city}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    const vendor = await Vendor.create({
      ownerId: req.user._id,
      ownerName: ownerName || req.user.name,
      businessName,
      slug,
      vendorType: vendorType || "Individual Service Provider",
      categories,
      mobile,
      email: email || req.user.email,
      businessAddress,
      showPublicAddress,
      city,
      locality,
      pincode,
      serviceAreas: serviceAreas.length ? serviceAreas : [city],
      experienceYears: Number(experienceYears) || 1,
      description,
      documents: { panNumber, gstin },
      bankDetails: { upiId },
      termsAccepted,
      verificationStatus: "Submitted",
      coverImage: `https://placehold.co/800x500?text=${encodeURIComponent(businessName)}`,
    });

    await User.findByIdAndUpdate(req.user._id, {
      role: req.user.role === "Admin" || req.user.role === "SuperAdmin" ? req.user.role : "Vendor",
      vendorId: vendor._id,
    });

    await createNotification({
      userId: req.user._id,
      type: "vendor_registration",
      title: "Vendor Application Submitted",
      titleHi: "विक्रेता आवेदन जमा हो गया",
      message: `${businessName} has been submitted for verification.`,
      link: "/vendor-dashboard",
    });

    res.status(201).json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

export const getVendorDashboard = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });

    const [services, packages, bookings, settlements] = await Promise.all([
      VendorService.find({ vendorId: vendor._id, isDeleted: false }).populate("categoryId", "nameEn nameHi slug"),
      Package.find({ vendorId: vendor._id }),
      Booking.find({ vendorId: vendor._id }).select("status pricing paymentStatus eventDate dateKey"),
      Settlement.find({ vendorId: vendor._id }).sort({ createdAt: -1 }),
    ]);

    const totalEnquiries = bookings.length;
    const newEnquiries = bookings.filter((b) =>
      ["EnquirySubmitted", "QuotationPending"].includes(b.status)
    ).length;
    const confirmedBookings = bookings.filter((b) =>
      ["Confirmed", "InProgress", "Completed"].includes(b.status)
    ).length;
    const upcomingBookings = bookings.filter(
      (b) => ["Confirmed", "InProgress"].includes(b.status) && new Date(b.eventDate) >= new Date()
    ).length;
    const completedBookings = bookings.filter((b) => b.status === "Completed").length;
    const cancelledBookings = bookings.filter((b) => b.status === "Cancelled").length;

    const activeRevenueBookings = bookings.filter((b) =>
      ["Confirmed", "InProgress", "Completed"].includes(b.status)
    );
    const totalRevenuePaise = activeRevenueBookings.reduce(
      (sum, b) => sum + (b.pricing?.totalPaise || 0),
      0
    );
    const platformCommissionPaise = activeRevenueBookings.reduce(
      (sum, b) => sum + (b.pricing?.commissionPaise || 0),
      0
    );
    const netEarningsPaise = activeRevenueBookings.reduce(
      (sum, b) => sum + (b.pricing?.vendorPayablePaise || 0),
      0
    );
    const pendingPaymentsPaise = activeRevenueBookings.reduce(
      (sum, b) => sum + (b.pricing?.remainingPaise || 0),
      0
    );

    const conversionRate =
      totalEnquiries > 0 ? Math.round((confirmedBookings / totalEnquiries) * 100) : 0;

    res.json({
      success: true,
      data: {
        vendor,
        services,
        packages,
        settlements,
        stats: {
          totalEnquiries,
          newEnquiries,
          confirmedBookings,
          upcomingBookings,
          completedBookings,
          cancelledBookings,
          totalRevenuePaise,
          pendingPaymentsPaise,
          platformCommissionPaise,
          netEarningsPaise,
          averageRating: vendor.ratingAvg,
          reviewCount: vendor.reviewCount,
          conversionRate,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateVendorProfile = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });

    const allowed = [
      "ownerName",
      "businessName",
      "vendorType",
      "categories",
      "mobile",
      "email",
      "businessAddress",
      "showPublicAddress",
      "city",
      "locality",
      "pincode",
      "serviceAreas",
      "serviceRadiusKm",
      "experienceYears",
      "description",
      "portfolioImages",
      "coverImage",
      "documents",
      "bankDetails",
      "equipmentList",
    ];
    for (const k of allowed) {
      if (req.body[k] !== undefined) vendor[k] = req.body[k];
    }
    await vendor.save();
    res.json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

export const createVendorService = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor profile not found" });

    if (vendor.verificationStatus !== "Approved") {
      return res.status(403).json({
        message: "Only approved vendors can publish services. Current status: " + vendor.verificationStatus,
      });
    }

    const {
      categoryId,
      title,
      titleHi,
      description,
      pricingModel,
      basePricePaise,
      minBookingPaise,
      extraHourPaise,
      inclusions,
      exclusions,
      additionalChargesNote,
      attributes,
      serviceLocations,
      operatingHours,
      media,
    } = req.body;

    if (!categoryId || !title || basePricePaise === undefined) {
      return res.status(400).json({ message: "categoryId, title, and basePricePaise are required" });
    }

    const service = await VendorService.create({
      vendorId: vendor._id,
      categoryId,
      title,
      titleHi,
      description,
      pricingModel: pricingModel || "fixed",
      basePricePaise: Math.round(Number(basePricePaise)),
      minBookingPaise: Math.round(Number(minBookingPaise) || 0),
      extraHourPaise: Math.round(Number(extraHourPaise) || 0),
      inclusions: inclusions || [],
      exclusions: exclusions || [],
      additionalChargesNote,
      attributes: attributes || {},
      serviceLocations: serviceLocations?.length ? serviceLocations : vendor.serviceAreas,
      operatingHours,
      media: media || { images: [], videos: [] },
      city: vendor.city,
    });

    // Update vendor starting price
    const minService = await VendorService.findOne({ vendorId: vendor._id, isActive: true, isDeleted: false })
      .sort({ basePricePaise: 1 })
      .select("basePricePaise");
    if (minService) {
      vendor.startingPricePaise = minService.basePricePaise;
      await vendor.save();
    }

    res.status(201).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
};

export const updateVendorService = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const service = await VendorService.findOne({ _id: req.params.id, vendorId: vendor._id });
    if (!service) return res.status(404).json({ message: "Service not found" });

    Object.assign(service, req.body);
    await service.save();
    res.json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
};

export const deleteVendorService = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const service = await VendorService.findOneAndUpdate(
      { _id: req.params.id, vendorId: vendor._id },
      { isDeleted: true, isActive: false },
      { new: true }
    );
    if (!service) return res.status(404).json({ message: "Service not found" });
    res.json({ success: true, message: "Service removed" });
  } catch (err) {
    next(err);
  }
};

export const createVendorPackage = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    if (vendor.verificationStatus !== "Approved") {
      return res.status(403).json({ message: "Only approved vendors can publish packages" });
    }

    const pkg = await Package.create({
      ...req.body,
      type: "vendor",
      vendorId: vendor._id,
      city: req.body.city || vendor.city,
    });
    res.status(201).json({ success: true, data: pkg });
  } catch (err) {
    next(err);
  }
};

export const getVendorAvailability = async (req, res, next) => {
  try {
    const vendorId = req.params.vendorId || (await resolveVendorForUser(req.user))?._id;
    if (!vendorId) return res.status(404).json({ message: "Vendor not found" });

    const slots = await VendorAvailability.find({ vendorId }).sort({ dateKey: 1 });
    res.json({ success: true, data: slots });
  } catch (err) {
    next(err);
  }
};

export const blockVendorDate = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const { dateKey, note = "Blocked by vendor" } = req.body;
    if (!dateKey) return res.status(400).json({ message: "dateKey (YYYY-MM-DD) is required" });

    const existing = await VendorAvailability.findOne({ vendorId: vendor._id, dateKey });
    if (existing && existing.status === "Booked") {
      return res.status(409).json({ message: "Cannot block a date that already has a confirmed booking" });
    }

    const slot = await VendorAvailability.findOneAndUpdate(
      { vendorId: vendor._id, dateKey },
      { status: "Blocked", note },
      { upsert: true, new: true }
    );
    res.json({ success: true, data: slot });
  } catch (err) {
    next(err);
  }
};

export const unblockVendorDate = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const slot = await VendorAvailability.findOne({
      vendorId: vendor._id,
      dateKey: req.params.dateKey,
    });
    if (slot && slot.status === "Booked") {
      return res.status(409).json({ message: "Cannot unblock a confirmed booking date" });
    }
    await VendorAvailability.deleteOne({ vendorId: vendor._id, dateKey: req.params.dateKey });
    res.json({ success: true, message: "Date unblocked" });
  } catch (err) {
    next(err);
  }
};

export const addVendorTeamMember = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const { name, email, phone, role = "Staff", permissions = ["view_bookings"] } = req.body;
    if (!name || !email) return res.status(400).json({ message: "Name and email are required" });

    const userDoc = await User.findOne({ email: email.toLowerCase().trim() });
    vendor.teamMembers.push({
      userId: userDoc?._id || null,
      name,
      email: email.toLowerCase().trim(),
      phone,
      role,
      permissions,
    });
    await vendor.save();
    res.status(201).json({ success: true, data: vendor.teamMembers });
  } catch (err) {
    next(err);
  }
};

export const uploadVendorImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image file is required" });
    }
    if (!req.file.mimetype.startsWith("image/")) {
      return res.status(400).json({ message: "Only image files are allowed" });
    }

    const b64 = Buffer.from(req.file.buffer).toString("base64");
    const dataURI = `data:${req.file.mimetype};base64,${b64}`;

    const result = await cloudinary.uploader.upload(dataURI, {
      folder: "utsavsetu_services",
      width: 900,
      height: 600,
      crop: "limit",
    });

    res.status(200).json({ success: true, url: result.secure_url });
  } catch (err) {
    next(err);
  }
};

export const getVendorEquipment = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const items = await Equipment.find({ vendorId: vendor._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
};

export const upsertVendorEquipment = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    const { itemName, category, totalQuantity, bookedQuantity = 0, damagedQuantity = 0, dailyRatePaise = 0, depositPaise = 0 } = req.body;
    if (Number(bookedQuantity) + Number(damagedQuantity) > Number(totalQuantity)) {
      return res.status(400).json({ message: "Booked + damaged cannot exceed total quantity" });
    }
    const item = await Equipment.create({
      vendorId: vendor._id,
      itemName,
      category,
      totalQuantity: Number(totalQuantity),
      bookedQuantity: Number(bookedQuantity),
      damagedQuantity: Number(damagedQuantity),
      dailyRatePaise: Number(dailyRatePaise),
      depositPaise: Number(depositPaise),
    });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

export const deleteVendorEquipment = async (req, res, next) => {
  try {
    const vendor = await resolveVendorForUser(req.user);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });
    await Equipment.deleteOne({ _id: req.params.id, vendorId: vendor._id });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
