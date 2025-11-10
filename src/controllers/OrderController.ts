import { Request, Response } from "express";
import { sendResponse } from "../utils/responseHelper";
import { DecodedToken } from "../types/type";
import * as orderService from "../services/orderService";
import * as receiptService from "../services/receiptService";

// ========================================
// ORDER CONTROLLER
// ========================================

class OrderController {
  /**
   * Create order from cart
   * POST /api/orders
   */
  async createOrder(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "createnew") {
        const user = req.user as DecodedToken;
        const userId = user.id;

        const {
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          notes,
          shippingFee,
          tax,
          discount,
        } = req.body;

        if (!customerName || !customerEmail || !customerPhone) {
          return sendResponse(
            res,
            400,
            false,
            "Customer name, email, and phone are required",
            null
          );
        }

        const order = await orderService.createOrderFromCart(userId, {
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          notes,
          shippingFee: shippingFee ? parseFloat(shippingFee) : 0,
          tax: tax ? parseFloat(tax) : 0,
          discount: discount ? parseFloat(discount) : 0,
        });

        return sendResponse(res, 201, true, "Order created successfully", order);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Create order error:", error.message);
      return sendResponse(res, 500, false, error.message || "Failed to create order", null);
    }
  }

  /**
   * Get all orders (admin) or user orders
   * GET /api/orders
   */
  async getOrders(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "retrieve") {
        const user = req.user as DecodedToken;
        const isAdmin = user.role === "admin";

        const {
          page,
          limit,
          status,
          paymentStatus,
          startDate,
          endDate,
        } = req.query;

        const params: any = {
          page: page ? parseInt(page as string) : 1,
          limit: limit ? parseInt(limit as string) : 20,
          status: status as string,
          paymentStatus: paymentStatus as string,
          startDate: startDate as string,
          endDate: endDate as string,
        };

        // If not admin, only show user's orders
        if (!isAdmin) {
          params.userId = user.id;
        }

        const result = await orderService.getOrders(params);

        return sendResponse(res, 200, true, "Orders retrieved successfully", result);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Get orders error:", error.message);
      return sendResponse(res, 500, false, error.message || "Failed to get orders", null);
    }
  }

  /**
   * Get order by ID
   * GET /api/orders/:id
   */
  async getOrderById(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "retrieve") {
        const { id } = req.params;
        const user = req.user as DecodedToken;

        const order = await orderService.getOrderById(id);

        // Check if user owns the order (unless admin)
        if (user.role !== "admin" && order.user_id !== user.id) {
          return sendResponse(res, 403, false, "Unauthorized to view this order", null);
        }

        return sendResponse(res, 200, true, "Order retrieved successfully", order);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Get order error:", error.message);
      return sendResponse(res, 500, false, error.message || "Failed to get order", null);
    }
  }

  /**
   * Update order status (admin only)
   * PUT /api/orders/:id/status
   */
  async updateOrderStatus(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "update") {
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
          return sendResponse(res, 400, false, "Status is required", null);
        }

        const order = await orderService.updateOrderStatus(id, status);

        return sendResponse(res, 200, true, "Order status updated successfully", order);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Update order status error:", error.message);
      return sendResponse(
        res,
        500,
        false,
        error.message || "Failed to update order status",
        null
      );
    }
  }

  /**
   * Cancel order
   * PUT /api/orders/:id/cancel
   */
  async cancelOrder(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "update") {
        const { id } = req.params;
        const user = req.user as DecodedToken;

        // Users can only cancel their own orders, admins can cancel any
        const userId = user.role === "admin" ? undefined : user.id;

        const order = await orderService.cancelOrder(id, userId);

        return sendResponse(res, 200, true, "Order cancelled successfully", order);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Cancel order error:", error.message);
      return sendResponse(res, 500, false, error.message || "Failed to cancel order", null);
    }
  }

  /**
   * Generate and send receipt
   * POST /api/orders/:id/receipt
   */
  async generateReceipt(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "createnew") {
        const { id } = req.params;
        const { sendVia } = req.body;

        const receipt = await receiptService.generateReceipt({
          orderId: id,
          sendVia: sendVia || "email",
        });

        return sendResponse(res, 200, true, "Receipt generated successfully", receipt);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Generate receipt error:", error.message);
      return sendResponse(
        res,
        500,
        false,
        error.message || "Failed to generate receipt",
        null
      );
    }
  }

  /**
   * Get receipt by order ID
   * GET /api/orders/:id/receipt
   */
  async getReceipt(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "retrieve") {
        const { id } = req.params;

        const receipt = await receiptService.getReceiptByOrderId(id);

        if (!receipt) {
          return sendResponse(res, 404, false, "Receipt not found", null);
        }

        return sendResponse(res, 200, true, "Receipt retrieved successfully", receipt);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Get receipt error:", error.message);
      return sendResponse(res, 500, false, error.message || "Failed to get receipt", null);
    }
  }
}

export default new OrderController();

