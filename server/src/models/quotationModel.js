import mongoose from "mongoose";

const quotationItemSchema = new mongoose.Schema(
  {
    serviceName: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    unitPricePaise: { type: Number, required: true, min: 0 },
    totalPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const quotationRevisionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    items: { type: [quotationItemSchema], default: [] },
    additionalChargesPaise: { type: Number, default: 0 },
    travelChargesPaise: { type: Number, default: 0 },
    taxPaise: { type: Number, default: 0 },
    discountPaise: { type: Number, default: 0 },
    totalPaise: { type: Number, required: true },
    advanceRequiredPaise: { type: Number, required: true },
    remainingPaise: { type: Number, required: true },
    validUntil: { type: Date, required: true },
    terms: { type: String, default: "" },
    notes: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    revisions: { type: [quotationRevisionSchema], default: [] },
    currentVersion: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ["Pending", "Sent", "Accepted", "Rejected", "RevisionRequested", "Expired"],
      default: "Sent",
      index: true,
    },
    customerFeedback: { type: String, default: "" },
    acceptedVersion: { type: Number, default: null },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Quotation = mongoose.model("Quotation", quotationSchema);
export default Quotation;
