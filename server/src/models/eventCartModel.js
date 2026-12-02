import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    itemType: { type: String, enum: ["vendor_service", "package", "worker"], required: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", default: null },
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: "VendorService", default: null },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: "Package", default: null },
    workerId: { type: mongoose.Schema.Types.ObjectId, ref: "WorkerProfile", default: null },
    title: { type: String, required: true },
    eventDate: { type: Date, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    durationUnits: { type: Number, default: 4 },
    estimatedPricePaise: { type: Number, required: true, min: 0 },
    eventLocation: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { _id: true }
);

const eventCartSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", default: null },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

const EventCart = mongoose.model("EventCart", eventCartSchema);
export default EventCart;
