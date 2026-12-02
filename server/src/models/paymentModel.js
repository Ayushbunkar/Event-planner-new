import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    paymentType: {
      type: String,
      enum: ["Advance", "Partial", "Final", "Full"],
      default: "Advance",
    },
    method: {
      type: String,
      enum: ["UPI", "Card", "NetBanking", "Wallet", "Cash", "BankTransfer", "Razorpay"],
      default: "UPI",
    },
    amountPaise: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["Pending", "Processing", "Successful", "Failed", "Refunded"],
      default: "Pending",
      index: true,
    },
    provider: { type: String, default: "razorpay" },
    gatewayOrderId: { type: String, default: "" },
    gatewayPaymentId: { type: String, default: "" },
    gatewaySignature: { type: String, default: "" },
    signatureVerified: { type: Boolean, default: false },
    receiptNumber: { type: String, default: "" },
    notes: { type: String, default: "" },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
