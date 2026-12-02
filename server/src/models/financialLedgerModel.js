import mongoose from "mongoose";

const financialLedgerSchema = new mongoose.Schema(
  {
    entryType: {
      type: String,
      enum: [
        "CustomerPayment",
        "PlatformCommission",
        "VendorPayable",
        "Refund",
        "SettlementPayout",
        "SettlementAdjustment",
      ],
      required: true,
      index: true,
    },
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
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      default: null,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    amountPaise: { type: Number, required: true }, // Positive credit, negative debit
    currency: { type: String, default: "INR" },
    description: { type: String, required: true },
    referenceId: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

const FinancialLedger = mongoose.model("FinancialLedger", financialLedgerSchema);
export default FinancialLedger;
