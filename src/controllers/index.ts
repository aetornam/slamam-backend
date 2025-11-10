import { handleUserRequest, loginUserController } from "./UserController";
import { logoutController } from "./UserController";
import {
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
} from "./ProductController";
import {
  createServiceController,
  getAllServicesController,
  getServiceByIdController,
  getServiceBySlugController,
  updateServiceController,
  deleteServiceController,
  checkServiceAvailabilityController,
  uploadServiceImageController,
} from "./ServiceController";
import {
  getUserCartController,
  addToCartController,
  updateCartItemController,
  removeFromCartController,
  clearCartController,
  getCartItemCountController,
  validateCartController,
} from "./CartController";
import {
  createBookingController,
  getUserBookingsController,
  getAllBookingsController,
  getBookingByIdController,
  updateBookingStatusController,
  cancelBookingController,
} from "./BookingController";
import OrderController from "./OrderController";
import PaymentController from "./PaymentController";
import {
  createSlideController,
  getSlidesController,
  updateSlideController,
  deleteSlideController,
} from './SlideController';

export {
  // User controllers
  logoutController,
  loginUserController,
  handleUserRequest,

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
  // Slides (hero)
  createSlideController,
  getSlidesController,
  updateSlideController,
  deleteSlideController,
};
