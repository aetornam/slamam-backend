import dotenv from "dotenv";
dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error("❌ JWT_SECRET is missing in the environment variables!");
}

export const JWT_SECRET = process.env.JWT_SECRET as string;
export const SALT_ROUNDS = 10;
