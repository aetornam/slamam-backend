import { db } from "../db/db";
import { productSchema, updateProductSchema } from "../validation/schema";
import { v4 as uuidv4 } from "uuid";

// ========================================
// CREATE PRODUCT
// ========================================
export const createProduct = async (productData: {
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  price: number;
  comparePrice?: number;
  costPrice?: number;
  stockQuantity?: number;
  sku?: string;
  categoryId?: string;
  subcategoryId?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  tags?: string[];
  metaTitle?: string;
  metaDescription?: string;
}) => {
  // Validate input
  const validated = productSchema.parse(productData);

  // Check if slug already exists
  const existingProduct = await db
    .selectFrom("products")
    .where("slug", "=", validated.slug)
    .select("id")
    .limit(1)
    .execute();

  if (existingProduct.length > 0) {
    throw new Error("Product with this slug already exists");
  }

  const productId = uuidv4();

  // Insert product
  const [product] = await db
    .insertInto("products")
    .values({
      id: productId,
      name: validated.name,
      slug: validated.slug,
      description: validated.description || null,
      short_description: validated.shortDescription || null,
      price: validated.price.toString(),
      compare_price: validated.comparePrice?.toString() || null,
      cost_price: validated.costPrice?.toString() || null,
      stock_quantity: validated.stockQuantity || 0,
      sku: validated.sku || null,
      category_id: validated.categoryId || null,
      subcategory_id: validated.subcategoryId || null,
      is_featured: validated.isFeatured || false,
      is_active: validated.isActive !== undefined ? validated.isActive : true,
      tags: validated.tags || null,
      meta_title: validated.metaTitle || null,
      meta_description: validated.metaDescription || null,
    })
    .returning([
      "id",
      "name",
      "slug",
      "description",
      "short_description",
      "price",
      "compare_price",
      "cost_price",
      "stock_quantity",
      "sku",
      "category_id",
      "subcategory_id",
      "is_featured",
      "is_active",
      "tags",
      "meta_title",
      "meta_description",
      "created_at",
      "updated_at",
    ])
    .execute();

  return product;
};

// ========================================
// GET ALL PRODUCTS (with pagination and filters)
// ========================================
export const getAllProducts = async (params: {
  page?: number;
  limit?: number;
  categoryId?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  search?: string;
}) => {
  const page = params.page || 1;
  const limit = params.limit || 20;
  const offset = (page - 1) * limit;

  let query = db.selectFrom("products");

  // Apply filters
  if (params.categoryId) {
    query = query.where("category_id", "=", params.categoryId);
  }

  if (params.isFeatured !== undefined) {
    query = query.where("is_featured", "=", params.isFeatured);
  }

  if (params.isActive !== undefined) {
    query = query.where("is_active", "=", params.isActive);
  }

  if (params.search) {
    query = query.where((eb) =>
      eb.or([
        eb("name", "ilike", `%${params.search}%`),
        eb("description", "ilike", `%${params.search}%`),
      ])
    );
  }

  // Get products with pagination
  const [products, totalCount] = await Promise.all([
    query
      .selectAll()
      .orderBy("created_at", "desc")
      .limit(limit)
      .offset(offset)
      .execute(),
    query
      .select((eb) => eb.fn.count("id").as("count"))
      .execute(),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total: Number(totalCount[0]?.count || 0),
      totalPages: Math.ceil(Number(totalCount[0]?.count || 0) / limit),
    },
  };
};

// ========================================
// GET PRODUCT BY ID
// ========================================
export const getProductById = async (id: string) => {
  const product = await db
    .selectFrom("products")
    .where("id", "=", id)
    .selectAll()
    .limit(1)
    .execute();

  if (product.length === 0) {
    throw new Error("Product not found");
  }

  // Get product media
  const media = await db
    .selectFrom("product_media")
    .where("product_id", "=", id)
    .selectAll()
    .orderBy("display_order", "asc")
    .execute();

  return {
    ...product[0],
    media,
  };
};

// ========================================
// GET PRODUCT BY SLUG
// ========================================
export const getProductBySlug = async (slug: string) => {
  const product = await db
    .selectFrom("products")
    .where("slug", "=", slug)
    .selectAll()
    .limit(1)
    .execute();

  if (product.length === 0) {
    throw new Error("Product not found");
  }

  // Get product media
  const media = await db
    .selectFrom("product_media")
    .where("product_id", "=", product[0].id)
    .selectAll()
    .orderBy("display_order", "asc")
    .execute();

  return {
    ...product[0],
    media,
  };
};

// ========================================
// UPDATE PRODUCT
// ========================================
export const updateProduct = async (
  id: string,
  updateData: Partial<{
    name: string;
    slug: string;
    description: string;
    shortDescription: string;
    price: number;
    comparePrice: number;
    costPrice: number;
    stockQuantity: number;
    sku: string;
    categoryId: string;
    subcategoryId: string;
    isFeatured: boolean;
    isActive: boolean;
    tags: string[];
    metaTitle: string;
    metaDescription: string;
  }>
) => {
  // Validate input
  const validated = updateProductSchema.parse(updateData);

  // Check if product exists
  const existingProduct = await db
    .selectFrom("products")
    .where("id", "=", id)
    .select("id")
    .limit(1)
    .execute();

  if (existingProduct.length === 0) {
    throw new Error("Product not found");
  }

  // If slug is being updated, check if it's unique
  if (validated.slug) {
    const slugExists = await db
      .selectFrom("products")
      .where("slug", "=", validated.slug)
      .where("id", "!=", id)
      .select("id")
      .limit(1)
      .execute();

    if (slugExists.length > 0) {
      throw new Error("Product with this slug already exists");
    }
  }

  // Build update object
  const updateObj: any = {};
  if (validated.name) updateObj.name = validated.name;
  if (validated.slug) updateObj.slug = validated.slug;
  if (validated.description !== undefined) updateObj.description = validated.description;
  if (validated.shortDescription !== undefined) updateObj.short_description = validated.shortDescription;
  if (validated.price) updateObj.price = validated.price.toString();
  if (validated.comparePrice !== undefined) updateObj.compare_price = validated.comparePrice?.toString() || null;
  if (validated.costPrice !== undefined) updateObj.cost_price = validated.costPrice?.toString() || null;
  if (validated.stockQuantity !== undefined) updateObj.stock_quantity = validated.stockQuantity;
  if (validated.sku !== undefined) updateObj.sku = validated.sku;
  if (validated.categoryId !== undefined) updateObj.category_id = validated.categoryId;
  if (validated.subcategoryId !== undefined) updateObj.subcategory_id = validated.subcategoryId;
  if (validated.isFeatured !== undefined) updateObj.is_featured = validated.isFeatured;
  if (validated.isActive !== undefined) updateObj.is_active = validated.isActive;
  if (validated.tags !== undefined) updateObj.tags = validated.tags;
  if (validated.metaTitle !== undefined) updateObj.meta_title = validated.metaTitle;
  if (validated.metaDescription !== undefined) updateObj.meta_description = validated.metaDescription;

  updateObj.updated_at = new Date();

  // Update product
  const [updatedProduct] = await db
    .updateTable("products")
    .set(updateObj)
    .where("id", "=", id)
    .returningAll()
    .execute();

  return updatedProduct;
};

// ========================================
// DELETE PRODUCT
// ========================================
export const deleteProduct = async (id: string) => {
  // Check if product exists
  const existingProduct = await db
    .selectFrom("products")
    .where("id", "=", id)
    .select("id")
    .limit(1)
    .execute();

  if (existingProduct.length === 0) {
    throw new Error("Product not found");
  }

  // Delete product (media will be cascade deleted)
  await db.deleteFrom("products").where("id", "=", id).execute();

  return { message: "Product deleted successfully" };
};

