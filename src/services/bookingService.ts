import { db } from "../db/db";
import { bookingSchema } from "../validation/schema";
import { v4 as uuidv4 } from "uuid";
import { checkServiceAvailability } from "./serviceService";

// ========================================
// CREATE BOOKING
// ========================================
export const createBooking = async (
  userId: string | null,
  bookingData: {
    serviceId: string;
    bookingDate: string | Date;
    bookingTime: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes?: string;
  }
) => {
  // Validate input
  const validated = bookingSchema.parse(bookingData);

  // Check if service exists
  const service = await db
    .selectFrom("services")
    .where("id", "=", validated.serviceId)
    .select(["id", "name", "is_active", "max_bookings_per_day", "requires_approval"])
    .limit(1)
    .execute();

  if (service.length === 0) {
    throw new Error("Service not found");
  }

  if (!service[0].is_active) {
    throw new Error("Service is not available for booking");
  }

  // Convert date to string if it's a Date object
  const bookingDateStr = typeof validated.bookingDate === 'string' 
    ? validated.bookingDate 
    : validated.bookingDate.toISOString().split('T')[0];

  // Check availability
  const availability = await checkServiceAvailability(
    validated.serviceId,
    bookingDateStr
  );

  if (!availability.available) {
    throw new Error(
      `No available slots for this date. Maximum ${service[0].max_bookings_per_day} bookings per day.`
    );
  }

  const bookingId = uuidv4();

  // Determine initial status
  const initialStatus = service[0].requires_approval ? "pending" : "confirmed";

  // Create booking
  const [booking] = await db
    .insertInto("bookings")
    .values({
      id: bookingId,
      user_id: userId,
      service_id: validated.serviceId,
      booking_date: bookingDateStr,
      booking_time: validated.bookingTime,
      customer_name: validated.customerName,
      customer_email: validated.customerEmail,
      customer_phone: validated.customerPhone,
      notes: validated.notes || null,
      status: initialStatus,
    })
    .returningAll()
    .execute();

  return booking;
};

// ========================================
// GET USER BOOKINGS
// ========================================
export const getUserBookings = async (
  userId: string,
  params?: {
    status?: "pending" | "confirmed" | "completed" | "cancelled";
    page?: number;
    limit?: number;
  }
) => {
  const page = params?.page || 1;
  const limit = params?.limit || 20;
  const offset = (page - 1) * limit;

  let query = db
    .selectFrom("bookings")
    .innerJoin("services", "bookings.service_id", "services.id")
    .where("bookings.user_id", "=", userId);

  if (params?.status) {
    query = query.where("bookings.status", "=", params.status);
  }

  const [bookings, totalCount] = await Promise.all([
    query
      .select([
        "bookings.id",
        "bookings.booking_date",
        "bookings.booking_time",
        "bookings.status",
        "bookings.customer_name",
        "bookings.customer_email",
        "bookings.customer_phone",
        "bookings.notes",
        "bookings.admin_notes",
        "bookings.created_at",
        "services.name as service_name",
        "services.price as service_price",
        "services.duration_minutes",
        "services.image_url as service_image",
      ])
      .orderBy("bookings.booking_date", "desc")
      .orderBy("bookings.booking_time", "desc")
      .limit(limit)
      .offset(offset)
      .execute(),
    query
      .select((eb) => eb.fn.count("bookings.id").as("count"))
      .execute(),
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total: Number(totalCount[0]?.count || 0),
      totalPages: Math.ceil(Number(totalCount[0]?.count || 0) / limit),
    },
  };
};

// ========================================
// GET ALL BOOKINGS (Admin)
// ========================================
export const getAllBookings = async (params?: {
  status?: "pending" | "confirmed" | "completed" | "cancelled";
  serviceId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}) => {
  const page = params?.page || 1;
  const limit = params?.limit || 20;
  const offset = (page - 1) * limit;

  let query = db
    .selectFrom("bookings")
    .innerJoin("services", "bookings.service_id", "services.id");

  if (params?.status) {
    query = query.where("bookings.status", "=", params.status);
  }

  if (params?.serviceId) {
    query = query.where("bookings.service_id", "=", params.serviceId);
  }

  if (params?.startDate) {
    query = query.where("bookings.booking_date", ">=", params.startDate as any);
  }

  if (params?.endDate) {
    query = query.where("bookings.booking_date", "<=", params.endDate as any);
  }

  const [bookings, totalCount] = await Promise.all([
    query
      .select([
        "bookings.id",
        "bookings.user_id",
        "bookings.booking_date",
        "bookings.booking_time",
        "bookings.status",
        "bookings.customer_name",
        "bookings.customer_email",
        "bookings.customer_phone",
        "bookings.notes",
        "bookings.admin_notes",
        "bookings.created_at",
        "services.name as service_name",
        "services.price as service_price",
        "services.duration_minutes",
      ])
      .orderBy("bookings.booking_date", "desc")
      .orderBy("bookings.booking_time", "desc")
      .limit(limit)
      .offset(offset)
      .execute(),
    query
      .select((eb) => eb.fn.count("bookings.id").as("count"))
      .execute(),
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total: Number(totalCount[0]?.count || 0),
      totalPages: Math.ceil(Number(totalCount[0]?.count || 0) / limit),
    },
  };
};

// ========================================
// GET BOOKING BY ID
// ========================================
export const getBookingById = async (bookingId: string) => {
  const booking = await db
    .selectFrom("bookings")
    .innerJoin("services", "bookings.service_id", "services.id")
    .where("bookings.id", "=", bookingId)
    .select([
      "bookings.id",
      "bookings.user_id",
      "bookings.booking_date",
      "bookings.booking_time",
      "bookings.status",
      "bookings.customer_name",
      "bookings.customer_email",
      "bookings.customer_phone",
      "bookings.notes",
      "bookings.admin_notes",
      "bookings.created_at",
      "bookings.updated_at",
      "services.id as service_id",
      "services.name as service_name",
      "services.description as service_description",
      "services.price as service_price",
      "services.duration_minutes",
      "services.image_url as service_image",
    ])
    .limit(1)
    .execute();

  if (booking.length === 0) {
    throw new Error("Booking not found");
  }

  return booking[0];
};

// ========================================
// UPDATE BOOKING STATUS (Admin)
// ========================================
export const updateBookingStatus = async (
  bookingId: string,
  status: "pending" | "confirmed" | "completed" | "cancelled",
  adminNotes?: string
) => {
  const existingBooking = await db
    .selectFrom("bookings")
    .where("id", "=", bookingId)
    .select("id")
    .limit(1)
    .execute();

  if (existingBooking.length === 0) {
    throw new Error("Booking not found");
  }

  const updateData: any = {
    status,
    updated_at: new Date(),
  };

  if (adminNotes) {
    updateData.admin_notes = adminNotes;
  }

  const [updatedBooking] = await db
    .updateTable("bookings")
    .set(updateData)
    .where("id", "=", bookingId)
    .returningAll()
    .execute();

  return updatedBooking;
};

// ========================================
// CANCEL BOOKING (User)
// ========================================
export const cancelBooking = async (bookingId: string, userId: string) => {
  const booking = await db
    .selectFrom("bookings")
    .where("id", "=", bookingId)
    .where("user_id", "=", userId)
    .select(["id", "status"])
    .limit(1)
    .execute();

  if (booking.length === 0) {
    throw new Error("Booking not found");
  }

  if (booking[0].status === "completed") {
    throw new Error("Cannot cancel a completed booking");
  }

  if (booking[0].status === "cancelled") {
    throw new Error("Booking is already cancelled");
  }

  const [updatedBooking] = await db
    .updateTable("bookings")
    .set({ status: "cancelled", updated_at: new Date() })
    .where("id", "=", bookingId)
    .returningAll()
    .execute();

  return updatedBooking;
};

