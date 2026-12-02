import express from "express";
import { Protect, requireRoles } from "../middlewares/authMiddleware.js";
import {
  createBooking,
  getMyBookings,
  getVendorBookings,
  getBookingDetail,
  updateBookingStatus,
  sendQuotation,
  respondToQuotation,
  submitBookingReview,
  addBookingMessage,
  updateBookingCRM,
  updateBookingCateringMenu,
  replaceBookingVendor,
} from "../controllers/bookingController.js";

const router = express.Router();

router.use(Protect);

router.post("/", createBooking);
router.get("/my", getMyBookings);
router.get(
  "/vendor",
  requireRoles("Vendor", "VendorManager", "VendorStaff", "Admin"),
  getVendorBookings
);
router.get("/:id", getBookingDetail);
router.put("/:id/status", updateBookingStatus);
router.post("/:id/quotations", requireRoles("Vendor", "VendorManager", "Admin"), sendQuotation);
router.put("/:id/quotations/:quotationId/respond", respondToQuotation);
router.post("/:id/reviews", submitBookingReview);
router.post("/:id/messages", addBookingMessage);
router.put("/:id/crm", updateBookingCRM);
router.put("/:id/menu", updateBookingCateringMenu);
router.post("/:id/replace", requireRoles("Operations", "EventManager", "Admin"), replaceBookingVendor);

export default router;
