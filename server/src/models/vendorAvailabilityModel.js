import mongoose from "mongoose";

const vendorAvailabilitySchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },
    dateKey: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    status: {
      type: String,
      enum: ["Available", "Blocked", "Held", "Booked"],
      default: "Booked",
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    holdExpiresAt: {
      type: Date,
      default: null,
    },
    note: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Atomic uniqueness constraint: one vendor cannot have two active locks on the same dateKey
vendorAvailabilitySchema.index({ vendorId: 1, dateKey: 1 }, { unique: true });

const VendorAvailability = mongoose.model(
  "VendorAvailability",
  vendorAvailabilitySchema
);
export default VendorAvailability;
