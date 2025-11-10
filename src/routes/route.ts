import express from "express";
import {
  // User controllers
  handleUserRequest,
  loginUserController,
  logoutController,
  // Product controllers
  createProductController,
  getAllProductsController,
  getProductByIdController,
  getProductBySlugController,
  updateProductController,
  deleteProductController,
  uploadProductMediaController,
  getProductMediaController,
  deleteProductMediaController,
  setPrimaryImageController,
  updateMediaDisplayOrderController,
  // Service controllers
  createServiceController,
  getAllServicesController,
  getServiceByIdController,
  getServiceBySlugController,
  updateServiceController,
  deleteServiceController,
  checkServiceAvailabilityController,
  uploadServiceImageController,
  // Cart controllers
  getUserCartController,
  addToCartController,
  updateCartItemController,
  removeFromCartController,
  clearCartController,
  getCartItemCountController,
  validateCartController,
  // Booking controllers
  createBookingController,
  getUserBookingsController,
  getAllBookingsController,
  getBookingByIdController,
  updateBookingStatusController,
  cancelBookingController,
  // Order & Payment controllers
  OrderController,
  PaymentController,
  // Slides controllers
  createSlideController,
  getSlidesController,
  updateSlideController,
  deleteSlideController,
} from "../controllers";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
// Note: upload middleware removed. Frontend will provide image URLs instead of file uploads.

const router = express.Router();

// ========================================
// PUBLIC ROUTES (No Auth Required)
// ========================================
router.post("/login", loginUserController);
router.post("/logout", logoutController);
router.post("/users/register", handleUserRequest);

// Product routes (Public)
router.get("/products", getAllProductsController);
router.get("/products/slug/:slug", getProductBySlugController);
router.get("/products/:id", getProductByIdController);
router.get("/products/:id/media", getProductMediaController);

// Service routes (Public)
router.get("/services", getAllServicesController);
router.get("/services/slug/:slug", getServiceBySlugController);
router.get("/services/:id", getServiceByIdController);
router.get("/services/:id/availability", checkServiceAvailabilityController);

// Slides (public)
router.get('/slides', getSlidesController);

// Booking routes (Public - guests can book)
router.post("/bookings", createBookingController);

// ========================================
// AUTHENTICATED ROUTES
// ========================================
// User routes
router.post("/users", authMiddleware, handleUserRequest);

// Cart routes (Authenticated users only)
router.get("/cart", authMiddleware, getUserCartController);
router.get("/cart/count", authMiddleware, getCartItemCountController);
router.post("/cart", authMiddleware, addToCartController);
router.put("/cart/:cartItemId", authMiddleware, updateCartItemController);
router.delete("/cart/:cartItemId", authMiddleware, removeFromCartController);
router.delete("/cart", authMiddleware, clearCartController);
router.get("/cart/validate", authMiddleware, validateCartController);

// Booking routes (Authenticated users)
router.get("/bookings/my-bookings", authMiddleware, getUserBookingsController);
router.get("/bookings/:id", authMiddleware, getBookingByIdController);
router.put("/bookings/:id/cancel", authMiddleware, cancelBookingController);

// ========================================
// ADMIN ROUTES
// ========================================
// Product management (Admin only)
// Allow uploading files during product creation (optional). Uses multer middleware to accept up to 10 files in the "files" field.
router.post("/products", authMiddleware, adminMiddleware, createProductController);
router.put("/products/:id", authMiddleware, adminMiddleware, updateProductController);
router.delete("/products/:id", authMiddleware, adminMiddleware, deleteProductController);

// Slides management (Admin only)
router.post('/slides', authMiddleware, adminMiddleware, createSlideController);
router.put('/slides/:id', authMiddleware, adminMiddleware, updateSlideController);
router.delete('/slides/:id', authMiddleware, adminMiddleware, deleteSlideController);

// Product media management (Admin only)
router.post(
  "/products/:id/media",
  authMiddleware,
  adminMiddleware,
  uploadProductMediaController
);
router.delete(
  "/products/media/:mediaId",
  authMiddleware,
  adminMiddleware,
  deleteProductMediaController
);
router.put(
  "/products/media/:mediaId/primary",
  authMiddleware,
  adminMiddleware,
  setPrimaryImageController
);
router.put(
  "/products/media/:mediaId/order",
  authMiddleware,
  adminMiddleware,
  updateMediaDisplayOrderController
);

// Service management (Admin only)
router.post("/services", authMiddleware, adminMiddleware, createServiceController);
router.put("/services/:id", authMiddleware, adminMiddleware, updateServiceController);
router.delete("/services/:id", authMiddleware, adminMiddleware, deleteServiceController);
router.post(
  "/services/:id/image",
  authMiddleware,
  adminMiddleware,
  uploadServiceImageController
);

// Booking management (Admin only)
router.get("/admin/bookings", authMiddleware, adminMiddleware, getAllBookingsController);
router.put("/admin/bookings/:id/status", authMiddleware, adminMiddleware, updateBookingStatusController);

// ========================================
// ORDER ROUTES
// ========================================

// Create order from cart (Authenticated users)
router.post("/orders", authMiddleware, (req, res) => OrderController.createOrder(req, res));

// Get orders (Authenticated users get their orders, Admin gets all)
router.get("/orders", authMiddleware, (req, res) => OrderController.getOrders(req, res));

// Get order by ID (Authenticated users)
router.get("/orders/:id", authMiddleware, (req, res) => OrderController.getOrderById(req, res));

// Update order status (Admin only)
router.put("/orders/:id/status", authMiddleware, adminMiddleware, (req, res) => OrderController.updateOrderStatus(req, res));

// Cancel order (Authenticated users can cancel their own, Admin can cancel any)
router.put("/orders/:id/cancel", authMiddleware, (req, res) => OrderController.cancelOrder(req, res));

// Generate receipt (Authenticated users)
router.post("/orders/:id/receipt", authMiddleware, (req, res) => OrderController.generateReceipt(req, res));

// Get receipt (Authenticated users)
router.get("/orders/:id/receipt", authMiddleware, (req, res) => OrderController.getReceipt(req, res));

// ========================================
// PAYMENT ROUTES
// ========================================

// Initialize payment (Authenticated users)
router.post("/payments/initialize", authMiddleware, (req, res) => PaymentController.initializePayment(req, res));

// Verify payment (Authenticated users)
router.get("/payments/verify/:reference", authMiddleware, (req, res) => PaymentController.verifyPayment(req, res));

// Get payment by order ID (Authenticated users)
router.get("/payments/order/:orderId", authMiddleware, (req, res) => PaymentController.getPaymentByOrderId(req, res));

// Paystack webhook (Public - no auth)
router.post("/payments/webhook/paystack", async (req, res) => {
  await PaymentController.paystackWebhook(req, res);
});

export default router;
