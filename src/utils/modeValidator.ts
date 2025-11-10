import { Response } from "express";
import { sendResponse } from "./responseHelper";

/**
 * Validates the request mode.
 * @param res - Express Response object
 * @param mode - The mode from request body
 * @param validModes - Array of allowed modes
 * @returns {boolean} - Returns true if the mode is valid, otherwise sends a response and returns false.
 */
export const validateMode = (
  res: Response,
  mode: string,
  validModes: string[]
): boolean => {
  if (!validModes.includes(mode)) {
    sendResponse(
      res,
      400,
      false,
      `Invalid mode. Allowed modes: ${validModes.join(", ")}.`
    );
    return false;
  }
  return true;
};
