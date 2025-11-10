import { Request, Response } from "express";
import { sendResponse } from "../utils/responseHelper";
import { DecodedToken } from "../types/type";
import {
  getUserCart,
  addToCart,
  updateCartItemQuantity,
  removeFromCart,
  clearCart,
  getCartItemCount,
  validateCart,
} from "../services/cartService";

// ========================================
// GET USER CART
// ========================================
export const getUserCartController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const cart = await getUserCart(user.id);
    return sendResponse(res, 200, true, "Cart retrieved successfully", cart);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to retrieve cart"
    );
  }
};

// ========================================
// ADD TO CART
// ========================================
export const addToCartController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const { productId, quantity } = req.body;

    if (!productId) {
      return sendResponse(res, 400, false, "Product ID is required");
    }

    const cartItem = await addToCart(user.id, productId, quantity || 1);
    return sendResponse(res, 201, true, "Item added to cart", cartItem);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to add item to cart"
    );
  }
};

// ========================================
// UPDATE CART ITEM QUANTITY
// ========================================
export const updateCartItemController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const { cartItemId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return sendResponse(res, 400, false, "Valid quantity is required");
    }

    const cartItem = await updateCartItemQuantity(user.id, cartItemId, quantity);
    return sendResponse(res, 200, true, "Cart item updated", cartItem);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to update cart item"
    );
  }
};

// ========================================
// REMOVE FROM CART
// ========================================
export const removeFromCartController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const { cartItemId } = req.params;

    const result = await removeFromCart(user.id, cartItemId);
    return sendResponse(res, 200, true, result.message, null);
  } catch (error: any) {
    return sendResponse(
      res,
      400,
      false,
      error.message || "Failed to remove item from cart"
    );
  }
};

// ========================================
// CLEAR CART
// ========================================
export const clearCartController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const result = await clearCart(user.id);
    return sendResponse(res, 200, true, result.message, null);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to clear cart"
    );
  }
};

// ========================================
// GET CART ITEM COUNT
// ========================================
export const getCartItemCountController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const count = await getCartItemCount(user.id);
    return sendResponse(res, 200, true, "Cart count retrieved", count);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to get cart count"
    );
  }
};

// ========================================
// VALIDATE CART
// ========================================
export const validateCartController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = req.user as DecodedToken;
    const validation = await validateCart(user.id);
    
    if (!validation.valid) {
      return sendResponse(res, 400, false, "Cart validation failed", validation);
    }
    
    return sendResponse(res, 200, true, "Cart is valid", validation);
  } catch (error: any) {
    return sendResponse(
      res,
      500,
      false,
      error.message || "Failed to validate cart"
    );
  }
};

