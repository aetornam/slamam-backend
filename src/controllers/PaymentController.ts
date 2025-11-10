import { Request, Response } from "express";
import { sendResponse } from "../utils/responseHelper";
import { DecodedToken } from "../types/type";
import * as paymentService from "../services/paymentService";
import * as receiptService from "../services/receiptService";
import * as orderService from "../services/orderService";
import crypto from "crypto";

// ========================================
// PAYMENT CONTROLLER
// ========================================

class PaymentController {
  /**
   * Initialize payment
   * POST /api/payments/initialize
   */
  async initializePayment(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "createnew") {
        const { orderId, callbackUrl, metadata } = req.body;

        if (!orderId) {
          return sendResponse(res, 400, false, "Order ID is required", null);
        }

        // Get order to get amount and email
        const order = await orderService.getOrderById(orderId);

        if (!order) {
          return sendResponse(res, 404, false, "Order not found", null);
        }

        // Convert amount to kobo (GHS * 100) — use `total` field returned by order service
        const amountInKobo = Math.round(Number(order.total) * 100);

        const payment = await paymentService.initializePayment({
          orderId,
          email: order.customer_email,
          amount: amountInKobo,
          callbackUrl,
          metadata: {
            ...metadata,
            order_number: order.order_number,
            customer_name: order.customer_name,
          },
        });

        return sendResponse(res, 200, true, "Payment initialized successfully", payment);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Initialize payment error:", error.message);
      return sendResponse(
        res,
        500,
        false,
        error.message || "Failed to initialize payment",
        null
      );
    }
  }

  /**
   * Verify payment
   * GET /api/payments/verify/:reference
   */
  async verifyPayment(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "retrieve") {
        const { reference } = req.params;

        if (!reference) {
          return sendResponse(res, 400, false, "Payment reference is required", null);
        }

        const result = await paymentService.verifyPayment(reference);

        // If payment successful, generate receipt
        if (result.success && result.order) {
          try {
            await receiptService.generateReceipt({
              orderId: result.order.id,
              sendVia: "email",
            });
          } catch (receiptError: any) {
            console.error("Receipt generation error:", receiptError.message);
            // Don't fail the verification if receipt fails
          }
        }

        return sendResponse(res, 200, true, "Payment verified successfully", result);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Verify payment error:", error.message);
      return sendResponse(
        res,
        500,
        false,
        error.message || "Failed to verify payment",
        null
      );
    }
  }

  /**
   * Paystack webhook handler
   * POST /api/payments/webhook/paystack
   */
  async paystackWebhook(req: Request, res: Response) {
    try {
      // Verify webhook signature
      const hash = crypto
        .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY || "")
        .update(JSON.stringify(req.body))
        .digest("hex");

      const signature = req.headers["x-paystack-signature"];

      if (hash !== signature) {
        console.error("Invalid webhook signature");
        return res.status(401).send("Invalid signature");
      }

      // Process webhook event
      const result = await paymentService.handlePaystackWebhook(req.body);

      // If payment successful, generate receipt
      if (result.success && req.body.event === "charge.success") {
        try {
          const payment = await paymentService.getPaymentByOrderId(
            req.body.data.metadata?.order_id
          );

          if (payment) {
            await receiptService.generateReceipt({
              orderId: payment.order_id,
              sendVia: "email",
            });
          }
        } catch (receiptError: any) {
          console.error("Receipt generation error:", receiptError.message);
          // Don't fail the webhook if receipt fails
        }
      }

      return res.status(200).send("Webhook processed");
    } catch (error: any) {
      console.error("Webhook error:", error.message);
      return res.status(500).send("Webhook processing failed");
    }
  }

  /**
   * Get payment by order ID
   * GET /api/payments/order/:orderId
   */
  async getPaymentByOrderId(req: Request, res: Response) {
    const mode = req.body.mode;

    try {
      if (mode === "retrieve") {
        const { orderId } = req.params;
        const user = req.user as DecodedToken;

        const payment = await paymentService.getPaymentByOrderId(orderId);

        if (!payment) {
          return sendResponse(res, 404, false, "Payment not found", null);
        }

        return sendResponse(res, 200, true, "Payment retrieved successfully", payment);
      }

      return sendResponse(res, 400, false, "Invalid mode", null);
    } catch (error: any) {
      console.error("Get payment error:", error.message);
      return sendResponse(res, 500, false, error.message || "Failed to get payment", null);
    }
  }
}

export default new PaymentController();

