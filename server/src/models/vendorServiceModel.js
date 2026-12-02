import mongoose from "mongoose";

const vendorServiceSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCategory",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    titleHi: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    pricingModel: {
      type: String,
      enum: [
        "fixed",
        "per_hour",
        "per_day",
        "per_plate",
        "per_guest",
        "per_person",
        "per_item",
        "per_km",
        "custom",
        "starting_price",
      ],
      default: "fixed",
    },
    basePricePaise: { type: Number, required: true, min: 0 },
    minBookingPaise: { type: Number, default: 0, min: 0 },
    extraHourPaise: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "INR" },
    inclusions: { type: [String], default: [] },
    exclusions: { type: [String], default: [] },
    additionalChargesNote: { type: String, default: "" },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
    serviceLocations: { type: [String], default: [] },
    operatingHours: { type: String, default: "07:00 AM - 11:00 PM" },
    media: {
      images: { type: [String], default: [] },
      videos: { type: [String], default: [] },
    },
    city: { type: String, default: "", index: true },
    isActive: { type: Boolean, default: true, index: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

vendorServiceSchema.index({ title: "text", titleHi: "text", description: "text" });

const VendorService = mongoose.model("VendorService", vendorServiceSchema);
export default VendorService;
