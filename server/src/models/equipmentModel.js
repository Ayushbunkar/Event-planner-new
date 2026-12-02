import mongoose from "mongoose";

const equipmentSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
      index: true,
    },
    itemName: { type: String, required: true, trim: true },
    category: { type: String, default: "Furniture & Tent" },
    totalQuantity: { type: Number, required: true, min: 1 },
    bookedQuantity: { type: Number, default: 0, min: 0 },
    damagedQuantity: { type: Number, default: 0, min: 0 },
    dailyRatePaise: { type: Number, required: true, min: 0 },
    depositPaise: { type: Number, default: 0, min: 0 },
    maintenanceStatus: {
      type: String,
      enum: ["Good", "NeedsRepair", "OutOfService"],
      default: "Good",
    },
  },
  { timestamps: true }
);

const Equipment = mongoose.model("Equipment", equipmentSchema);
export default Equipment;
