import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true, // One review per completed booking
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
    overallRating: { type: Number, required: true, min: 1, max: 5 },
    serviceQualityRating: { type: Number, required: true, min: 1, max: 5 },
    professionalismRating: { type: Number, required: true, min: 1, max: 5 },
    timelinessRating: { type: Number, required: true, min: 1, max: 5 },
    valueForMoneyRating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "" },
    photos: { type: [String], default: [] },
    vendorReply: { type: String, default: "" },
    vendorRepliedAt: { type: Date, default: null },
    moderationStatus: {
      type: String,
      enum: ["Published", "Hidden", "Flagged"],
      default: "Published",
    },
  },
  { timestamps: true }
);

const Review = mongoose.model("Review", reviewSchema);
export default Review;
