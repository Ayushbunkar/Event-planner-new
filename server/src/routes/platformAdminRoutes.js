import express from "express";
import { Protect, requireRoles } from "../middlewares/authMiddleware.js";
import {
  getAdminOverview,
  listAdminVendors,
  verifyVendor,
  upsertCategory,
  deleteCategory,
  upsertAdminPackage,
  listAdminBookings,
  assignEventManager,
  listAdminUsers,
  updateUserRole,
  listCoupons,
  createCoupon,
  moderateReview,
  listAdminReviews,
  getManagerDashboard,
  getOperationsDashboard,
  verifyBookingOps,
  getMyNotifications,
  markNotificationsRead,
  getSupportTickets,
  createSupportTicket,
  replySupportTicket,
  listAdminWorkers,
  verifyWorker,
  registerPushToken,
  unregisterPushToken,
  getControlRoomData,
} from "../controllers/platformAdminController.js";

const router = express.Router();

router.use(Protect);

// Notifications & Support (all authenticated roles)
router.get("/notifications", getMyNotifications);
router.put("/notifications/read-all", markNotificationsRead);
router.post("/notifications/push-token", registerPushToken);
router.delete("/notifications/push-token", unregisterPushToken);
router.get("/tickets", getSupportTickets);
router.post("/tickets", createSupportTicket);
router.put("/tickets/:id/reply", replySupportTicket);

// Event Manager
router.get("/manager/dashboard", requireRoles("EventManager", "Admin"), getManagerDashboard);

// Operations
router.get("/ops/dashboard", requireRoles("Operations", "FieldCoordinator", "Support", "Admin"), getOperationsDashboard);
router.get("/ops/control-room/:eventId", requireRoles("Operations", "FieldCoordinator", "EventManager", "Admin"), getControlRoomData);
router.put("/ops/bookings/:id/verify", requireRoles("Operations", "FieldCoordinator", "Admin"), verifyBookingOps);

// Super Admin
router.get("/admin/overview", requireRoles("Admin"), getAdminOverview);
router.get("/admin/vendors", requireRoles("Admin"), listAdminVendors);
router.put("/admin/vendors/:id/verify", requireRoles("Admin"), verifyVendor);
router.get("/admin/workers", requireRoles("Admin"), listAdminWorkers);
router.put("/admin/workers/:id/verify", requireRoles("Admin"), verifyWorker);
router.post("/admin/categories", requireRoles("Admin"), upsertCategory);
router.put("/admin/categories/:id", requireRoles("Admin"), upsertCategory);
router.delete("/admin/categories/:id", requireRoles("Admin"), deleteCategory);
router.post("/admin/packages", requireRoles("Admin"), upsertAdminPackage);
router.put("/admin/packages/:id", requireRoles("Admin"), upsertAdminPackage);
router.get("/admin/bookings", requireRoles("Admin", "Operations"), listAdminBookings);
router.put("/admin/assign-manager", requireRoles("Admin", "Operations"), assignEventManager);
router.get("/admin/users", requireRoles("Admin"), listAdminUsers);
router.put("/admin/users/:id/role", requireRoles("Admin"), updateUserRole);
router.get("/admin/coupons", requireRoles("Admin"), listCoupons);
router.post("/admin/coupons", requireRoles("Admin"), createCoupon);
router.get("/admin/reviews", requireRoles("Admin"), listAdminReviews);
router.put("/admin/reviews/:id/moderate", requireRoles("Admin"), moderateReview);

export default router;
