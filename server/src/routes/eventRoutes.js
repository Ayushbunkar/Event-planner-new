import express from "express";
import { Protect } from "../middlewares/authMiddleware.js";
import {
  createEvent,
  getMyEvents,
  getEventDetail,
  updateEvent,
  inviteFamilyMember,
  toggleSavedVendor,
  getSavedVendors,
  addEventFunction,
  addPersonalExpense,
  addEventGuest,
  checkInGuestQR,
  getPublicEventInvite,
  submitPublicRSVP,
  getEventWeather,
  approvePersonalExpense,
  analyzeEventChange,
  addGiftRegistryItem,
  reserveGiftPublic,
} from "../controllers/eventController.js";

const router = express.Router();

// Public digital invitation & RSVP (never exposes private guest list)
router.get("/public-invite/:id", getPublicEventInvite);
router.post("/public-invite/:id/rsvp", submitPublicRSVP);
router.post("/public-invite/:id/reserve-gift", reserveGiftPublic);

router.use(Protect);

router.post("/", createEvent);
router.get("/", getMyEvents);
router.get("/saved-vendors/list", getSavedVendors);
router.post("/saved-vendors/:vendorId", toggleSavedVendor);
router.get("/:id", getEventDetail);
router.put("/:id", updateEvent);
router.post("/:id/invite", inviteFamilyMember);
router.post("/:id/functions", addEventFunction);
router.post("/:id/expenses", addPersonalExpense);
router.put("/:id/expenses/:expenseId/approve", approvePersonalExpense);
router.post("/:id/analyze-change", analyzeEventChange);
router.post("/:id/gift-registry", addGiftRegistryItem);
router.post("/:id/guests", addEventGuest);
router.post("/:id/checkin", checkInGuestQR);
router.get("/:id/weather", getEventWeather);

export default router;
