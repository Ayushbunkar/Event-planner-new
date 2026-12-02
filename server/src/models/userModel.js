import mongoose from "mongoose";

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    role: {
      type: String,
      enum: [
        "Customer",
        "User",
        "IndividualWorker",
        "Vendor",
        "VendorManager",
        "VendorStaff",
        "EventManager",
        "Operations",
        "FieldCoordinator",
        "Finance",
        "Support",
        "Admin",
        "SuperAdmin",
        "N/A",
      ],
      default: "Customer",
      required: true,
    },
    permissions: {
      type: [String],
      default: [],
    },
    preferredLanguage: {
      type: String,
      enum: ["en", "hi"],
      default: "en",
    },
    savedVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vendor",
      },
    ],
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      default: null,
    },
    expoPushTokens: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    password: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    photo: {
      type: String,
      required: true,
      default: "",
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "N/A"],
      default: "N/A",
      required: true,
    },
    representing: {
      type: String,
      default: "N/A",
      enum: ["Bride", "Groom", "both", "N/A"],
      required: true,
    },
    occupation: {
      type: String,
      default: " N/A",
      required: true,
    },
    address: {
      type: String,
      default: "N/A",
      required: true,
    },
    city: {
      type: String,
      default: "N/A",
      required: true,
    },
    district: {
      type: String,
      default: "N/A",
      required: true,
    },
    state: {
      type: String,
      default: "N/A",
      required: true,
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;