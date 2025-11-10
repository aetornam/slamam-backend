import { Request, Response } from "express";
import { sendResponse } from "../utils/responseHelper";
import { DecodedToken } from "../types/type";
import {
  createBooking,
  getUserBookings,
  getAllBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
} from "../services/bookingService";

// ========================================
// CREATE BOOKING
// ========================================
export const createBookingController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // User can be authenticated or guest
    const user = req.user as DecodedToken | undefined;
    const userId = user?.id || null;

    const booking = await createBooking(userId, req.body);
    return sendResponse(res, 201, true, "Booking created successfully", booking);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to create booking"
    );
  }
};

// ========================================
// GET USER BOOKINGS
// ========================================
export const getUserBookingsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const { status, page, limit } = req.query;

    const params = {
      status: status as "pending" | "confirmed" | "completed" | "cancelled" | undefined,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    };

    const result = await getUserBookings(user.id, params);
    return sendResponse(res, 200, true, "Bookings retrieved successfully", result);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to retrieve bookings"
    );
  }
};

// ========================================
// GET ALL BOOKINGS (Admin)
// ========================================
export const getAllBookingsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { status, serviceId, startDate, endDate, page, limit } = req.query;

    const params = {
      status: status as "pending" | "confirmed" | "completed" | "cancelled" | undefined,
      serviceId: serviceId as string,
      startDate: startDate as string,
      endDate: endDate as string,
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    };

    const result = await getAllBookings(params);
    return sendResponse(res, 200, true, "Bookings retrieved successfully", result);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to retrieve bookings"
    );
  }
};

// ========================================
// GET BOOKING BY ID
// ========================================
export const getBookingByIdController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const booking = await getBookingById(id);
    
    // Check if user is authorized to view this booking
    const user = req.user as DecodedToken;
    if (user.role !== "admin" && booking.user_id !== user.id) {
      return sendResponse(res, 403, false, "Unauthorized to view this booking");
    }

    return sendResponse(res, 200, true, "Booking retrieved successfully", booking);
  } catch (error: any) {
    return sendResponse(
      res,
      404,
      false,
      error.message || "Booking not found"
    );
  }
};

// ========================================
// UPDATE BOOKING STATUS (Admin)
// ========================================
export const updateBookingStatusController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    if (!status) {
      return sendResponse(res, 400, false, "Status is required");
    }

    const booking = await updateBookingStatus(id, status, adminNotes);
    return sendResponse(res, 200, true, "Booking status updated successfully", booking);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to update booking status"
    );
  }
};

// ========================================
// CANCEL BOOKING (User)
// ========================================
export const cancelBookingController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const { id } = req.params;

    const booking = await cancelBooking(id, user.id);
    return sendResponse(res, 200, true, "Booking cancelled successfully", booking);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to cancel booking"
    );
  }
};

