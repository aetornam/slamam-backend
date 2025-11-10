import { Request, Response } from "express";
import { sendResponse } from "../utils/responseHelper";
import {
  registerUser,
  loginUser,
  getUserById,
  deleteUserById,
  getAllUsers,
  updateUserById,
  logoutUser,
} from "../services/authService";
import { validateMode } from "../utils/modeValidator";
import { DecodedToken } from "../types/type";

// ✅ Login Controller (No token required)
export const loginUserController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    return sendResponse(res, 400, false, "Email and password are required.");
  }

  try {
    const loggedInUser = await loginUser(email, password);
    return sendResponse(res, 200, true, "Login successful.", loggedInUser);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Internal Server Error"
    );
  }
};

// ✅ Logout Controller
export const logoutController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { email } = req.body;
  try {
    await logoutUser(email);
    return sendResponse(res, 200, true, "Logout successful", null);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Internal Server Error"
    );
  }
};

// ✅ Handle Authenticated User Requests (Create, Retrieve, Update, Delete)
export const handleUserRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { mode, userId, page, limit, ...data } = req.body;
  const validModes = ["createnew", "update", "delete", "retrieve"];

  if (!validateMode(res, mode, validModes)) return;

  const requester = req.user as DecodedToken;

  try {
    switch (mode) {
      case "createnew": {
        const { fullName, email, password, phone, role } = data;

        if (!fullName || !email || !password || !phone) {
          return sendResponse(
            res,
            400,
            false,
            "Missing required fields: 'fullName', 'email', 'password', 'phone'."
          );
        }

        const newUser = await registerUser({
          fullName,
          email,
          password,
          phone,
          role, // optional role if provided
        });

        return sendResponse(
          res,
          201,
          true,
          "User created successfully.",
          newUser
        );
      }

      case "retrieve": {
        if (userId) {
          const user = await getUserById(requester, userId);
          return sendResponse(
            res,
            200,
            true,
            "User retrieved successfully.",
            user
          );
        } else {
          const pageNum = Number(page) || 1;
          const limitNum = Number(limit) || 10;

          if (pageNum < 1 || limitNum < 1) {
            return sendResponse(res, 400, false, "Invalid pagination values.");
          }

          const users = await getAllUsers(requester, pageNum, limitNum);
          return sendResponse(
            res,
            200,
            true,
            "Users retrieved successfully.",
            users
          );
        }
      }

      case "update": {
        if (!userId) {
          return sendResponse(
            res,
            400,
            false,
            "User ID is required for updating."
          );
        }

  const updatedUser = await updateUserById(String(userId), data);
        return sendResponse(
          res,
          200,
          true,
          "User updated successfully.",
          updatedUser
        );
      }

      case "delete": {
        if (!userId) {
          return sendResponse(
            res,
            400,
            false,
            "User ID is required for deletion."
          );
        }

        const result = await deleteUserById(userId);
        return sendResponse(
          res,
          200,
          true,
          "User deleted successfully.",
          result
        );
      }

      default:
        return sendResponse(res, 400, false, "Unexpected error occurred.");
    }
  } catch (error: any) {
    console.log(error)
    return sendResponse(
      res,
      500,
      false,
      error.message || "Internal Server Error"
    );
  }
};

