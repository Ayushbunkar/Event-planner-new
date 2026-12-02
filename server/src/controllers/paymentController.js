import crypto from "crypto";
import Payment from "../models/paymentModel.js";
import Booking from "../models/bookingModel.js";
import FinancialLedger from "../models/financialLedgerModel.js";
import Refund from "../models/refundModel.js";
import Settlement from "../models/settlementModel.js";
import { lockVendorDateAtomically } from "./bookingController.js";
import { generateCode } from "../utils/pricingHelper.js";
import { createNotification } from "../utils/notificationHelper.js";
import { logAudit } from "../utils/auditHelper.js";

const applySuccessfulPayment = async ({ payment, booking, actorId }) => {
  // Atomic lock on vendor date if not yet confirmed
  if (booking.status !== "Confirmed" && booking.status !== "InProgress" && booking.status !== "Completed") {
    const lock = await lockVendorDateAtomically({
      vendorId: booking.vendorId,
      dateKey: booking.dateKey,
      bookingId: booking._id,
    });
    if (!lock.ok) {
      const err = new Error(lock.reason);
      err.statusCode = 409;
      throw err;
    }
    booking.status = "Confirmed";
    booking.holdExpiresAt = null;
    booking.statusHistory.push({
      status: "Confirmed",
      changedBy: actorId,
      note: `Confirmed via payment ${payment.receiptNumber}`,
    });
  }

  booking.pricing.paidPaise = (booking.pricing.paidPaise || 0) + payment.amountPaise;
  booking.pricing.remainingPaise = Math.max(
    0,
    (booking.pricing.totalPaise || 0) - booking.pricing.paidPaise
  );
  booking.paymentStatus =
    booking.pricing.remainingPaise === 0 ? "Successful" : "PartiallyPaid";

  await booking.save();

  // Write financial ledger entries (proportionally split commission/payable)
  const total = Math.max(1, booking.pricing.totalPaise || payment.amountPaise);
  const commissionPart = Math.round(
    (payment.amountPaise * (booking.pricing.commissionPaise || 0)) / total
  );
  const vendorPart = Math.max(0, payment.amountPaise - commissionPart);

  await FinancialLedger.insertMany([
    {
      entryType: "CustomerPayment",
      bookingId: booking._id,
      paymentId: payment._id,
      vendorId: booking.vendorId,
      customerId: booking.customerId,
      amountPaise: payment.amountPaise,
      description: `Customer ${payment.paymentType} payment (${payment.method}) for ${booking.bookingCode}`,
      referenceId: payment.receiptNumber,
      createdBy: actorId,
    },
    {
      entryType: "PlatformCommission",
      bookingId: booking._id,
      paymentId: payment._id,
      vendorId: booking.vendorId,
      amountPaise: commissionPart,
      description: `Platform commission for ${booking.bookingCode}`,
      referenceId: payment.receiptNumber,
      createdBy: actorId,
    },
    {
      entryType: "VendorPayable",
      bookingId: booking._id,
      paymentId: payment._id,
      vendorId: booking.vendorId,
      amountPaise: vendorPart,
      description: `Vendor payable accrued for ${booking.bookingCode}`,
      referenceId: payment.receiptNumber,
      createdBy: actorId,
    },
  ]);

  await createNotification({
    userId: booking.customerId,
    type: "payment_success",
    title: `Payment Receipt ${payment.receiptNumber}`,
    titleHi: `भुगतान रसीद ${payment.receiptNumber}`,
    message: `₹${(payment.amountPaise / 100).toLocaleString("en-IN")} received for ${booking.bookingCode}.`,
    link: "/dashboard",
    dedupeKey: `pay_${payment._id}`,
  });
};

export const initiatePayment = async (req, res, next) => {
  try {
    const {
      bookingId,
      amountPaise,
      paymentType = "Advance",
      method = "UPI",
      idempotencyKey,
    } = req.body;

    if (!bookingId || !amountPaise || !idempotencyKey) {
      return res
        .status(400)
        .json({ message: "bookingId, amountPaise and idempotencyKey are required" });
    }

    // Idempotent check
    const existing = await Payment.findOne({ idempotencyKey });
    if (existing) {
      return res.json({ success: true, data: existing, idempotent: true });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (
      String(booking.customerId) !== String(req.user._id) &&
      !["Admin", "SuperAdmin", "Finance", "Operations"].includes(req.user.role)
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const gatewayConfigured = Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    );

    let gatewayOrderId = `order_${Date.now().toString(36)}`;
    if (gatewayConfigured) {
      const auth = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
      ).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Math.round(Number(amountPaise)),
          currency: "INR",
          receipt: idempotencyKey.slice(0, 40),
        }),
      });
      if (rzpRes.ok) {
        const rzpOrder = await rzpRes.json();
        if (rzpOrder?.id) gatewayOrderId = rzpOrder.id;
      }
    }

    const payment = await Payment.create({
      bookingId: booking._id,
      customerId: booking.customerId,
      vendorId: booking.vendorId,
      idempotencyKey,
      paymentType,
      method,
      amountPaise: Math.round(Number(amountPaise)),
      status: "Pending",
      provider: gatewayConfigured ? "razorpay" : "offline_or_manual",
      gatewayOrderId,
      receiptNumber: generateCode("RCPT"),
    });

    res.status(201).json({
      success: true,
      data: payment,
      gatewayConfigured,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
    });
  } catch (err) {
    next(err);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const {
      paymentId,
      gatewayPaymentId = "",
      gatewaySignature = "",
      manualVerificationNote = "",
    } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) return res.status(404).json({ message: "Payment not found" });

    if (payment.status === "Successful") {
      return res.json({ success: true, data: payment, idempotent: true });
    }

    const booking = await Booking.findById(payment.bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const isOfflineMethod = ["Cash", "BankTransfer"].includes(payment.method);
    const isFinanceOrAdmin = ["Finance", "Operations", "Admin", "SuperAdmin"].includes(
      req.user.role
    );

    if (isOfflineMethod) {
      if (!isFinanceOrAdmin && String(booking.customerId) !== String(req.user._id)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      // Cash/BankTransfer recorded as Successful only by Finance/Admin/Ops, or Pending for reconciliation
      if (!isFinanceOrAdmin) {
        payment.status = "Processing";
        payment.notes = manualVerificationNote || "Awaiting finance reconciliation";
        await payment.save();
        return res.json({
          success: true,
          message: "Offline payment submitted for Finance verification",
          data: payment,
        });
      }
      payment.signatureVerified = true;
      payment.notes = manualVerificationNote || "Verified by Finance/Admin";
    } else {
      // Online payment verification
      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (secret) {
        const expected = crypto
          .createHmac("sha256", secret)
          .update(`${payment.gatewayOrderId}|${gatewayPaymentId}`)
          .digest("hex");
        if (expected !== gatewaySignature) {
          payment.status = "Failed";
          await payment.save();
          return res.status(400).json({ message: "Invalid Razorpay payment signature" });
        }
        payment.signatureVerified = true;
      } else if (!isFinanceOrAdmin) {
        return res.status(503).json({
          message:
            "Online payment gateway (RAZORPAY_KEY_ID/SECRET) is not configured. Use Cash/BankTransfer or ask Finance to reconcile.",
        });
      } else {
        payment.signatureVerified = true;
      }
    }

    payment.gatewayPaymentId = gatewayPaymentId || `manual_${Date.now()}`;
    payment.gatewaySignature = gatewaySignature;
    payment.status = "Successful";
    payment.paidAt = new Date();
    await payment.save();

    await applySuccessfulPayment({ payment, booking, actorId: req.user._id });

    res.json({ success: true, data: { payment, booking } });
  } catch (err) {
    next(err);
  }
};

export const razorpayWebhook = async (req, res, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(503).json({ message: "Webhook secret not configured" });
    }
    const signature = req.headers["x-razorpay-signature"];
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (signature !== expected) {
      return res.status(400).json({ message: "Invalid webhook signature" });
    }

    const orderId = req.body?.payload?.payment?.entity?.order_id;
    const gatewayPaymentId = req.body?.payload?.payment?.entity?.id;
    const payment = await Payment.findOne({ gatewayOrderId: orderId });
    if (!payment) return res.status(200).json({ received: true });

    if (payment.status === "Successful") {
      return res.status(200).json({ received: true, duplicate: true });
    }

    const booking = await Booking.findById(payment.bookingId);
    payment.status = "Successful";
    payment.gatewayPaymentId = gatewayPaymentId;
    payment.signatureVerified = true;
    payment.paidAt = new Date();
    await payment.save();

    if (booking) {
      await applySuccessfulPayment({ payment, booking, actorId: booking.customerId });
    }

    res.status(200).json({ received: true });
  } catch (err) {
    next(err);
  }
};

export const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ customerId: req.user._id })
      .populate("bookingId", "bookingCode eventDate status")
      .populate("vendorId", "businessName city")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
};

export const requestRefund = async (req, res, next) => {
  try {
    const { bookingId, amountPaise, reason } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (String(booking.customerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    if ((booking.pricing?.paidPaise || 0) < Number(amountPaise)) {
      return res.status(400).json({ message: "Refund amount exceeds paid amount" });
    }

    const refund = await Refund.create({
      bookingId: booking._id,
      customerId: req.user._id,
      amountPaise: Math.round(Number(amountPaise)),
      reason,
      status: "Requested",
    });

    booking.status = "RefundRequested";
    await booking.save();

    res.status(201).json({ success: true, data: refund });
  } catch (err) {
    next(err);
  }
};

export const processRefund = async (req, res, next) => {
  try {
    const { status, adminNotes = "" } = req.body; // Processed | Rejected
    const refund = await Refund.findById(req.params.id);
    if (!refund) return res.status(404).json({ message: "Refund not found" });

    refund.status = status;
    refund.adminNotes = adminNotes;
    refund.processedBy = req.user._id;
    refund.processedAt = new Date();
    await refund.save();

    const booking = await Booking.findById(refund.bookingId);
    if (status === "Processed" && booking) {
      booking.status = "Refunded";
      booking.paymentStatus =
        refund.amountPaise >= (booking.pricing?.paidPaise || 0)
          ? "Refunded"
          : "PartiallyRefunded";
      await booking.save();

      await FinancialLedger.create({
        entryType: "Refund",
        bookingId: booking._id,
        vendorId: booking.vendorId,
        customerId: booking.customerId,
        amountPaise: -Math.abs(refund.amountPaise),
        description: `Refund processed for ${booking.bookingCode}: ${refund.reason}`,
        referenceId: String(refund._id),
        createdBy: req.user._id,
      });
    }

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `REFUND_${status.toUpperCase()}`,
      targetType: "Refund",
      targetId: refund._id,
      details: { amountPaise: refund.amountPaise, adminNotes },
    });

    res.json({ success: true, data: refund });
  } catch (err) {
    next(err);
  }
};

export const getFinanceDashboard = async (req, res, next) => {
  try {
    const [ledger, payments, refunds, settlements] = await Promise.all([
      FinancialLedger.find()
        .populate("bookingId", "bookingCode")
        .populate("vendorId", "businessName")
        .sort({ createdAt: -1 })
        .limit(200),
      Payment.find()
        .populate("bookingId", "bookingCode")
        .populate("customerId", "name email")
        .populate("vendorId", "businessName")
        .sort({ createdAt: -1 })
        .limit(100),
      Refund.find()
        .populate("bookingId", "bookingCode")
        .populate("customerId", "name")
        .sort({ createdAt: -1 }),
      Settlement.find()
        .populate("vendorId", "businessName city bankDetails")
        .sort({ createdAt: -1 }),
    ]);

    const sumByType = (type) =>
      ledger
        .filter((e) => e.entryType === type)
        .reduce((acc, e) => acc + e.amountPaise, 0);

    const summary = {
      customerPaymentsPaise: sumByType("CustomerPayment"),
      platformCommissionPaise: sumByType("PlatformCommission"),
      vendorPayablePaise: sumByType("VendorPayable"),
      refundsPaise: Math.abs(sumByType("Refund")),
      settlementsPaidPaise: Math.abs(sumByType("SettlementPayout")),
    };

    res.json({
      success: true,
      data: { summary, ledger, payments, refunds, settlements },
    });
  } catch (err) {
    next(err);
  }
};

export const releaseEscrowForBooking = async ({ booking, actorId }) => {
  if (!booking || (booking.pricing?.paidPaise || 0) <= 0) return null;
  const existing = await Settlement.findOne({ bookingIds: booking._id });
  if (existing) return existing;

  const grossPaise = booking.pricing.paidPaise;
  const commissionPaise = Math.min(grossPaise, booking.pricing.commissionPaise || 0);
  const netPayoutPaise = Math.max(0, grossPaise - commissionPaise);
  if (netPayoutPaise <= 0) return null;

  const payoutReference = `AUTO-ESCROW-${booking.bookingCode}`;
  const settlement = await Settlement.create({
    vendorId: booking.vendorId?._id || booking.vendorId,
    bookingIds: [booking._id],
    grossPaise,
    commissionPaise,
    netPayoutPaise,
    status: "Completed",
    payoutReference,
    processedBy: actorId,
    paidAt: new Date(),
    notes: "Escrow auto-released upon booking completion / QR check-in",
  });

  await FinancialLedger.create({
    entryType: "SettlementPayout",
    bookingId: booking._id,
    vendorId: booking.vendorId?._id || booking.vendorId,
    amountPaise: -netPayoutPaise,
    description: `Escrow auto-release (${payoutReference})`,
    referenceId: payoutReference,
    createdBy: actorId,
  });

  return settlement;
};

export const createSettlement = async (req, res, next) => {
  try {
    const { vendorId, bookingIds = [], grossAmountPaise, commissionPaise, adjustmentPaise = 0, payoutReference = "", notes = "" } = req.body;
    const netPayoutPaise = Math.max(
      0,
      Math.round(Number(grossAmountPaise) - Number(commissionPaise) + Number(adjustmentPaise))
    );

    const settlement = await Settlement.create({
      vendorId,
      bookingIds,
      grossAmountPaise: Math.round(Number(grossAmountPaise)),
      commissionPaise: Math.round(Number(commissionPaise)),
      adjustmentPaise: Math.round(Number(adjustmentPaise)),
      netPayoutPaise,
      status: payoutReference ? "Completed" : "Pending",
      payoutReference,
      processedBy: payoutReference ? req.user._id : null,
      processedAt: payoutReference ? new Date() : null,
      notes,
    });

    if (payoutReference && bookingIds.length > 0) {
      await FinancialLedger.create({
        entryType: "SettlementPayout",
        bookingId: bookingIds[0],
        vendorId,
        amountPaise: -netPayoutPaise,
        description: `Vendor settlement payout (${payoutReference})`,
        referenceId: payoutReference,
        createdBy: req.user._id,
      });
    }

    res.status(201).json({ success: true, data: settlement });
  } catch (err) {
    next(err);
  }
};
