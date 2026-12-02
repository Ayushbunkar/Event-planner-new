import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

const extractToken = (req) => {
  if (req.cookies?.IDCard) return req.cookies.IDCard;
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return "";
};

export const Protect = async (req, res, next) => {
  try {
    const token = extractToken(req);

    if (!token) {
      const error = new Error("Unauthorized !! Login Again");
      error.statusCode = 401;
      return next(error);
    }

    const decode = jwt.verify(token, process.env.JWT_SECRET);
    const verifiedUser = await User.findById(decode.ID).select("-password");

    if (!verifiedUser || verifiedUser.isActive === false) {
      const error = new Error("Unauthorized !! Login Again");
      error.statusCode = 401;
      return next(error);
    }

    req.user = verifiedUser;
    next();
  } catch (error) {
    error.statusCode = 401;
    next(error);
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      const decode = jwt.verify(token, process.env.JWT_SECRET);
      const verifiedUser = await User.findById(decode.ID).select("-password");
      if (verifiedUser && verifiedUser.isActive !== false) {
        req.user = verifiedUser;
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
};

export const isAdmin = async (req, res, next) => {
  try {
    if (!["Admin", "SuperAdmin"].includes(req.user?.role)) {
      const error = new Error("Unauthorized !! Admin Permission Required");
      error.statusCode = 403;
      return next(error);
    }
    next();
  } catch (error) {
    next(error);
  }
};

export const requireRoles = (...allowedRoles) => {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role) {
      const error = new Error("Unauthorized !! Login Again");
      error.statusCode = 401;
      return next(error);
    }
    const normalized = role === "User" ? "Customer" : role;
    const expanded = new Set(allowedRoles);
    if (expanded.has("Admin")) expanded.add("SuperAdmin");
    if (expanded.has("Customer")) expanded.add("User");

    if (!expanded.has(role) && !expanded.has(normalized)) {
      const error = new Error(
        `Forbidden: Requires one of [${allowedRoles.join(", ")}]`
      );
      error.statusCode = 403;
      return next(error);
    }
    next();
  };
};
