import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../constant/constant";
import { DecodedToken } from "../types/type"; // Ensure correct import

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization; // ✅ Extract token from headers

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: No token provided",
    });
    return;
  }

  const token = authHeader.split(" ")[1]; // ✅ Extract actual token

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as DecodedToken;
    req.user = decoded; // ✅ Attach decoded user info to request
    next();
  } catch (error) {
    res.status(403).json({
      success: false,
      message: "Forbidden: Invalid or expired token",
    });
  }
};
