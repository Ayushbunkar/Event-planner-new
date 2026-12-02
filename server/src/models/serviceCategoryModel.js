import mongoose from "mongoose";

const bookingFieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    labelEn: { type: String, required: true },
    labelHi: { type: String, required: true },
    type: {
      type: String,
      enum: ["text", "number", "date", "time", "select", "boolean", "textarea"],
      default: "text",
    },
    options: { type: [String], default: [] },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: "" },
  },
  { _id: false }
);

const serviceCategorySchema = new mongoose.Schema(
  {
    nameEn: { type: String, required: true, trim: true },
    nameHi: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    descriptionEn: { type: String, default: "" },
    descriptionHi: { type: String, default: "" },
    icon: { type: String, default: "Sparkles" },
    coverImage: { type: String, default: "" },
    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCategory",
      default: null,
    },
    kind: {
      type: String,
      enum: ["vendor", "worker", "both"],
      default: "vendor",
    },
    aliases: { type: [String], default: [] },
    requiredVendorType: { type: String, default: "Other" },
    bookingFieldsSchema: { type: [bookingFieldSchema], default: [] },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      keywords: { type: [String], default: [] },
    },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

serviceCategorySchema.index({ parentCategory: 1, sortOrder: 1 });
serviceCategorySchema.index({ nameEn: "text", nameHi: "text", slug: "text" });

const ServiceCategory = mongoose.model("ServiceCategory", serviceCategorySchema);
export default ServiceCategory;
