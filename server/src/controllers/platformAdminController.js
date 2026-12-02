import User from "../models/userModel.js";
import Vendor from "../models/vendorModel.js";
import ServiceCategory from "../models/serviceCategoryModel.js";
import Package from "../models/packageModel.js";
import Event from "../models/eventModel.js";
import Booking from "../models/bookingModel.js";
import Payment from "../models/paymentModel.js";
import Refund from "../models/refundModel.js";
import Settlement from "../models/settlementModel.js";
import Review from "../models/reviewModel.js";
import Coupon from "../models/couponModel.js";
import AuditLog from "../models/auditLogModel.js";
import Notification from "../models/notificationModel.js";
import SupportTicket from "../models/supportTicketModel.js";
import WorkerProfile from "../models/workerProfileModel.js";
import WorkerBooking from "../models/workerBookingModel.js";
import { computeReadinessAndBudget } from "./eventController.js";
import { createNotification } from "../utils/notificationHelper.js";
import { logAudit } from "../utils/auditHelper.js";
import { generateCode } from "../utils/pricingHelper.js";

// ==================== SUPER ADMIN ====================
export const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalCustomers,
      totalVendors,
      verifiedVendors,
      pendingVerifications,
      totalEvents,
      bookings,
      pendingRefunds,
      pendingSettlements,
      recentAudits,
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ["Customer", "User"] } }),
      Vendor.countDocuments({ isDeleted: false }),
      Vendor.countDocuments({ isDeleted: false, verificationStatus: "Approved" }),
      Vendor.countDocuments({
        isDeleted: false,
        verificationStatus: { $in: ["Submitted", "UnderReview", "AdditionalInfoRequired"] },
      }),
      Event.countDocuments(),
      Booking.find().select("status pricing city"),
      Refund.countDocuments({ status: "Requested" }),
      Settlement.countDocuments({ status: "Pending" }),
      AuditLog.find().populate("actorId", "name email role").sort({ createdAt: -1 }).limit(15),
    ]);

    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter((b) =>
      ["Confirmed", "InProgress", "Completed"].includes(b.status)
    ).length;
    const cancelledBookings = bookings.filter((b) => b.status === "Cancelled").length;

    const grossBookingValuePaise = bookings
      .filter((b) => b.status !== "Cancelled")
      .reduce((sum, b) => sum + (b.pricing?.totalPaise || 0), 0);
    const platformRevenuePaise = bookings
      .filter((b) => ["Confirmed", "InProgress", "Completed"].includes(b.status))
      .reduce((sum, b) => sum + (b.pricing?.commissionPaise || 0), 0);

    // Popular cities
    const cityCounts = {};
    for (const b of bookings) {
      if (b.city) cityCounts[b.city] = (cityCounts[b.city] || 0) + 1;
    }
    const popularCities = Object.entries(cityCounts)
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    res.json({
      success: true,
      data: {
        metrics: {
          totalCustomers,
          totalVendors,
          verifiedVendors,
          pendingVerifications,
          totalEvents,
          totalBookings,
          confirmedBookings,
          cancelledBookings,
          grossBookingValuePaise,
          platformRevenuePaise,
          pendingRefunds,
          pendingSettlements,
        },
        popularCities,
        recentAudits,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const listAdminVendors = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { isDeleted: false };
    if (status) filter.verificationStatus = status;
    const vendors = await Vendor.find(filter)
      .populate("categories", "nameEn nameHi")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: vendors });
  } catch (err) {
    next(err);
  }
};

export const verifyVendor = async (req, res, next) => {
  try {
    const { verificationStatus, rejectionReason = "", commissionRateBps } = req.body;
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    vendor.verificationStatus = verificationStatus;
    vendor.rejectionReason = rejectionReason;
    if (commissionRateBps !== undefined) {
      vendor.commissionRateBps = Number(commissionRateBps);
    }
    if (verificationStatus === "Approved") {
      vendor.verifiedAt = new Date();
      vendor.verifiedBy = req.user._id;
    }
    await vendor.save();

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `VENDOR_${verificationStatus.toUpperCase()}`,
      targetType: "Vendor",
      targetId: vendor._id,
      details: { businessName: vendor.businessName, rejectionReason },
    });

    await createNotification({
      userId: vendor.ownerId,
      type: "vendor_verification",
      title: `Vendor Status: ${verificationStatus}`,
      titleHi: `विक्रेता सत्यापन स्थिति: ${verificationStatus}`,
      message: rejectionReason || `Your vendor account is now ${verificationStatus}.`,
      link: "/vendor-dashboard",
    });

    res.json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

export const upsertCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    let cat;
    if (id) {
      cat = await ServiceCategory.findByIdAndUpdate(id, req.body, { new: true });
    } else {
      cat = await ServiceCategory.create(req.body);
    }
    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: id ? "CATEGORY_UPDATED" : "CATEGORY_CREATED",
      targetType: "ServiceCategory",
      targetId: cat._id,
      details: { nameEn: cat.nameEn },
    });
    res.json({ success: true, data: cat });
  } catch (err) {
    next(err);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    await ServiceCategory.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Category deleted" });
  } catch (err) {
    next(err);
  }
};

export const upsertAdminPackage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pkg = id
      ? await Package.findByIdAndUpdate(id, req.body, { new: true })
      : await Package.create({ ...req.body, type: req.body.type || "platform" });
    res.json({ success: true, data: pkg });
  } catch (err) {
    next(err);
  }
};

export const listAdminBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate("customerId", "name email phone")
      .populate("vendorId", "businessName city")
      .populate("assignedManagerId", "name email")
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
};

export const assignEventManager = async (req, res, next) => {
  try {
    const { managerId, bookingId, eventId } = req.body;
    if (bookingId) {
      await Booking.findByIdAndUpdate(bookingId, { assignedManagerId: managerId });
    }
    if (eventId) {
      await Event.findByIdAndUpdate(eventId, { assignedManagerId: managerId });
    }
    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "ASSIGN_EVENT_MANAGER",
      targetType: eventId ? "Event" : "Booking",
      targetId: eventId || bookingId,
      details: { managerId },
    });
    res.json({ success: true, message: "Event manager assigned" });
  } catch (err) {
    next(err);
  }
};

export const listAdminUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { ...(role ? { role } : {}), ...(isActive !== undefined ? { isActive } : {}) },
      { new: true }
    ).select("-password");
    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "USER_ROLE_UPDATED",
      targetType: "User",
      targetId: req.params.id,
      details: { role, isActive },
    });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

export const listCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
};

export const createCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
};

export const moderateReview = async (req, res, next) => {
  try {
    const { moderationStatus } = req.body;
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { moderationStatus },
      { new: true }
    );
    res.json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

export const listAdminReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate("customerId", "name")
      .populate("vendorId", "businessName")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

// ==================== EVENT MANAGER ====================
export const getManagerDashboard = async (req, res, next) => {
  try {
    const filter = ["Admin", "SuperAdmin"].includes(req.user.role)
      ? {}
      : { assignedManagerId: req.user._id };

    const [events, bookings] = await Promise.all([
      Event.find(filter).populate("customerId", "name phone city").sort({ eventDate: 1 }),
      Booking.find(filter)
        .populate("vendorId", "businessName mobile city")
        .populate("customerId", "name phone")
        .sort({ eventDate: 1 }),
    ]);
    res.json({ success: true, data: { events, bookings } });
  } catch (err) {
    next(err);
  }
};

// ==================== OPERATIONS ====================
export const getOperationsDashboard = async (req, res, next) => {
  try {
    const [unverifiedBookings, pendingPayments, openTickets, workerBookings] = await Promise.all([
      Booking.find({ opsVerified: false, status: { $ne: "Cancelled" } })
        .populate("customerId", "name phone")
        .populate("vendorId", "businessName mobile city")
        .sort({ createdAt: -1 })
        .limit(50),
      Payment.find({ status: { $in: ["Pending", "Processing"] } })
        .populate("bookingId", "bookingCode")
        .populate("customerId", "name")
        .sort({ createdAt: -1 })
        .limit(50),
      SupportTicket.find({ status: { $in: ["Open", "InProgress"] } })
        .populate("userId", "name email role")
        .sort({ createdAt: -1 }),
      WorkerBooking.find({
        status: { $in: ["Requested", "Confirmed", "CheckedIn", "ReplacementRequested", "NoShow"] },
      })
        .populate("workerId", "displayName categoryLabel city locality")
        .populate("customerId", "name phone")
        .sort({ dateKey: 1 })
        .limit(50),
    ]);

    res.json({
      success: true,
      data: { unverifiedBookings, pendingPayments, openTickets, workerBookings },
    });
  } catch (err) {
    next(err);
  }
};

export const verifyBookingOps = async (req, res, next) => {
  try {
    const { opsVerified = true, opsNotes = "" } = req.body;
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { opsVerified, opsNotes },
      { new: true }
    );
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};

// ==================== NOTIFICATIONS & SUPPORT ====================
export const getMyNotifications = async (req, res, next) => {
  try {
    const items = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(40);
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
};

export const markNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const getControlRoomData = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId).populate("customerId", "name phone");
    if (!event) return res.status(404).json({ message: "Event not found" });

    const [bookings, workerBookings] = await Promise.all([
      Booking.find({ eventId: event._id }).populate("vendorId", "businessName mobile city vendorType"),
      WorkerBooking.find({ eventId: event._id }).populate("workerId", "displayName categoryLabel"),
    ]);

    const { readiness } = computeReadinessAndBudget(event, bookings, workerBookings);

    const alerts = [];
    bookings.forEach((b) => {
      if (b.status === "AwaitingPayment") alerts.push(`Payment pending for ${b.vendorId?.businessName} (${b.bookingCode})`);
      if (b.vendorArrivalStatus === "Delayed") alerts.push(`Vendor delayed: ${b.vendorId?.businessName}`);
    });
    workerBookings.forEach((w) => {
      if (w.status === "ReplacementRequested" || w.status === "NoShow") {
        alerts.push(`Worker ${w.status}: ${w.workerId?.displayName} (${w.bookingCode})`);
      }
    });

    res.json({
      success: true,
      data: { event, bookings, workerBookings, readiness, alerts },
    });
  } catch (err) {
    next(err);
  }
};

export const getSupportTickets = async (req, res, next) => {
  try {
    const isStaff = ["Admin", "SuperAdmin", "Operations", "Support"].includes(req.user.role);
    const filter = isStaff ? {} : { userId: req.user._id };
    const tickets = await SupportTicket.find(filter)
      .populate("userId", "name email role")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
};

export const createSupportTicket = async (req, res, next) => {
  try {
    const { subject, category = "Other", priority = "Medium", description, bookingId = null } = req.body;
    const ticket = await SupportTicket.create({
      ticketCode: generateCode("TKT"),
      userId: req.user._id,
      bookingId,
      subject,
      category,
      priority,
      description,
      messages: [{ senderId: req.user._id, senderRole: req.user.role, text: description }],
    });
    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

export const replySupportTicket = async (req, res, next) => {
  try {
    const { text, status } = req.body;
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    ticket.messages.push({ senderId: req.user._id, senderRole: req.user.role, text });
    if (status) ticket.status = status;
    await ticket.save();
    res.json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
};

export const listAdminWorkers = async (req, res, next) => {
  try {
    const workers = await WorkerProfile.find().sort({ createdAt: -1 });
    res.json({ success: true, data: workers });
  } catch (err) {
    next(err);
  }
};

export const verifyWorker = async (req, res, next) => {
  try {
    const { verificationStatus } = req.body;
    const worker = await WorkerProfile.findByIdAndUpdate(
      req.params.id,
      { verificationStatus },
      { new: true }
    );
    if (!worker) return res.status(404).json({ message: "Worker not found" });

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `WORKER_${verificationStatus.toUpperCase()}`,
      targetType: "WorkerProfile",
      targetId: worker._id,
      details: { displayName: worker.displayName },
    });

    res.json({ success: true, data: worker });
  } catch (err) {
    next(err);
  }
};

export const registerPushToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: "Push token is required" });
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { expoPushTokens: token },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const unregisterPushToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (token) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { expoPushTokens: token },
      });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
