import mongoose from "mongoose";

const vendorTeamMemberSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: "" },
    role: {
      type: String,
      enum: ["Owner", "Manager", "Staff", "Accountant"],
      default: "Staff",
    },
    permissions: { type: [String], default: ["view_bookings"] },
    isActive: { type: Boolean, default: true },
  },
  { _id: true, timestamps: true }
);

const vendorSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ownerName: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    vendorType: {
      type: String,
      enum: [
        "Individual Service Provider",
        "Decoration Company",
        "Tent House",
        "Pandit",
        "Catering Business",
        "Photography Studio",
        "Marriage Garden",
        "DJ and Entertainment Company",
        "Event Management Company",
        "Other",
      ],
      default: "Individual Service Provider",
    },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: "ServiceCategory" }],
    mobile: { type: String, required: true },
    email: { type: String, required: true },
    businessAddress: { type: String, default: "" },
    showPublicAddress: { type: Boolean, default: false },
    city: { type: String, required: true, index: true },
    locality: { type: String, default: "", index: true },
    pincode: { type: String, default: "", index: true },
    serviceAreas: { type: [String], default: [] },
    servicePincodes: { type: [String], default: [] },
    serviceRadiusKm: { type: Number, default: 25 },
    travelPricing: {
      localFeePaise: { type: Number, default: 0 },
      outstationAvailable: { type: Boolean, default: false },
      outstationFeePaise: { type: Number, default: 0 },
      perKmPaise: { type: Number, default: 0 },
    },
    branches: {
      type: [
        {
          branchName: { type: String, required: true },
          city: { type: String, required: true },
          locality: { type: String, default: "" },
          managerEmail: { type: String, default: "" },
          phone: { type: String, default: "" },
        },
      ],
      default: [],
    },
    experienceYears: { type: Number, default: 1 },
    description: { type: String, default: "" },
    portfolioImages: { type: [String], default: [] },
    coverImage: { type: String, default: "" },
    documents: {
      idProofUrl: { type: String, default: "" },
      businessProofUrl: { type: String, default: "" },
      panNumber: { type: String, default: "" },
      gstin: { type: String, default: "" }, // Optional for small vendors
    },
    bankDetails: {
      accountHolder: { type: String, default: "" },
      accountNumberMasked: { type: String, default: "" },
      ifscCode: { type: String, default: "" },
      upiId: { type: String, default: "" },
    },
    verificationStatus: {
      type: String,
      enum: [
        "Draft",
        "Submitted",
        "UnderReview",
        "AdditionalInfoRequired",
        "Approved",
        "Rejected",
        "Suspended",
      ],
      default: "Submitted",
      index: true,
    },
    rejectionReason: { type: String, default: "" },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    termsAccepted: { type: Boolean, default: true },
    commissionRateBps: { type: Number, default: 1000 }, // 1000 bps = 10%
    startingPricePaise: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    teamMembers: { type: [vendorTeamMemberSchema], default: [] },
    equipmentList: { type: [String], default: [] },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

vendorSchema.index({
  businessName: "text",
  city: "text",
  locality: "text",
  description: "text",
});

const Vendor = mongoose.model("Vendor", vendorSchema);
export default Vendor;
