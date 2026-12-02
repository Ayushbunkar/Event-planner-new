import express from "express";
import {
  getCategories,
  searchVendors,
  getVendorDetail,
  searchServices,
  getPackages,
  customizePackagePrice,
  unifiedSearch,
  compareVendors,
} from "../controllers/marketplaceController.js";

const router = express.Router();

router.get("/search", unifiedSearch);
router.post("/compare", compareVendors);
router.get("/categories", getCategories);
router.get("/vendors", searchVendors);
router.get("/vendors/:idOrSlug", getVendorDetail);
router.get("/services", searchServices);
router.get("/packages", getPackages);
router.post("/packages/:id/customize", customizePackagePrice);

export default router;
