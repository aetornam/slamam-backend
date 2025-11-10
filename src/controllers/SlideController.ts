import { Request, Response } from 'express';
import { sendResponse } from '../utils/responseHelper';
import {
  createSlide,
  getSlides,
  getSlideById,
  updateSlide,
  deleteSlide,
} from '../services/slideService';

export const createSlideController = async (req: Request, res: Response) => {
  try {
    const payload = req.body;
    if (!payload.title || !payload.imageUrl) {
      return sendResponse(res, 400, false, 'title and imageUrl are required');
    }
    const slide = await createSlide(payload);
    return sendResponse(res, 201, true, 'Slide created', slide);
  } catch (err: any) {
    return sendResponse(res, 500, false, err.message || 'Failed to create slide');
  }
};

export const getSlidesController = async (req: Request, res: Response) => {
  try {
    const slides = await getSlides(true);
    return sendResponse(res, 200, true, 'Slides retrieved', slides);
  } catch (err: any) {
    return sendResponse(res, 500, false, err.message || 'Failed to get slides');
  }
};

export const updateSlideController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const slide = await updateSlide(id, req.body);
    return sendResponse(res, 200, true, 'Slide updated', slide);
  } catch (err: any) {
    return sendResponse(res, 400, false, err.message || 'Failed to update slide');
  }
};

export const deleteSlideController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await deleteSlide(id);
    return sendResponse(res, 200, true, result.message, null);
  } catch (err: any) {
    return sendResponse(res, 400, false, err.message || 'Failed to delete slide');
  }
};
