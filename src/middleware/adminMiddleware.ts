import { Request, Response, NextFunction } from "express";
import { DecodedToken } from "../types/type";

/**
 * Middleware to check if the authenticated user has admin role
 * Must be used after authMiddleware
 */
export const adminMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const user = req.user as DecodedToken;

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: No user found in request",
    });
    return;
  }

  if (user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Forbidden: Admin access required",
    });
    return;
  }

  next();
};

