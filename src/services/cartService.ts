import { db } from "../db/db";
import { v4 as uuidv4 } from "uuid";

// ========================================
// GET USER CART
// ========================================
export const getUserCart = async (userId: string) => {
  // Get cart items with product details
  const cartItems = await db
    .selectFrom("cart")
    .innerJoin("products", "cart.product_id", "products.id")
    .where("cart.user_id", "=", userId)
    .select([
      "cart.id as cart_item_id",
      "cart.product_id",
      "cart.quantity",
      "cart.created_at",
      "products.name",
      "products.slug",
      "products.price",
      "products.stock_quantity",
      "products.is_active",
    ])
    .execute();

  // Get primary images for each product
  const cartWithImages = await Promise.all(
    cartItems.map(async (item) => {
      const media = await db
        .selectFrom("product_media")
        .where("product_id", "=", item.product_id)
        .where("is_primary", "=", true)
        .select(["url", "thumbnail_url"])
        .limit(1)
        .execute();

      return {
        ...item,
        image: media[0]?.url || null,
        thumbnail: media[0]?.thumbnail_url || null,
        subtotal: Number(item.price) * item.quantity,
      };
    })
  );

  // Calculate totals
  const subtotal = cartWithImages.reduce((sum, item) => sum + item.subtotal, 0);
  const itemCount = cartWithImages.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: cartWithImages,
    summary: {
      itemCount,
      subtotal,
      total: subtotal, // Can add tax/shipping later
    },
  };
};

// ========================================
// ADD TO CART
// ========================================
export const addToCart = async (
  userId: string,
  productId: string,
  quantity: number = 1
) => {
  // Check if product exists and is active
  const product = await db
    .selectFrom("products")
    .where("id", "=", productId)
    .select(["id", "name", "price", "stock_quantity", "is_active"])
    .limit(1)
    .execute();

  if (product.length === 0) {
    throw new Error("Product not found");
  }

  if (!product[0].is_active) {
    throw new Error("Product is not available");
  }

  const stockQuantity = product[0].stock_quantity || 0;
  if (stockQuantity < quantity) {
    throw new Error(`Only ${stockQuantity} items available in stock`);
  }

  // Check if item already in cart
  const existingCartItem = await db
    .selectFrom("cart")
    .where("user_id", "=", userId)
    .where("product_id", "=", productId)
    .select(["id", "quantity"])
    .limit(1)
    .execute();

  if (existingCartItem.length > 0) {
    // Update quantity
    const newQuantity = existingCartItem[0].quantity + quantity;

    if (stockQuantity < newQuantity) {
      throw new Error(`Only ${stockQuantity} items available in stock`);
    }

    const [updatedItem] = await db
      .updateTable("cart")
      .set({ quantity: newQuantity, updated_at: new Date() })
      .where("id", "=", existingCartItem[0].id)
      .returningAll()
      .execute();

    return updatedItem;
  } else {
    // Add new item
    const cartId = uuidv4();

    const [cartItem] = await db
      .insertInto("cart")
      .values({
        id: cartId,
        user_id: userId,
        product_id: productId,
        quantity,
      })
      .returningAll()
      .execute();

    return cartItem;
  }
};

// ========================================
// UPDATE CART ITEM QUANTITY
// ========================================
export const updateCartItemQuantity = async (
  userId: string,
  cartItemId: string,
  quantity: number
) => {
  if (quantity < 1) {
    throw new Error("Quantity must be at least 1");
  }

  // Get cart item
  const cartItem = await db
    .selectFrom("cart")
    .where("id", "=", cartItemId)
    .where("user_id", "=", userId)
    .select(["id", "product_id"])
    .limit(1)
    .execute();

  if (cartItem.length === 0) {
    throw new Error("Cart item not found");
  }

  // Check stock
  const product = await db
    .selectFrom("products")
    .where("id", "=", cartItem[0].product_id)
    .select(["stock_quantity", "is_active"])
    .limit(1)
    .execute();

  if (product.length === 0 || !product[0].is_active) {
    throw new Error("Product is not available");
  }

  const stockQuantity = product[0].stock_quantity || 0;
  if (stockQuantity < quantity) {
    throw new Error(`Only ${stockQuantity} items available in stock`);
  }

  // Update quantity
  const [updatedItem] = await db
    .updateTable("cart")
    .set({ quantity, updated_at: new Date() })
    .where("id", "=", cartItemId)
    .returningAll()
    .execute();

  return updatedItem;
};

// ========================================
// REMOVE FROM CART
// ========================================
export const removeFromCart = async (userId: string, cartItemId: string) => {
  // Check if cart item belongs to user
  const cartItem = await db
    .selectFrom("cart")
    .where("id", "=", cartItemId)
    .where("user_id", "=", userId)
    .select("id")
    .limit(1)
    .execute();

  if (cartItem.length === 0) {
    throw new Error("Cart item not found");
  }

  // Delete cart item
  await db.deleteFrom("cart").where("id", "=", cartItemId).execute();

  return { message: "Item removed from cart" };
};

// ========================================
// CLEAR CART
// ========================================
export const clearCart = async (userId: string) => {
  await db.deleteFrom("cart").where("user_id", "=", userId).execute();

  return { message: "Cart cleared successfully" };
};

// ========================================
// GET CART ITEM COUNT
// ========================================
export const getCartItemCount = async (userId: string) => {
  const result = await db
    .selectFrom("cart")
    .where("user_id", "=", userId)
    .select((eb) => eb.fn.sum("quantity").as("total"))
    .execute();

  return {
    count: Number(result[0]?.total || 0),
  };
};

// ========================================
// VALIDATE CART (Check stock before checkout)
// ========================================
export const validateCart = async (userId: string) => {
  const cartItems = await db
    .selectFrom("cart")
    .innerJoin("products", "cart.product_id", "products.id")
    .where("cart.user_id", "=", userId)
    .select([
      "cart.id as cart_item_id",
      "cart.quantity",
      "products.id as product_id",
      "products.name",
      "products.stock_quantity",
      "products.is_active",
    ])
    .execute();

  const errors: string[] = [];

  for (const item of cartItems) {
    if (!item.is_active) {
      errors.push(`${item.name} is no longer available`);
    } else if ((item.stock_quantity || 0) < item.quantity) {
      errors.push(
        `${item.name}: Only ${item.stock_quantity || 0} items available (you have ${item.quantity} in cart)`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

