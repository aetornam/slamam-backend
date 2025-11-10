import { db } from "../db/db";
import { v4 as uuidv4 } from "uuid";
// Cloudinary deletion removed; backend will not manage file storage.

// ========================================
// ADD PRODUCT MEDIA
// ========================================
export const addProductMedia = async (
  productId: string,
  mediaData: {
    mediaType: "image" | "video";
    url: string;
    thumbnailUrl?: string;
    altText?: string;
    displayOrder?: number;
    isPrimary?: boolean;
  }
) => {
  // Check if product exists
  const product = await db
    .selectFrom("products")
    .where("id", "=", productId)
    .select("id")
    .limit(1)
    .execute();

  if (product.length === 0) {
    throw new Error("Product not found");
  }

  // If this is set as primary, unset other primary images
  if (mediaData.isPrimary) {
    await db
      .updateTable("product_media")
      .set({ is_primary: false })
      .where("product_id", "=", productId)
      .where("media_type", "=", "image")
      .execute();
  }

  const mediaId = uuidv4();

  // Insert media
  const [media] = await db
    .insertInto("product_media")
    .values({
      id: mediaId,
      product_id: productId,
      media_type: mediaData.mediaType,
      url: mediaData.url,
      thumbnail_url: mediaData.thumbnailUrl || null,
      alt_text: mediaData.altText || null,
      display_order: mediaData.displayOrder || 0,
      is_primary: mediaData.isPrimary || false,
    })
    .returningAll()
    .execute();

  return media;
};

// ========================================
// GET PRODUCT MEDIA
// ========================================
export const getProductMedia = async (productId: string) => {
  const media = await db
    .selectFrom("product_media")
    .where("product_id", "=", productId)
    .selectAll()
    .orderBy("display_order", "asc")
    .execute();

  return media;
};

// ========================================
// UPDATE MEDIA DISPLAY ORDER
// ========================================
export const updateMediaDisplayOrder = async (
  mediaId: string,
  displayOrder: number
) => {
  const [updatedMedia] = await db
    .updateTable("product_media")
    .set({ display_order: displayOrder })
    .where("id", "=", mediaId)
    .returningAll()
    .execute();

  if (!updatedMedia) {
    throw new Error("Media not found");
  }

  return updatedMedia;
};

// ========================================
// SET PRIMARY IMAGE
// ========================================
export const setPrimaryImage = async (mediaId: string) => {
  // Get the media to find product_id
  const media = await db
    .selectFrom("product_media")
    .where("id", "=", mediaId)
    .select(["product_id", "media_type"])
    .limit(1)
    .execute();

  if (media.length === 0) {
    throw new Error("Media not found");
  }

  if (media[0].media_type !== "image") {
    throw new Error("Only images can be set as primary");
  }

  // Unset all primary images for this product
  await db
    .updateTable("product_media")
    .set({ is_primary: false })
    .where("product_id", "=", media[0].product_id)
    .where("media_type", "=", "image")
    .execute();

  // Set this image as primary
  const [updatedMedia] = await db
    .updateTable("product_media")
    .set({ is_primary: true })
    .where("id", "=", mediaId)
    .returningAll()
    .execute();

  return updatedMedia;
};

// ========================================
// DELETE PRODUCT MEDIA
// ========================================
export const deleteProductMedia = async (mediaId: string) => {
  // Get media details
  const media = await db
    .selectFrom("product_media")
    .where("id", "=", mediaId)
    .selectAll()
    .limit(1)
    .execute();

  if (media.length === 0) {
    throw new Error("Media not found");
  }

  // Delete from database (frontend or external storage should handle actual file deletion)
  await db.deleteFrom("product_media").where("id", "=", mediaId).execute();

  return { message: "Media deleted successfully" };
};

// ========================================
// DELETE ALL PRODUCT MEDIA
// ========================================
export const deleteAllProductMedia = async (productId: string) => {
  // Get all media for the product
  const mediaList = await db
    .selectFrom("product_media")
    .where("product_id", "=", productId)
    .selectAll()
    .execute();

  // Note: we do not delete external files here; frontend or storage service should handle removal.
  for (const m of mediaList) {
    // no-op for external deletion
  }

  // Delete all from database
  await db
    .deleteFrom("product_media")
    .where("product_id", "=", productId)
    .execute();

  return { message: "All media deleted successfully" };
};

