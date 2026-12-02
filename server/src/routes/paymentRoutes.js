import express from "express";
import { Protect, requireRoles } from "../middlewares/authMiddleware.js";
import {
  initiatePayment,
  verifyPayment,
  razorpayWebhook,
  getMyPayments,
  requestRefund,
  processRefund,
  getFinanceDashboard,
  createSettlement,
} from "../controllers/paymentController.js";

const router = express.Router();

// Webhook is authenticated via Razorpay HMAC signature header
router.post("/webhook/razorpay", razorpayWebhook);

router.use(Protect);

router.post("/initiate", initiatePayment);
router.post("/verify", verifyPayment);
router.get("/my", getMyPayments);
router.post("/refunds", requestRefund);
router.put("/refunds/:id/process", requireRoles("Finance", "Admin"), processRefund);
router.get("/finance-dashboard", requireRoles("Finance", "Operations", "Admin"), getFinanceDashboard);
router.post("/settlements", requireRoles("Finance", "Admin"), createSettlement);

export default router;
