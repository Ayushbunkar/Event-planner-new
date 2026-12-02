import express from "express";
import { Protect, requireRoles } from "../middlewares/authMiddleware.js";
import {
  getMyCart,
  addToCart,
  removeFromCart,
  checkoutCart,
  createRFQ,
  listRFQs,
  submitRFQBid,
  awardRFQBid,
  bookConsultation,
  getConsultations,
  listSupplierProducts,
  createPurchaseOrder,
  getMyPurchaseOrders,
  getMySubscription,
  updateSubscription,
  getFeatureFlags,
  toggleFeatureFlag,
} from "../controllers/commerceController.js";
import { runAutomatedReminders } from "../utils/reminderScheduler.js";

const router = express.Router();

router.get("/feature-flags", getFeatureFlags);

router.use(Protect);

// Multi-vendor cart
router.get("/cart", getMyCart);
router.post("/cart/items", addToCart);
router.delete("/cart/items/:itemId", removeFromCart);
router.post("/cart/checkout", checkoutCart);

// RFQ Marketplace
router.post("/rfq", createRFQ);
router.get("/rfq", listRFQs);
router.post("/rfq/:id/bids", requireRoles("Vendor", "VendorManager", "Admin"), submitRFQBid);
router.post("/rfq/:id/award/:bidId", awardRFQBid);

// Consultations & Site Visits
router.post("/consultations", bookConsultation);
router.get("/consultations", getConsultations);

// Automated T-7 / T-1 Reminders trigger
router.post("/reminders/run", requireRoles("Admin", "SuperAdmin", "Operations", "EventManager"), async (req, res, next) => {
  try {
    const summary = await runAutomatedReminders();
    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
});

// Vendor B2B Procurement & Subscriptions
router.get("/b2b/products", requireRoles("Vendor", "VendorManager", "Admin"), listSupplierProducts);
router.post("/b2b/orders", requireRoles("Vendor", "VendorManager", "Admin"), createPurchaseOrder);
router.get("/b2b/orders/my", requireRoles("Vendor", "VendorManager", "Admin"), getMyPurchaseOrders);

router.get("/subscription/me", requireRoles("Vendor", "Admin"), getMySubscription);
router.post("/subscription/upgrade", requireRoles("Vendor", "Admin"), updateSubscription);

// Admin feature flags
router.put("/feature-flags/:key", requireRoles("Admin"), toggleFeatureFlag);

export default router;
