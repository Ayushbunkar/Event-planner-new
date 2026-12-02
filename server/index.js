import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";
import AdminRouter from "./src/routes/adminRoutes.js"

import connectDB from "./src/config/db.js";
import authRoutes from "./src/routes/authRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import contactusRoutes from "./src/routes/contactRoutes.js";
import marketplaceRoutes from "./src/routes/marketplaceRoutes.js";
import eventRoutes from "./src/routes/eventRoutes.js";
import vendorRoutes from "./src/routes/vendorRoutes.js";
import bookingRoutes from "./src/routes/bookingRoutes.js";
import paymentRoutes from "./src/routes/paymentRoutes.js";
import aiPlannerRoutes from "./src/routes/aiPlannerRoutes.js";
import platformAdminRoutes from "./src/routes/platformAdminRoutes.js";
import workerRoutes from "./src/routes/workerRoutes.js";
import commerceRoutes from "./src/routes/commerceRoutes.js";
import chatRoutes from "./src/routes/chatRoutes.js";
import { startReminderScheduler } from "./src/utils/reminderScheduler.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// d
const app = express();
app.disable("x-powered-by");

// Lightweight gzip compression for JSON responses > 1 KB
app.use((req, res, next) => {
  const accept = req.headers["accept-encoding"] || "";
  if (!accept.includes("gzip") || req.path.endsWith("/stream")) return next();
  const origJson = res.json.bind(res);
  res.json = (body) => {
    const raw = JSON.stringify(body);
    if (raw.length < 1024) return origJson(body);
    zlib.gzip(raw, (err, compressed) => {
      if (err) return origJson(body);
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Vary", "Accept-Encoding");
      res.send(compressed);
    });
  };
  next();
});

// Lightweight Cache-Control for static public catalog reads
app.use((req, res, next) => {
  if (
    req.method === "GET" &&
    (req.path === "/api/marketplace/categories" || req.path === "/api/marketplace/packages")
  ) {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  }
  next();
});

// Ensure MongoDB is connected on every serverless cold start
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigin = process.env.CLIENT_ORIGIN;
    if (
      !origin ||
      /^http:\/\/localhost:\d+$/.test(origin) ||
      /^https:\/\/.*\.vercel\.app$/.test(origin) ||
      (allowedOrigin && origin === allowedOrigin)
    ) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));

// Routes
app.use("/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/contactus", contactusRoutes);
app.use("/admin", AdminRouter);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/vendor", vendorRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ai-planner", aiPlannerRoutes);
app.use("/api/platform", platformAdminRoutes);
app.use("/api/workers", workerRoutes);
app.use("/api/commerce", commerceRoutes);
app.use("/api/chat", chatRoutes);

// Default route
app.get("/", (req, res) => {
  res.status(200).json({ message: "Server running ✅" });
});

// Global error handlerbv hjhbcg vhbjdfgsdd
app.use((err, req, res, next) => {
  console.error("❌ Error Handler:", err.message);
  res.status(err.statusCode || 500).json({
    message: err.message || "Internal Server Error",
  });
});

// Server start (skipped on Vercel serverless runtime)
const PORT = process.env.PORT || 4500;
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
    if (process.env.NODE_ENV !== "test") {
      startReminderScheduler();
    }
  });
}

export default app;
