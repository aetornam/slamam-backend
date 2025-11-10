import { db } from "../db/db";
import { serviceSchema, updateServiceSchema } from "../validation/schema";
import { v4 as uuidv4 } from "uuid";
import { sql } from "kysely";

// ========================================
// CREATE SERVICE
// ========================================
export const createService = async (serviceData: {
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  price: number;
  durationMinutes?: number;
  categoryId?: string;
  imageUrl?: string;
  isActive?: boolean;
  maxBookingsPerDay?: number;
  requiresApproval?: boolean;
}) => {
  // Validate input
  const validated = serviceSchema.parse(serviceData);

  // Check if slug already exists
  const existingService = await db
    .selectFrom("services")
    .where("slug", "=", validated.slug)
    .select("id")
    .limit(1)
    .execute();

  if (existingService.length > 0) {
    throw new Error("Service with this slug already exists");
  }

  const serviceId = uuidv4();

  // Insert service
  const [service] = await db
    .insertInto("services")
    .values({
      id: serviceId,
      name: validated.name,
      slug: validated.slug,
      description: validated.description || null,
      short_description: validated.shortDescription || null,
      price: validated.price.toString(),
      duration_minutes: validated.durationMinutes || null,
      category_id: validated.categoryId || null,
      image_url: validated.imageUrl || null,
      is_active: validated.isActive !== undefined ? validated.isActive : true,
      max_bookings_per_day: validated.maxBookingsPerDay || 10,
      requires_approval: validated.requiresApproval !== undefined ? validated.requiresApproval : true,
    })
    .returningAll()
    .execute();

  return service;
};

// ========================================
// GET ALL SERVICES
// ========================================
export const getAllServices = async (params: {
  page?: number;
  limit?: number;
  categoryId?: string;
  isActive?: boolean;
  search?: string;
}) => {
  const page = params.page || 1;
  const limit = params.limit || 20;
  const offset = (page - 1) * limit;

  let query = db.selectFrom("services");

  // Apply filters
  if (params.categoryId) {
    query = query.where("category_id", "=", params.categoryId);
  }

  if (params.isActive !== undefined) {
    query = query.where("is_active", "=", params.isActive);
  }

  if (params.search) {
    query = query.where((eb) =>
      eb.or([
        eb("name", "ilike", `%${params.search}%`),
        eb("description", "ilike", `%${params.search}%`),
      ])
    );
  }

  // Get services with pagination
  const [services, totalCount] = await Promise.all([
    query
      .selectAll()
      .orderBy("created_at", "desc")
      .limit(limit)
      .offset(offset)
      .execute(),
    query
      .select((eb) => eb.fn.count("id").as("count"))
      .execute(),
  ]);

  return {
    services,
    pagination: {
      page,
      limit,
      total: Number(totalCount[0]?.count || 0),
      totalPages: Math.ceil(Number(totalCount[0]?.count || 0) / limit),
    },
  };
};

// ========================================
// GET SERVICE BY ID
// ========================================
export const getServiceById = async (id: string) => {
  const service = await db
    .selectFrom("services")
    .where("id", "=", id)
    .selectAll()
    .limit(1)
    .execute();

  if (service.length === 0) {
    throw new Error("Service not found");
  }

  return service[0];
};

// ========================================
// GET SERVICE BY SLUG
// ========================================
export const getServiceBySlug = async (slug: string) => {
  const service = await db
    .selectFrom("services")
    .where("slug", "=", slug)
    .selectAll()
    .limit(1)
    .execute();

  if (service.length === 0) {
    throw new Error("Service not found");
  }

  return service[0];
};

// ========================================
// UPDATE SERVICE
// ========================================
export const updateService = async (
  id: string,
  updateData: Partial<{
    name: string;
    slug: string;
    description: string;
    shortDescription: string;
    price: number;
    durationMinutes: number;
    categoryId: string;
    imageUrl: string;
    isActive: boolean;
    maxBookingsPerDay: number;
    requiresApproval: boolean;
  }>
) => {
  // Validate input
  const validated = updateServiceSchema.parse(updateData);

  // Check if service exists
  const existingService = await db
    .selectFrom("services")
    .where("id", "=", id)
    .select("id")
    .limit(1)
    .execute();

  if (existingService.length === 0) {
    throw new Error("Service not found");
  }

  // If slug is being updated, check if it's unique
  if (validated.slug) {
    const slugExists = await db
      .selectFrom("services")
      .where("slug", "=", validated.slug)
      .where("id", "!=", id)
      .select("id")
      .limit(1)
      .execute();

    if (slugExists.length > 0) {
      throw new Error("Service with this slug already exists");
    }
  }

  // Build update object
  const updateObj: any = {};
  if (validated.name) updateObj.name = validated.name;
  if (validated.slug) updateObj.slug = validated.slug;
  if (validated.description !== undefined) updateObj.description = validated.description;
  if (validated.shortDescription !== undefined) updateObj.short_description = validated.shortDescription;
  if (validated.price) updateObj.price = validated.price.toString();
  if (validated.durationMinutes !== undefined) updateObj.duration_minutes = validated.durationMinutes;
  if (validated.categoryId !== undefined) updateObj.category_id = validated.categoryId;
  if (validated.imageUrl !== undefined) updateObj.image_url = validated.imageUrl;
  if (validated.isActive !== undefined) updateObj.is_active = validated.isActive;
  if (validated.maxBookingsPerDay !== undefined) updateObj.max_bookings_per_day = validated.maxBookingsPerDay;
  if (validated.requiresApproval !== undefined) updateObj.requires_approval = validated.requiresApproval;

  updateObj.updated_at = new Date();

  // Update service
  const [updatedService] = await db
    .updateTable("services")
    .set(updateObj)
    .where("id", "=", id)
    .returningAll()
    .execute();

  return updatedService;
};

// ========================================
// DELETE SERVICE
// ========================================
export const deleteService = async (id: string) => {
  // Check if service exists
  const existingService = await db
    .selectFrom("services")
    .where("id", "=", id)
    .select("id")
    .limit(1)
    .execute();

  if (existingService.length === 0) {
    throw new Error("Service not found");
  }

  // Check if service has bookings
  const bookings = await db
    .selectFrom("bookings")
    .where("service_id", "=", id)
    .select("id")
    .limit(1)
    .execute();

  if (bookings.length > 0) {
    throw new Error("Cannot delete service with existing bookings. Please deactivate instead.");
  }

  // Delete service
  await db.deleteFrom("services").where("id", "=", id).execute();

  return { message: "Service deleted successfully" };
};

// ========================================
// CHECK SERVICE AVAILABILITY
// ========================================
export const checkServiceAvailability = async (
  serviceId: string,
  date: string
) => {
  // Get service
  const service = await getServiceById(serviceId);

  // Count bookings for the date
  const bookings = await db
    .selectFrom("bookings")
    .where("service_id", "=", serviceId)
    .where("booking_date", "=", date as any)
    .where("status", "!=", "cancelled")
    .select((eb) => eb.fn.count("id").as("count"))
    .execute();

  const bookingCount = Number(bookings[0]?.count || 0);
  const maxBookings = service.max_bookings_per_day || 10;
  const available = bookingCount < maxBookings;

  return {
    available,
    bookingCount,
    maxBookings,
    remainingSlots: maxBookings - bookingCount,
  };
};

