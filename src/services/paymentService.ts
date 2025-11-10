import { db } from "../db/db";
import axios from "axios";

// ========================================
// PAYSTACK CONFIGURATION
// ========================================

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || "";
const PAYSTACK_BASE_URL = "https://api.paystack.co";

// ========================================
// TYPES & INTERFACES
// ========================================

interface InitializePaymentData {
  orderId: string;
  email: string;
  amount: number; // Amount in kobo (GHS * 100)
  currency?: string;
  callbackUrl?: string;
  metadata?: any;
}

interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    id: number;
    domain: string;
    status: string;
    reference: string;
    amount: number;
    message: string | null;
    gateway_response: string;
    paid_at: string;
    created_at: string;
    channel: string;
    currency: string;
    ip_address: string;
    metadata: any;
    fees: number;
    customer: {
      id: number;
      first_name: string | null;
      last_name: string | null;
      email: string;
      customer_code: string;
      phone: string | null;
      metadata: any;
      risk_action: string;
    };
    authorization: {
      authorization_code: string;
      bin: string;
      last4: string;
      exp_month: string;
      exp_year: string;
      channel: string;
      card_type: string;
      bank: string;
      country_code: string;
      brand: string;
      reusable: boolean;
      signature: string;
      account_name: string | null;
    };
  };
}

// ========================================
// PAYMENT SERVICE FUNCTIONS
// ========================================

/**
 * Initialize payment with Paystack
 */
export async function initializePayment(
  data: InitializePaymentData
): Promise<any> {
  try {
    // Get order details
    const order = await db
      .selectFrom("orders")
      .where("id", "=", data.orderId)
      .select(["id", "order_number", "total", "customer_email", "customer_name"])
      .executeTakeFirst();

    if (!order) {
      throw new Error("Order not found");
    }

    // Convert amount to kobo (smallest currency unit)
    const amountInKobo = Math.round(Number(order.total) * 100);

    // Initialize payment with Paystack
    const response = await axios.post<PaystackInitializeResponse>(
      `${PAYSTACK_BASE_URL}/transaction/initialize`,
      {
        email: data.email || order.customer_email,
        amount: amountInKobo,
        currency: data.currency || "GHS",
        reference: `${order.order_number}-${Date.now()}`,
        callback_url: data.callbackUrl,
        metadata: {
          order_id: order.id,
          order_number: order.order_number,
          customer_name: order.customer_name,
          ...data.metadata,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.data.status) {
      throw new Error(response.data.message || "Payment initialization failed");
    }

    // Save payment record
    await db
      .insertInto("payments")
      .values({
        order_id: order.id,
        transaction_id: response.data.data.reference,
        payment_gateway: "paystack",
        amount: order.total,
        currency: data.currency || "GHS",
        status: "pending",
        gateway_response: JSON.stringify(response.data.data),
      })
      .execute();

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      authorizationUrl: response.data.data.authorization_url,
      accessCode: response.data.data.access_code,
      reference: response.data.data.reference,
    };
  } catch (error: any) {
    console.error("Payment initialization error:", error.response?.data || error.message);
    throw new Error(
      error.response?.data?.message || error.message || "Payment initialization failed"
    );
  }
}

/**
 * Verify payment with Paystack
 */
export async function verifyPayment(reference: string): Promise<any> {
  try {
    // Verify with Paystack
    const response = await axios.get<PaystackVerifyResponse>(
      `${PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    if (!response.data.status) {
      throw new Error(response.data.message || "Payment verification failed");
    }

    const paymentData = response.data.data;

    // Get payment record
    const payment = await db
      .selectFrom("payments")
      .where("transaction_id", "=", reference)
      .select(["id", "order_id", "status"])
      .executeTakeFirst();

    if (!payment) {
      throw new Error("Payment record not found");
    }

    // Update payment record
    const paymentStatus = paymentData.status === "success" ? "success" : "failed";

    await db
      .updateTable("payments")
      .set({
        status: paymentStatus,
        payment_method: paymentData.channel,
        gateway_response: JSON.stringify(paymentData),
      })
      .where("id", "=", payment.id)
      .execute();

    // Update order payment status
    if (paymentStatus === "success") {
      await db
        .updateTable("orders")
        .set({
          payment_status: "paid",
          payment_method: paymentData.channel,
          status: "processing",
          updated_at: new Date(),
        })
        .where("id", "=", payment.order_id)
        .execute();
    } else {
      await db
        .updateTable("orders")
        .set({
          payment_status: "failed",
          updated_at: new Date(),
        })
        .where("id", "=", payment.order_id)
        .execute();
    }

    // Get updated order
    const order = await db
      .selectFrom("orders")
      .where("id", "=", payment.order_id)
      .selectAll()
      .executeTakeFirst();

    return {
      success: paymentStatus === "success",
      payment: {
        reference: paymentData.reference,
        amount: paymentData.amount / 100, // Convert from kobo
        currency: paymentData.currency,
        status: paymentStatus,
        paidAt: paymentData.paid_at,
        channel: paymentData.channel,
      },
      order,
    };
  } catch (error: any) {
    console.error("Payment verification error:", error.response?.data || error.message);
    throw new Error(
      error.response?.data?.message || error.message || "Payment verification failed"
    );
  }
}

/**
 * Handle Paystack webhook
 */
export async function handlePaystackWebhook(event: any): Promise<any> {
  try {
    const { event: eventType, data } = event;

    if (eventType === "charge.success") {
      const reference = data.reference;

      // Get payment record
      const payment = await db
        .selectFrom("payments")
        .where("transaction_id", "=", reference)
        .select(["id", "order_id", "status"])
        .executeTakeFirst();

      if (!payment) {
        console.error("Payment record not found for reference:", reference);
        return { success: false, message: "Payment record not found" };
      }

      // Skip if already processed
      if (payment.status === "success") {
        return { success: true, message: "Payment already processed" };
      }

      // Update payment
      await db
        .updateTable("payments")
        .set({
          status: "success",
          payment_method: data.channel,
          gateway_response: JSON.stringify(data),
        })
        .where("id", "=", payment.id)
        .execute();

      // Update order
      await db
        .updateTable("orders")
        .set({
          payment_status: "paid",
          payment_method: data.channel,
          status: "processing",
          updated_at: new Date(),
        })
        .where("id", "=", payment.order_id)
        .execute();

      return { success: true, message: "Payment processed successfully" };
    }

    return { success: true, message: "Event processed" };
  } catch (error: any) {
    console.error("Webhook processing error:", error.message);
    throw error;
  }
}

/**
 * Get payment by order ID
 */
export async function getPaymentByOrderId(orderId: string): Promise<any> {
  const payment = await db
    .selectFrom("payments")
    .where("order_id", "=", orderId)
    .selectAll()
    .executeTakeFirst();

  return payment || null;
}

