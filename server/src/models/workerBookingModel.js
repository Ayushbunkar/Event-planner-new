import mongoose from "mongoose";

const workerBookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    workerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WorkerProfile",
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      default: null,
      index: true,
    },
    categoryLabel: { type: String, required: true },
    dateKey: { type: String, required: true, index: true }, // YYYY-MM-DD
    shift: {
      type: String,
      enum: ["Morning", "Afternoon", "Evening", "Night", "FullDay"],
      default: "Morning",
    },
    urgency: {
      type: String,
      enum: ["Today", "Tomorrow", "Scheduled"],
      default: "Scheduled",
    },
    workerCount: { type: Number, default: 1, min: 1 },
    durationUnits: { type: Number, default: 4, min: 1 }, // hours/days/shifts
    pricingModel: { type: String, default: "per_hour" },
    city: { type: String, required: true },
    locality: { type: String, default: "" },
    exactAddress: { type: String, required: true }, // Hidden from worker until Accepted/Confirmed
    taskDescription: { type: String, default: "" },
    foodArrangement: { type: Boolean, default: false },
    pricing: {
      unitRatePaise: { type: Number, required: true },
      labourTotalPaise: { type: Number, required: true },
      travelChargePaise: { type: Number, default: 0 },
      emergencyChargePaise: { type: Number, default: 0 },
      platformFeePaise: { type: Number, default: 0 },
      totalPaise: { type: Number, required: true },
      workerPayoutPaise: { type: Number, required: true },
      currency: { type: String, default: "INR" },
    },
    status: {
      type: String,
      enum: [
        "Requested",
        "Accepted",
        "Rejected",
        "Confirmed",
        "CheckedIn",
        "Completed",
        "Cancelled",
        "NoShow",
        "ReplacementRequested",
      ],
      default: "Requested",
      index: true,
    },
    checkInAt: { type: Date, default: null },
    checkOutAt: { type: Date, default: null },
    customerConfirmedCompletion: { type: Boolean, default: false },
    payoutStatus: {
      type: String,
      enum: ["Pending", "Released"],
      default: "Pending",
    },
    issueNote: { type: String, default: "" },
  },
  { timestamps: true }
);

const WorkerBooking = mongoose.model("WorkerBooking", workerBookingSchema);
export default WorkerBooking;
