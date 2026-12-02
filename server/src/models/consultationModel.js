import mongoose from "mongoose";

const consultationSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, index: true },
    visitType: {
      type: String,
      enum: ["SiteVisit", "Tasting", "MakeupTrial", "VirtualConsultation", "PlanningMeeting"],
      default: "SiteVisit",
    },
    dateKey: { type: String, required: true },
    timeSlot: { type: String, required: true },
    meetingLink: { type: String, default: "" },
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Requested", "Confirmed", "Rescheduled", "Completed", "Cancelled"],
      default: "Requested",
    },
  },
  { timestamps: true }
);

consultationSchema.index({ vendorId: 1, dateKey: 1, timeSlot: 1 }, { unique: true });

const Consultation = mongoose.model("Consultation", consultationSchema);
export default Consultation;
