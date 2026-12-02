import mongoose from "mongoose";

const packageItemSchema = new mongoose.Schema(
  {
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: "VendorService", default: null },
    categoryName: { type: String, default: "" },
    title: { type: String, required: true },
    titleHi: { type: String, default: "" },
    pricePaise: { type: Number, required: true, min: 0 },
    removable: { type: Boolean, default: false },
  },
  { _id: true }
);

const packageSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["platform", "vendor"],
      default: "platform",
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      default: null,
      index: true,
    },
    eventType: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    nameHi: { type: String, default: "", trim: true },
    description: { type: String, default: "" },
    images: { type: [String], default: [] },
    includedServices: { type: [packageItemSchema], default: [] },
    excludedServices: { type: [String], default: [] },
    customizableOptions: {
      type: [
        {
          label: { type: String, required: true },
          labelHi: { type: String, default: "" },
          pricePaise: { type: Number, required: true, min: 0 },
        },
      ],
      default: [],
    },
    basePricePaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    guestCapacity: { type: Number, default: 50 },
    city: { type: String, default: "All Cities" },
    cancellationPolicy: {
      type: String,
      default: "Free cancellation up to 7 days before event date.",
    },
    additionalChargesNote: { type: String, default: "" },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Package = mongoose.model("Package", packageSchema);
export default Package;
