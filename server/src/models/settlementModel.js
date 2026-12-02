import mongoose from "mongoose";

const settlementSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      index: true,
    },
    bookingIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Booking" }],
    grossAmountPaise: { type: Number, required: true },
    commissionPaise: { type: Number, required: true },
    adjustmentPaise: { type: Number, default: 0 },
    netPayoutPaise: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["Pending", "Processing", "Completed", "Failed"],
      default: "Pending",
      index: true,
    },
    payoutReference: { type: String, default: "" },
    payoutMethod: { type: String, default: "BankTransfer" },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    processedAt: { type: Date, default: null },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

const Settlement = mongoose.model("Settlement", settlementSchema);
export default Settlement;
