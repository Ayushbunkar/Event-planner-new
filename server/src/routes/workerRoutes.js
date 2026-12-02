import express from "express";
import { Protect, requireRoles } from "../middlewares/authMiddleware.js";
import {
  searchWorkers,
  getWorkerPublicDetail,
  registerWorker,
  getMyWorkerDashboard,
  updateWorkerAvailability,
  createWorkerBooking,
  createBatchWorkerBooking,
  getMyWorkerBookings,
  updateWorkerBookingAction,
} from "../controllers/workerController.js";

const router = express.Router();

// Public worker discovery
router.get("/", searchWorkers);

// Protected worker & booking routes (defined before /:id so static paths match first)
router.post("/register", Protect, registerWorker);
router.get("/me/dashboard", Protect, requireRoles("IndividualWorker", "Admin"), getMyWorkerDashboard);
router.put("/me/availability", Protect, requireRoles("IndividualWorker", "Admin"), updateWorkerAvailability);

router.post("/bookings", Protect, createWorkerBooking);
router.post("/bookings/batch", Protect, createBatchWorkerBooking);
router.get("/bookings/my", Protect, getMyWorkerBookings);
router.put("/bookings/:id/action", Protect, updateWorkerBookingAction);

// Public worker detail
router.get("/:id", getWorkerPublicDetail);

export default router;
