import mongoose from "mongoose";

const workerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    displayName: { type: String, required: true, trim: true },
    photo: { type: String, default: "/images/event-support.jpg" },
    categorySlug: { type: String, required: true, index: true },
    categoryLabel: { type: String, required: true },
    categoryLabelHi: { type: String, default: "" },
    skills: { type: [String], default: [] },
    bio: { type: String, default: "" },
    city: { type: String, required: true, index: true },
    locality: { type: String, default: "", index: true },
    serviceRadiusKm: { type: Number, default: 15 },
    languages: { type: [String], default: ["Hindi"] },
    experienceYears: { type: Number, default: 1 },
    pricingModel: {
      type: String,
      enum: ["per_hour", "per_shift", "per_day", "per_event", "per_task"],
      default: "per_hour",
    },
    ratePaise: { type: Number, required: true, min: 0 },
    minDuration: { type: Number, default: 3 }, // hours or shifts/days
    overtimeRatePaise: { type: Number, default: 0 },
    travelChargePaise: { type: Number, default: 0 },
    availableShifts: {
      type: [String],
      enum: ["Morning", "Afternoon", "Evening", "Night", "FullDay"],
      default: ["Morning", "Afternoon", "Evening"],
    },
    isAvailableNow: { type: Boolean, default: true, index: true },
    blockedDates: { type: [String], default: [] }, // YYYY-MM-DD
    maxTeamSize: { type: Number, default: 1 }, // >1 if worker can bring helpers
    cancellationPolicy: {
      type: String,
      default: "Free cancellation up to 12 hours before shift.",
    },
    // Private fields — NEVER returned on public endpoints
    privateInfo: {
      phone: { type: String, default: "" },
      homeAddress: { type: String, default: "" },
      aadhaarMasked: { type: String, default: "" },
      upiId: { type: String, default: "" },
    },
    verificationStatus: {
      type: String,
      enum: ["Submitted", "Approved", "Rejected", "Suspended"],
      default: "Submitted",
      index: true,
    },
    completedJobsCount: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

workerProfileSchema.index({
  displayName: "text",
  categoryLabel: "text",
  categoryLabelHi: "text",
  skills: "text",
  city: "text",
  locality: "text",
});

const WorkerProfile = mongoose.model("WorkerProfile", workerProfileSchema);
export default WorkerProfile;
