import mongoose from "mongoose";

const supplierProductSchema = new mongoose.Schema(
  {
    supplierName: { type: String, required: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    city: { type: String, default: "Indore" },
    unitLabel: { type: String, default: "unit" },
    minOrderQty: { type: Number, default: 10 },
    wholesalePricePaise: { type: Number, required: true },
    retailPricePaise: { type: Number, default: 0 },
    stockQty: { type: Number, default: 500 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: { type: String, required: true, unique: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "SupplierProduct", required: true },
    productTitle: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    totalPaise: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Ordered", "Dispatched", "Delivered", "Cancelled"],
      default: "Ordered",
    },
  },
  { timestamps: true }
);

const deliveryOrderSchema = new mongoose.Schema(
  {
    trackingCode: { type: String, required: true, unique: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    itemSummary: { type: String, required: true },
    driverName: { type: String, default: "" },
    destinationAddress: { type: String, required: true },
    status: {
      type: String,
      enum: ["Confirmed", "Preparing", "PickedUp", "InTransit", "Arrived", "Delivered", "Exception"],
      default: "Confirmed",
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

const featureFlagSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const vendorSubscriptionSchema = new mongoose.Schema(
  {
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, unique: true },
    planName: { type: String, enum: ["Free", "Professional", "Business"], default: "Free" },
    monthlyPricePaise: { type: Number, default: 0 },
    status: { type: String, enum: ["Active", "Cancelled", "GracePeriod"], default: "Active" },
    renewsAt: { type: Date, default: () => new Date(Date.now() + 30 * 86400000) },
  },
  { timestamps: true }
);

export const SupplierProduct = mongoose.model("SupplierProduct", supplierProductSchema);
export const PurchaseOrder = mongoose.model("PurchaseOrder", purchaseOrderSchema);
export const DeliveryOrder = mongoose.model("DeliveryOrder", deliveryOrderSchema);
export const FeatureFlag = mongoose.model("FeatureFlag", featureFlagSchema);
export const VendorSubscription = mongoose.model("VendorSubscription", vendorSubscriptionSchema);
