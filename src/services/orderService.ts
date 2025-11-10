import { db } from "../db/db";
import { sql } from "kysely";
import { v4 as uuidv4 } from "uuid";

// ========================================
// TYPES & INTERFACES
// ========================================

interface CreateOrderData {
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress?: string;
  notes?: string;
  shippingFee?: number;
  tax?: number;
  discount?: number;
}

interface OrderItem {
  productId: string;
  productName: string;
  productSku?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

interface GetOrdersParams {
  userId?: string;
  status?: string;
  paymentStatus?: string;
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
}

// ========================================
// HELPER FUNCTIONS
// ========================================

/**
 * Generate unique order number
 */
function generateOrderNumber(): string {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0");
  return `ORD-${timestamp}-${random}`;
}

// ========================================
// ORDER SERVICE FUNCTIONS
// ========================================

/**
 * Create order from cart
 */
export async function createOrderFromCart(
  userId: string,
  orderData: CreateOrderData
): Promise<any> {
  // Get cart items with product details
  const cartItems = await db
    .selectFrom("cart")
    .innerJoin("products", "cart.product_id", "products.id")
    .where("cart.user_id", "=", userId)
    .select([
      "cart.id as cart_id",
      "cart.product_id",
      "cart.quantity",
      "products.name",
      "products.sku",
      "products.price",
      "products.stock_quantity",
      "products.is_active",
    ])
    .execute();

  if (cartItems.length === 0) {
    throw new Error("Cart is empty");
  }

  // Validate stock and calculate totals
  let subtotal = 0;
  const orderItems: OrderItem[] = [];

  for (const item of cartItems) {
    if (!item.is_active) {
      throw new Error(`Product ${item.name} is no longer available`);
    }

    const stockQuantity = item.stock_quantity || 0;
    if (stockQuantity < item.quantity) {
      throw new Error(
        `Insufficient stock for ${item.name}. Only ${stockQuantity} available`
      );
    }

    const unitPrice = Number(item.price);
    const totalPrice = unitPrice * item.quantity;
    subtotal += totalPrice;

    orderItems.push({
      productId: item.product_id,
      productName: item.name,
      productSku: item.sku || undefined,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
    });
  }

  // Calculate total
  const shippingFee = orderData.shippingFee || 0;
  const tax = orderData.tax || 0;
  const discount = orderData.discount || 0;
  const total = subtotal + shippingFee + tax - discount;

  // Create order
  const orderNumber = generateOrderNumber();

  const [order] = await db
    .insertInto("orders")
    .values({
      order_number: orderNumber,
      user_id: userId,
      customer_name: orderData.customerName,
      customer_email: orderData.customerEmail,
      customer_phone: orderData.customerPhone,
      shipping_address: orderData.shippingAddress || null,
      subtotal: subtotal.toString(),
      tax: tax.toString(),
      shipping_fee: shippingFee.toString(),
      discount: discount.toString(),
      total: total.toString(),
      notes: orderData.notes || null,
      status: "pending",
      payment_status: "pending",
    })
    .returning([
      "id",
      "order_number",
      "user_id",
      "customer_name",
      "customer_email",
      "customer_phone",
      "shipping_address",
      "subtotal",
      "tax",
      "shipping_fee",
      "discount",
      "total",
      "status",
      "payment_status",
      "notes",
      "created_at",
    ])
    .execute();

  // Create order items
  const orderItemsData = orderItems.map((item) => ({
    order_id: order.id,
    product_id: item.productId,
    product_name: item.productName,
    product_sku: item.productSku || null,
    quantity: item.quantity,
    unit_price: item.unitPrice.toString(),
    total_price: item.totalPrice.toString(),
  }));

  await db.insertInto("order_items").values(orderItemsData).execute();

  // Update product stock
  for (const item of cartItems) {
    await db
      .updateTable("products")
      .set({
        stock_quantity: sql`stock_quantity - ${item.quantity}`,
      })
      .where("id", "=", item.product_id)
      .execute();
  }

  // Clear cart
  await db.deleteFrom("cart").where("user_id", "=", userId).execute();

  // Get complete order with items
  return getOrderById(order.id);
}

/**
 * Get all orders with filters
 */
export async function getOrders(params: GetOrdersParams = {}): Promise<any> {
  const { page = 1, limit = 20, userId, status, paymentStatus, startDate, endDate } = params;
  const offset = (page - 1) * limit;

  let query = db
    .selectFrom("orders")
    .selectAll()
    .orderBy("created_at", "desc")
    .limit(limit)
    .offset(offset);

  if (userId) {
    query = query.where("user_id", "=", userId);
  }

  if (status) {
    query = query.where("status", "=", status);
  }

  if (paymentStatus) {
    query = query.where("payment_status", "=", paymentStatus);
  }

  if (startDate) {
    query = query.where("created_at", ">=", startDate as any);
  }

  if (endDate) {
    query = query.where("created_at", "<=", endDate as any);
  }

  const orders = await query.execute();

  // Get total count
  let countQuery = db.selectFrom("orders").select((eb) => eb.fn.count("id").as("count"));

  if (userId) {
    countQuery = countQuery.where("user_id", "=", userId);
  }

  if (status) {
    countQuery = countQuery.where("status", "=", status);
  }

  if (paymentStatus) {
    countQuery = countQuery.where("payment_status", "=", paymentStatus);
  }

  const [{ count }] = await countQuery.execute();
  const totalOrders = Number(count);

  return {
    orders,
    pagination: {
      page,
      limit,
      total: totalOrders,
      totalPages: Math.ceil(totalOrders / limit),
    },
  };
}

/**
 * Get order by ID with items
 */
export async function getOrderById(orderId: string): Promise<any> {
  const order = await db
    .selectFrom("orders")
    .where("id", "=", orderId)
    .selectAll()
    .executeTakeFirst();

  if (!order) {
    throw new Error("Order not found");
  }

  const items = await db
    .selectFrom("order_items")
    .where("order_id", "=", orderId)
    .selectAll()
    .execute();

  return {
    ...order,
    items,
  };
}

/**
 * Update order status
 */
export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<any> {
  const validStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];

  if (!validStatuses.includes(status)) {
    throw new Error(`Invalid status. Must be one of: ${validStatuses.join(", ")}`);
  }

  const [order] = await db
    .updateTable("orders")
    .set({ status, updated_at: new Date() })
    .where("id", "=", orderId)
    .returning(["id", "order_number", "status", "updated_at"])
    .execute();

  if (!order) {
    throw new Error("Order not found");
  }

  return order;
}

/**
 * Update payment status
 */
export async function updatePaymentStatus(
  orderId: string,
  paymentStatus: string
): Promise<any> {
  const validStatuses = ["pending", "paid", "failed", "refunded"];

  if (!validStatuses.includes(paymentStatus)) {
    throw new Error(`Invalid payment status. Must be one of: ${validStatuses.join(", ")}`);
  }

  const [order] = await db
    .updateTable("orders")
    .set({ payment_status: paymentStatus, updated_at: new Date() })
    .where("id", "=", orderId)
    .returning(["id", "order_number", "payment_status", "updated_at"])
    .execute();

  if (!order) {
    throw new Error("Order not found");
  }

  return order;
}

/**
 * Cancel order
 */
export async function cancelOrder(orderId: string, userId?: string): Promise<any> {
  const order = await db
    .selectFrom("orders")
    .where("id", "=", orderId)
    .select(["id", "status", "user_id"])
    .executeTakeFirst();

  if (!order) {
    throw new Error("Order not found");
  }

  // Check if user owns the order (if userId provided)
  if (userId && order.user_id !== userId) {
    throw new Error("Unauthorized to cancel this order");
  }

  // Can only cancel pending or processing orders
  if (!["pending", "processing"].includes(order.status || "")) {
    throw new Error(`Cannot cancel order with status: ${order.status}`);
  }

  // Restore product stock
  const orderItems = await db
    .selectFrom("order_items")
    .where("order_id", "=", orderId)
    .select(["product_id", "quantity"])
    .execute();

  for (const item of orderItems) {
    if (item.product_id) {
      await db
        .updateTable("products")
        .set({
          stock_quantity: sql`stock_quantity + ${item.quantity}`,
        })
        .where("id", "=", item.product_id)
        .execute();
    }
  }

  // Update order status
  const [updatedOrder] = await db
    .updateTable("orders")
    .set({ status: "cancelled", updated_at: new Date() })
    .where("id", "=", orderId)
    .returning(["id", "order_number", "status", "updated_at"])
    .execute();

  return updatedOrder;
}

/**
 * Get order by order number
 */
export async function getOrderByNumber(orderNumber: string): Promise<any> {
  const order = await db
    .selectFrom("orders")
    .where("order_number", "=", orderNumber)
    .selectAll()
    .executeTakeFirst();

  if (!order) {
    throw new Error("Order not found");
  }

  const items = await db
    .selectFrom("order_items")
    .where("order_id", "=", order.id)
    .selectAll()
    .execute();

  return {
    ...order,
    items,
  };
}

