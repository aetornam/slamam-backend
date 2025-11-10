import { db } from "../db/db";
import nodemailer from "nodemailer";

// ========================================
// EMAIL CONFIGURATION
// ========================================

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "",
    pass: process.env.EMAIL_PASSWORD || "",
  },
});

// ========================================
// TYPES & INTERFACES
// ========================================

interface GenerateReceiptData {
  orderId: string;
  sendVia?: "email" | "sms" | "both";
}

// ========================================
// HELPER FUNCTIONS
// ========================================

/**
 * Generate unique receipt number
 */
function generateReceiptNumber(): string {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  return `RCP-${timestamp}-${random}`;
}

/**
 * Format currency
 */
function formatCurrency(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return `GHS ${num.toFixed(2)}`;
}

/**
 * Generate receipt HTML
 */
function generateReceiptHTML(order: any, items: any[], receiptNumber: string): string {
  const itemsHTML = items
    .map(
      (item) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.product_name}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.unit_price)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.total_price)}</td>
    </tr>
  `
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Receipt - ${receiptNumber}</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 800px; margin: 0 auto; padding: 20px; }
    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
    .header h1 { margin: 0; color: #333; }
    .info { margin-bottom: 20px; }
    .info-row { display: flex; justify-content: space-between; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th { background-color: #f4f4f4; padding: 10px; text-align: left; border-bottom: 2px solid #333; }
    .totals { margin-top: 20px; text-align: right; }
    .totals-row { display: flex; justify-content: flex-end; margin-bottom: 8px; }
    .totals-label { width: 150px; font-weight: bold; }
    .totals-value { width: 120px; text-align: right; }
    .grand-total { font-size: 1.2em; font-weight: bold; border-top: 2px solid #333; padding-top: 10px; margin-top: 10px; }
    .footer { margin-top: 40px; text-align: center; color: #666; font-size: 0.9em; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>RECEIPT</h1>
      <p style="margin: 5px 0;">Receipt #: ${receiptNumber}</p>
      <p style="margin: 5px 0;">Order #: ${order.order_number}</p>
      <p style="margin: 5px 0;">Date: ${new Date(order.created_at).toLocaleDateString()}</p>
    </div>

    <div class="info">
      <h3>Customer Information</h3>
      <div class="info-row">
        <span><strong>Name:</strong> ${order.customer_name}</span>
      </div>
      <div class="info-row">
        <span><strong>Email:</strong> ${order.customer_email}</span>
      </div>
      <div class="info-row">
        <span><strong>Phone:</strong> ${order.customer_phone}</span>
      </div>
      ${
        order.shipping_address
          ? `<div class="info-row"><span><strong>Shipping Address:</strong> ${order.shipping_address}</span></div>`
          : ""
      }
    </div>

    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th style="text-align: center;">Quantity</th>
          <th style="text-align: right;">Unit Price</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-row">
        <div class="totals-label">Subtotal:</div>
        <div class="totals-value">${formatCurrency(order.subtotal)}</div>
      </div>
      ${
        Number(order.tax) > 0
          ? `<div class="totals-row"><div class="totals-label">Tax:</div><div class="totals-value">${formatCurrency(order.tax)}</div></div>`
          : ""
      }
      ${
        Number(order.shipping_fee) > 0
          ? `<div class="totals-row"><div class="totals-label">Shipping:</div><div class="totals-value">${formatCurrency(order.shipping_fee)}</div></div>`
          : ""
      }
      ${
        Number(order.discount) > 0
          ? `<div class="totals-row"><div class="totals-label">Discount:</div><div class="totals-value">-${formatCurrency(order.discount)}</div></div>`
          : ""
      }
      <div class="totals-row grand-total">
        <div class="totals-label">Grand Total:</div>
        <div class="totals-value">${formatCurrency(order.total)}</div>
      </div>
    </div>

    <div class="footer">
      <p><strong>Payment Status:</strong> ${order.payment_status?.toUpperCase()}</p>
      ${order.payment_method ? `<p><strong>Payment Method:</strong> ${order.payment_method}</p>` : ""}
      <p style="margin-top: 20px;">Thank you for your business!</p>
      <p>If you have any questions, please contact us.</p>
    </div>
  </div>
</body>
</html>
  `;
}

// ========================================
// RECEIPT SERVICE FUNCTIONS
// ========================================

/**
 * Generate and send receipt
 */
export async function generateReceipt(data: GenerateReceiptData): Promise<any> {
  try {
    // Get order with items
    const order = await db
      .selectFrom("orders")
      .where("id", "=", data.orderId)
      .selectAll()
      .executeTakeFirst();

    if (!order) {
      throw new Error("Order not found");
    }

    const items = await db
      .selectFrom("order_items")
      .where("order_id", "=", data.orderId)
      .selectAll()
      .execute();

    // Check if receipt already exists
    let receipt = await db
      .selectFrom("receipts")
      .where("order_id", "=", data.orderId)
      .selectAll()
      .executeTakeFirst();

    let receiptNumber: string;
    let receiptId: string;

    if (!receipt) {
      // Create new receipt
      receiptNumber = generateReceiptNumber();

      const [newReceipt] = await db
        .insertInto("receipts")
        .values({
          order_id: data.orderId,
          receipt_number: receiptNumber,
          sent_via: data.sendVia || "email",
          created_at: new Date(),
          email_sent_at: null,
          sms_sent_at: null,
          pdf_url: null,
        })
        .returning(["id"])
        .execute();

      if (!newReceipt) {
        throw new Error("Failed to create receipt");
      }

      receiptId = newReceipt.id;
    } else {
      receiptNumber = receipt.receipt_number;
      receiptId = receipt.id;
    }

    // Generate receipt HTML
    const receiptHTML = generateReceiptHTML(order, items, receiptNumber);

    // Send via email
    if (data.sendVia === "email" || data.sendVia === "both" || !data.sendVia) {
      await sendReceiptEmail(order.customer_email, order.customer_name, receiptHTML, receiptNumber);

      await db
        .updateTable("receipts")
        .set({ email_sent_at: new Date() })
        .where("id", "=", receiptId)
        .execute();
    }

    // Send via SMS (placeholder - implement with SMS provider)
    if (data.sendVia === "sms" || data.sendVia === "both") {
      // TODO: Implement SMS sending with Twilio/Africa's Talking
      await db
        .updateTable("receipts")
        .set({ sms_sent_at: new Date() })
        .where("id", "=", receiptId)
        .execute();
    }

    return {
      receiptNumber,
      orderId: order.id,
      orderNumber: order.order_number,
      sentVia: data.sendVia || "email",
      html: receiptHTML,
    };
  } catch (error: any) {
    console.error("Receipt generation error:", error.message);
    throw error;
  }
}

/**
 * Send receipt via email
 */
async function sendReceiptEmail(
  email: string,
  customerName: string,
  receiptHTML: string,
  receiptNumber: string
): Promise<void> {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER || "noreply@yourstore.com",
      to: email,
      subject: `Your Receipt - ${receiptNumber}`,
      html: receiptHTML,
    });

    console.log(`Receipt sent to ${email}`);
  } catch (error: any) {
    console.error("Email sending error:", error.message);
    throw new Error("Failed to send receipt email");
  }
}

/**
 * Get receipt by order ID
 */
export async function getReceiptByOrderId(orderId: string): Promise<any> {
  const receipt = await db
    .selectFrom("receipts")
    .where("order_id", "=", orderId)
    .selectAll()
    .executeTakeFirst();

  return receipt || null;
}

