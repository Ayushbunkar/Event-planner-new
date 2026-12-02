import mongoose from "mongoose";

const refundSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amountPaise: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ["Requested", "Approved", "Processed", "Rejected"],
      default: "Requested",
      index: true,
    },
    gatewayRefundId: { type: String, default: "" },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    processedAt: { type: Date, default: null },
    adminNotes: { type: String, default: "" },
  },
  { timestamps: true }
);

const Refund = mongoose.model("Refund", refundSchema);
export default Refund;
