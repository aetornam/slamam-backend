import { Request, Response } from "express";
import { sendResponse } from "../utils/responseHelper";
import {
  createService,
  getAllServices,
  getServiceById,
  getServiceBySlug,
  updateService,
  deleteService,
  checkServiceAvailability,
} from "../services/serviceService";
// Image uploading removed from backend. Frontend should provide image URLs.

// ========================================
// CREATE SERVICE
// ========================================
export const createServiceController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const service = await createService(req.body);
    return sendResponse(res, 201, true, "Service created successfully", service);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to create service"
    );
  }
};

// ========================================
// GET ALL SERVICES
// ========================================
export const getAllServicesController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { page, limit, categoryId, isActive, search } = req.query;

    const params = {
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      categoryId: categoryId as string,
      isActive: isActive === "true" ? true : isActive === "false" ? false : undefined,
      search: search as string,
    };

    const result = await getAllServices(params);
    return sendResponse(res, 200, true, "Services retrieved successfully", result);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to retrieve services"
    );
  }
};

// ========================================
// GET SERVICE BY ID
// ========================================
export const getServiceByIdController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const service = await getServiceById(id);
    return sendResponse(res, 200, true, "Service retrieved successfully", service);
  } catch (error: any) {
    return sendResponse(
      res,
      404,
      false,
      error.message || "Service not found"
    );
  }
};

// ========================================
// GET SERVICE BY SLUG
// ========================================
export const getServiceBySlugController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { slug } = req.params;
    const service = await getServiceBySlug(slug);
    return sendResponse(res, 200, true, "Service retrieved successfully", service);
  } catch (error: any) {
    return sendResponse(
      res,
      404,
      false,
      error.message || "Service not found"
    );
  }
};

// ========================================
// UPDATE SERVICE
// ========================================
export const updateServiceController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const service = await updateService(id, req.body);
    return sendResponse(res, 200, true, "Service updated successfully", service);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to update service"
    );
  }
};

// ========================================
// DELETE SERVICE
// ========================================
export const deleteServiceController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const result = await deleteService(id);
    return sendResponse(res, 200, true, result.message, null);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to delete service"
    );
  }
};

// ========================================
// CHECK SERVICE AVAILABILITY
// ========================================
export const checkServiceAvailabilityController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date) {
      return sendResponse(res, 400, false, "Date is required");
    }

    const availability = await checkServiceAvailability(id, date as string);
    return sendResponse(
      res,
      200,
      true,
      "Availability checked successfully",
      availability
    );
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to check availability"
    );
  }
};

// ========================================
// UPLOAD SERVICE IMAGE
// ========================================
export const uploadServiceImageController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    // Expect JSON body { imageUrl: string }
    const { imageUrl } = req.body as { imageUrl?: string };
    if (!imageUrl) {
      return sendResponse(res, 400, false, 'imageUrl is required');
    }

    // Update service with provided image URL
    const service = await updateService(id, { imageUrl });

    return sendResponse(
      res,
      200,
      true,
      "Service image uploaded successfully",
      service
    );
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to upload image"
    );
  }
};

