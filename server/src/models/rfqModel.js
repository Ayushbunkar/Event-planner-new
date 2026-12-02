import mongoose from "mongoose";

const rfqBidSchema = new mongoose.Schema(
  {
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
    vendorName: { type: String, required: true },
    amountPaise: { type: Number, required: true, min: 1 },
    inclusions: { type: String, default: "" },
    exclusions: { type: String, default: "" },
    notes: { type: String, default: "" },
    validUntil: { type: Date, default: () => new Date(Date.now() + 7 * 86400000) },
    status: {
      type: String,
      enum: ["Submitted", "Accepted", "Rejected"],
      default: "Submitted",
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const rfqSchema = new mongoose.Schema(
  {
    rfqCode: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", default: null },
    title: { type: String, required: true },
    categorySlug: { type: String, required: true, index: true },
    city: { type: String, required: true, index: true },
    eventDate: { type: Date, required: true },
    guestCount: { type: Number, default: 100 },
    maxBudgetPaise: { type: Number, required: true, min: 1 },
    description: { type: String, default: "" },
    isPublic: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["Open", "Awarded", "Closed", "Expired"],
      default: "Open",
      index: true,
    },
    bids: { type: [rfqBidSchema], default: [] },
    awardedBidId: { type: String, default: null },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },
  },
  { timestamps: true }
);

const RFQ = mongoose.model("RFQ", rfqSchema);
export default RFQ;
