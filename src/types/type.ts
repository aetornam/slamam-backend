import { z } from "zod";



export type UserRole = "admin" | "user";

export interface JwtPayload {
  id: string;
  role: UserRole;
}

export interface DecodedToken {
  id: string;
  role: UserRole;
}

// ✅ Extend Express Request globally
declare module "express-serve-static-core" {
  interface Request {
    user?: JwtPayload;
  }
}

// ✅ Define User Type
export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  emailVerified: "yes" | "no";
  phoneVerified: "yes" | "no";
  role: UserRole;
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
  
}



 