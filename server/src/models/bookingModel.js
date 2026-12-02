import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      default: null,
      index: true,
    },
    functionId: { type: String, default: null },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "VendorService",
      default: null,
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Package",
      default: null,
    },
    eventDate: { type: Date, required: true, index: true },
    dateKey: { type: String, required: true, index: true }, // YYYY-MM-DD
    startTime: { type: String, default: "09:00" },
    endTime: { type: String, default: "22:00" },
    eventLocation: { type: String, required: true },
    city: { type: String, default: "" },
    guestCount: { type: Number, default: 50, min: 1 },
    categoryAnswers: { type: mongoose.Schema.Types.Mixed, default: {} },
    couponCode: { type: String, default: "" },
    pricing: {
      basePaise: { type: Number, default: 0 },
      extraPaise: { type: Number, default: 0 },
      travelPaise: { type: Number, default: 0 },
      taxPaise: { type: Number, default: 0 },
      platformFeePaise: { type: Number, default: 0 },
      discountPaise: { type: Number, default: 0 },
      totalPaise: { type: Number, default: 0 },
      advancePaise: { type: Number, default: 0 },
      paidPaise: { type: Number, default: 0 },
      remainingPaise: { type: Number, default: 0 },
      commissionRateBps: { type: Number, default: 1000 },
      commissionPaise: { type: Number, default: 0 },
      vendorPayablePaise: { type: Number, default: 0 },
      currency: { type: String, default: "INR" },
    },
    paymentStatus: {
      type: String,
      enum: [
        "Pending",
        "Processing",
        "PartiallyPaid",
        "Successful",
        "Failed",
        "Refunded",
        "PartiallyRefunded",
      ],
      default: "Pending",
      index: true,
    },
    status: {
      type: String,
      enum: [
        "Draft",
        "EnquirySubmitted",
        "QuotationPending",
        "QuotationSent",
        "AwaitingCustomerApproval",
        "AwaitingPayment",
        "Confirmed",
        "InProgress",
        "Completed",
        "Cancelled",
        "RefundRequested",
        "Refunded",
        "Disputed",
      ],
      default: "EnquirySubmitted",
      index: true,
    },
    statusHistory: [
      {
        status: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        note: String,
        changedAt: { type: Date, default: Date.now },
      },
    ],
    holdExpiresAt: { type: Date, default: null },
    cancellationPolicy: {
      type: String,
      default: "Free cancellation up to 7 days before event date.",
    },
    cancellationReason: { type: String, default: "" },
    specialInstructions: { type: String, default: "" },
    assignedManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    opsVerified: { type: Boolean, default: false },
    opsNotes: { type: String, default: "" },
    crmStage: {
      type: String,
      enum: ["New", "Contacted", "QuotationSent", "Negotiation", "Converted", "Lost"],
      default: "New",
    },
    crmNotes: {
      type: [{ note: String, createdAt: { type: Date, default: Date.now } }],
      default: [],
    },
    vendorArrivalStatus: {
      type: String,
      enum: ["NotArrived", "OnTheWay", "Arrived", "Delayed", "SetupComplete"],
      default: "NotArrived",
    },
    vendorArrivedAt: { type: Date, default: null },
    cateringMenu: {
      items: { type: [String], default: [] },
      dietaryType: { type: String, default: "Pure Veg" },
      approvedByCustomer: { type: Boolean, default: false },
      approvedAt: { type: Date, default: null },
    },
    messages: {
      type: [
        {
          senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
          senderRole: String,
          senderName: String,
          text: String,
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    replacementHistory: {
      type: [
        {
          originalVendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
          replacementVendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
          reason: String,
          approvedByCustomer: { type: Boolean, default: false },
          replacedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

bookingSchema.index({ vendorId: 1, dateKey: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
