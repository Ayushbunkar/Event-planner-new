import express from "express";
import { Protect } from "../middlewares/authMiddleware.js";
import {
  getThreadMessages,
  postThreadMessage,
  streamThreadMessages,
} from "../controllers/chatController.js";

const router = express.Router();

router.get("/:threadType/:threadId/stream", streamThreadMessages);
router.use(Protect);
router.get("/:threadType/:threadId", getThreadMessages);
router.post("/:threadType/:threadId", postThreadMessage);

export default router;
