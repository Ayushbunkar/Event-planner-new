import express from "express";
import {
  generateAIEventPlan,
  optimizeBudget,
  aiAssistantQuery,
} from "../controllers/aiPlannerController.js";

const router = express.Router();

router.post("/plan", generateAIEventPlan);
router.post("/optimize-budget", optimizeBudget);
router.post("/assistant", aiAssistantQuery);

export default router;
