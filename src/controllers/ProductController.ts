import { Request, Response } from "express";
import { sendResponse } from "../utils/responseHelper";
import {
  createProduct,
  getAllProducts,
  getProductById,
  getProductBySlug,
  updateProduct,
  deleteProduct,
} from "../services/productService";
import {
  addProductMedia,
  getProductMedia,
  deleteProductMedia,
  setPrimaryImage,
  updateMediaDisplayOrder,
} from "../services/productMediaService";
// Image uploading removed from backend. Frontend should provide image URLs.

// ========================================
// CREATE PRODUCT
// ========================================
export const createProductController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // Normalize incoming fields (multipart form-data sends everything as strings)
    const b: any = req.body || {};
    const payload: any = {
      name: b.name,
      slug: b.slug,
      description: b.description || b.description || undefined,
      shortDescription: b.shortDescription || b.short_description || undefined,
      price: b.price !== undefined ? Number(b.price) : undefined,
      comparePrice: b.comparePrice !== undefined ? Number(b.comparePrice) : (b.compare_price !== undefined ? Number(b.compare_price) : undefined),
      costPrice: b.costPrice !== undefined ? Number(b.costPrice) : (b.cost_price !== undefined ? Number(b.cost_price) : undefined),
      stockQuantity: b.stockQuantity !== undefined ? Number(b.stockQuantity) : (b.stock_quantity !== undefined ? Number(b.stock_quantity) : undefined),
      sku: b.sku || undefined,
      categoryId: b.categoryId || b.category_id || undefined,
      subcategoryId: b.subcategoryId || b.subcategory_id || undefined,
      isFeatured: b.isFeatured !== undefined ? (b.isFeatured === 'true' || b.isFeatured === true) : (b.is_featured !== undefined ? (b.is_featured === 'true' || b.is_featured === true) : undefined),
      isActive: b.isActive !== undefined ? (b.isActive === 'true' || b.isActive === true) : (b.is_active !== undefined ? (b.is_active === 'true' || b.is_active === true) : undefined),
      tags: undefined,
      metaTitle: b.metaTitle || b.meta_title || undefined,
      metaDescription: b.metaDescription || b.meta_description || undefined,
    };

    // tags may be sent as JSON string or comma-separated
    if (b.tags) {
      if (typeof b.tags === 'string') {
        try {
          payload.tags = JSON.parse(b.tags);
        } catch (e) {
          // fallback to comma-separated
          payload.tags = b.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
        }
      } else if (Array.isArray(b.tags)) {
        payload.tags = b.tags;
      }
    }

    const product = await createProduct(payload);

    // If client provided media array (image URLs), attach them to the product
    // Expect req.body.media to be an array of objects: { mediaType: 'image'|'video', url, thumbnailUrl?, altText?, displayOrder?, isPrimary? }
    const mediaInput = (req.body && (req.body.media || req.body.mediaItems)) as
      | Array<{
          mediaType?: string;
          url: string;
          thumbnailUrl?: string;
          altText?: string;
          displayOrder?: number;
          isPrimary?: boolean;
        }>
      | undefined;

    const attachedMedia: any[] = [];
    if (mediaInput && Array.isArray(mediaInput) && mediaInput.length > 0) {
      for (let i = 0; i < mediaInput.length; i++) {
        const m = mediaInput[i];
        if (!m || !m.url) continue;
        const media = await addProductMedia(product.id, {
          mediaType: (m.mediaType as any) === 'video' ? 'video' : 'image',
          url: m.url,
          thumbnailUrl: m.thumbnailUrl,
          altText: m.altText || undefined,
          displayOrder: typeof m.displayOrder === 'number' ? m.displayOrder : i,
          isPrimary: !!m.isPrimary || i === 0,
        });
        attachedMedia.push(media);
      }
    }

    // Return created product with attached media (if any)
    const responsePayload = { ...product, media: attachedMedia };
    return sendResponse(res, 201, true, 'Product created successfully', responsePayload);
  } catch (error: any) {
    return sendResponse(res, 400, false, error.message || 'Failed to create product');
  }
};

// ========================================
// GET ALL PRODUCTS
// ========================================
export const getAllProductsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { page, limit, categoryId, isFeatured, isActive, search } = req.query;

    const params = {
      page: page ? parseInt(page as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      categoryId: categoryId as string,
      isFeatured: isFeatured === "true" ? true : isFeatured === "false" ? false : undefined,
      isActive: isActive === "true" ? true : isActive === "false" ? false : undefined,
      search: search as string,
    };

    const result = await getAllProducts(params);
    return sendResponse(res, 200, true, "Products retrieved successfully", result);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to retrieve products"
    );
  }
};

// ========================================
// GET PRODUCT BY ID
// ========================================
export const getProductByIdController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const product = await getProductById(id);
    return sendResponse(res, 200, true, "Product retrieved successfully", product);
  } catch (error: any) {
    return sendResponse(
      res,
      404,
      false,
      error.message || "Product not found"
    );
  }
};

// ========================================
// GET PRODUCT BY SLUG
// ========================================
export const getProductBySlugController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { slug } = req.params;
    const product = await getProductBySlug(slug);
    return sendResponse(res, 200, true, "Product retrieved successfully", product);
  } catch (error: any) {
    return sendResponse(
      res,
      404,
      false,
      error.message || "Product not found"
    );
  }
};

// ========================================
// UPDATE PRODUCT
// ========================================
export const updateProductController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const product = await updateProduct(id, req.body);
    return sendResponse(res, 200, true, "Product updated successfully", product);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to update product"
    );
  }
};

// ========================================
// DELETE PRODUCT
// ========================================
export const deleteProductController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const result = await deleteProduct(id);
    return sendResponse(res, 200, true, result.message, null);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to delete product"
    );
  }
};

// ========================================
// UPLOAD PRODUCT MEDIA
// ========================================
export const uploadProductMediaController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    // Expect JSON body with media array: [{ url, mediaType?, thumbnailUrl?, altText?, displayOrder?, isPrimary? }, ...]
    const mediaInput = req.body && (req.body.media || req.body.mediaItems) as
      | Array<{
          mediaType?: string;
          url: string;
          thumbnailUrl?: string;
          altText?: string;
          displayOrder?: number;
          isPrimary?: boolean;
        }>
      | undefined;

    if (!mediaInput || !Array.isArray(mediaInput) || mediaInput.length === 0) {
      return sendResponse(res, 400, false, 'No media provided');
    }

    const attached: any[] = [];
    for (let i = 0; i < mediaInput.length; i++) {
      const m = mediaInput[i];
      if (!m || !m.url) continue;
      const media = await addProductMedia(id, {
        mediaType: (m.mediaType as any) === 'video' ? 'video' : 'image',
        url: m.url,
        thumbnailUrl: m.thumbnailUrl,
        altText: m.altText || undefined,
        displayOrder: typeof m.displayOrder === 'number' ? m.displayOrder : i,
        isPrimary: !!m.isPrimary || i === 0,
      });
      attached.push(media);
    }

    return sendResponse(res, 201, true, 'Media attached successfully', attached);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to upload media"
    );
  }
};

// ========================================
// GET PRODUCT MEDIA
// ========================================
export const getProductMediaController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const media = await getProductMedia(id);
    return sendResponse(res, 200, true, "Media retrieved successfully", media);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to retrieve media"
    );
  }
};

// ========================================
// DELETE PRODUCT MEDIA
// ========================================
export const deleteProductMediaController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { mediaId } = req.params;
    const result = await deleteProductMedia(mediaId);
    return sendResponse(res, 200, true, result.message, null);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to delete media"
    );
  }
};

// ========================================
// SET PRIMARY IMAGE
// ========================================
export const setPrimaryImageController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { mediaId } = req.params;
    const media = await setPrimaryImage(mediaId);
    return sendResponse(res, 200, true, "Primary image set successfully", media);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to set primary image"
    );
  }
};

// ========================================
// UPDATE MEDIA DISPLAY ORDER
// ========================================
export const updateMediaDisplayOrderController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { mediaId } = req.params;
    const { displayOrder } = req.body;

    if (displayOrder === undefined) {
      return sendResponse(res, 400, false, "Display order is required");
    }

    const media = await updateMediaDisplayOrder(mediaId, displayOrder);
    return sendResponse(res, 200, true, "Display order updated successfully", media);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to update display order"
    );
  }
};

