import express from "express";
import multer from "multer";
import { Protect, requireRoles } from "../middlewares/authMiddleware.js";
import {
  registerVendor,
  getVendorDashboard,
  updateVendorProfile,
  createVendorService,
  updateVendorService,
  deleteVendorService,
  createVendorPackage,
  getVendorAvailability,
  blockVendorDate,
  unblockVendorDate,
  addVendorTeamMember,
  uploadVendorImage,
  getVendorEquipment,
  upsertVendorEquipment,
  deleteVendorEquipment,
} from "../controllers/vendorController.js";

const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 } });
const router = express.Router();

// Public availability lookup for a vendor
router.get("/availability/:vendorId", getVendorAvailability);

router.use(Protect);

router.post("/register", registerVendor);
router.get("/me", requireRoles("Vendor", "VendorManager", "VendorStaff", "Admin"), getVendorDashboard);
router.put("/me", requireRoles("Vendor", "VendorManager", "Admin"), updateVendorProfile);

router.post("/upload-image", requireRoles("Vendor", "VendorManager", "Admin"), upload.single("image"), uploadVendorImage);
router.post("/services", requireRoles("Vendor", "VendorManager", "Admin"), createVendorService);
router.put("/services/:id", requireRoles("Vendor", "VendorManager", "Admin"), updateVendorService);
router.delete("/services/:id", requireRoles("Vendor", "VendorManager", "Admin"), deleteVendorService);

router.post("/packages", requireRoles("Vendor", "VendorManager", "Admin"), createVendorPackage);

router.get("/availability", requireRoles("Vendor", "VendorManager", "VendorStaff", "Admin"), getVendorAvailability);
router.post("/availability/block", requireRoles("Vendor", "VendorManager", "Admin"), blockVendorDate);
router.delete("/availability/block/:dateKey", requireRoles("Vendor", "VendorManager", "Admin"), unblockVendorDate);

router.post("/team", requireRoles("Vendor", "Admin"), addVendorTeamMember);
router.get("/equipment", requireRoles("Vendor", "VendorManager", "VendorStaff", "Admin"), getVendorEquipment);
router.post("/equipment", requireRoles("Vendor", "VendorManager", "Admin"), upsertVendorEquipment);
router.delete("/equipment/:id", requireRoles("Vendor", "VendorManager", "Admin"), deleteVendorEquipment);

export default router;
