import { z } from "zod";

export const userSchema = z.object({
  fullName: z
    .string()
    .min(1, "Full name is required.")
    .max(100, "Full name must be at most 100 characters."),
  email: z
    .string()
    .email("Invalid email format.")
    .max(100, "Email must be at most 100 characters."),
  phone: z
    .string()
    .min(5, "Phone number must be at least 5 digits.")
    .max(20, "Phone number must be at most 20 digits."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  role: z.enum(["admin", "user"]).default("user"),

  emailVerified: z.enum(["yes", "no"]).optional().default("no"),
  phoneVerified: z.enum(["yes", "no"]).optional().default("no"),

  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email("Invalid email format.")
    .max(100, "Email must be at most 100 characters."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

// ========================================
// PRODUCT SCHEMAS
// ========================================
export const productSchema = z.object({
  name: z.string().min(1, "Product name is required").max(200),
  slug: z.string().min(1, "Slug is required").max(200),
  description: z.string().optional(),
  shortDescription: z.string().max(500).optional(),
  price: z.number().positive("Price must be positive"),
  comparePrice: z.number().positive().optional(),
  costPrice: z.number().positive().optional(),
  stockQuantity: z.number().int().min(0).default(0),
  sku: z.string().max(100).optional(),
  categoryId: z.string().uuid().optional(),
  subcategoryId: z.string().max(100).optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  tags: z.array(z.string()).optional(),
  metaTitle: z.string().max(200).optional(),
  metaDescription: z.string().max(500).optional(),
});

export const updateProductSchema = productSchema.partial();

// ========================================
// SERVICE SCHEMAS
// ========================================
export const serviceSchema = z.object({
  name: z.string().min(1, "Service name is required").max(200),
  slug: z.string().min(1, "Slug is required").max(200),
  description: z.string().optional(),
  shortDescription: z.string().max(500).optional(),
  price: z.number().positive("Price must be positive"),
  durationMinutes: z.number().int().positive().optional(),
  categoryId: z.string().uuid().optional(),
  imageUrl: z.string().url().optional(),
  isActive: z.boolean().default(true),
  maxBookingsPerDay: z.number().int().positive().default(10),
  requiresApproval: z.boolean().default(true),
});

export const updateServiceSchema = serviceSchema.partial();

// ========================================
// BOOKING SCHEMAS
// ========================================
export const bookingSchema = z.object({
  serviceId: z.string().uuid("Invalid service ID"),
  bookingDate: z.string().or(z.date()),
  bookingTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format"),
  customerName: z.string().min(1, "Customer name is required").max(100),
  customerEmail: z.string().email("Invalid email format").max(100),
  customerPhone: z.string().min(5).max(20),
  notes: z.string().optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
  adminNotes: z.string().optional(),
});

// ========================================
// CART SCHEMAS
// ========================================
export const addToCartSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z.number().int().positive("Quantity must be positive").default(1),
});

export const updateCartSchema = z.object({
  quantity: z.number().int().positive("Quantity must be positive"),
});

// ========================================
// ORDER SCHEMAS
// ========================================
export const createOrderSchema = z.object({
  customerName: z.string().min(1).max(100),
  customerEmail: z.string().email().max(100),
  customerPhone: z.string().min(5).max(20),
  shippingAddress: z.string().optional(),
  notes: z.string().optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["pending", "processing", "shipped", "delivered", "cancelled"]),
});

// ========================================
// TESTIMONIAL SCHEMAS
// ========================================
export const testimonialSchema = z.object({
  customerName: z.string().min(1).max(100),
  customerEmail: z.string().email().max(100).optional(),
  content: z.string().min(10, "Testimonial must be at least 10 characters"),
  rating: z.number().int().min(1).max(5),
});

export const updateTestimonialStatusSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
  isFeatured: z.boolean().optional(),
});
