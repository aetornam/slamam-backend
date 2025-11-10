import { db } from "../db/db";
import { userSchema, loginSchema } from "../validation/schema";
import {
  generateToken,
  hashPassword,
  comparePassword,
  omitPassword,
} from "../utils/authUtils";
import { JwtPayload, UserRecord, UserRole } from "../types/type";
import { v4 as uuidv4 } from "uuid";
// ✅ Register User
export const registerUser = async (userData: {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  role?: "admin" | "user";
}) => {
  const validated = userSchema.parse(userData);

  const existingUser = await db
    .selectFrom("users")
    .where("email", "=", validated.email)
    .where("phone", "=", validated.phone)
    .select(["email", "phone"])
    .limit(1)
    .execute();

  if (existingUser.length > 0) {
    if (existingUser[0].email === validated.email) {
      throw new Error("Email is already in use.");
    }
    if (existingUser[0].phone === validated.phone) {
      throw new Error("Phone number is already in use.");
    }
  }

  const hashedPassword = await hashPassword(validated.password);

  const generatedId = uuidv4(); // ✅ Generate UUID manually

  const [insertedUser] = await db
    .insertInto("users")
    .values({
      id: generatedId, // ✅ Use generated ID
      full_name: validated.fullName,
      email: validated.email,
      phone: validated.phone,
      password_hash: hashedPassword,
      role: validated.role || "user",
    })
    .returning(["id", "full_name", "email", "phone", "role", "created_at"])
    .execute();

  if (!insertedUser) {
    throw new Error("Failed to create new user.");
  }
console.log(insertedUser)
  const safeUser = omitPassword(insertedUser);

  const accessToken = generateToken(safeUser.id, safeUser.role as UserRole);

  return { user: safeUser, accessToken };
};

// ✅ Login User
export const loginUser = async (email: string, password: string) => {
  loginSchema.parse({ email, password });

  const userData = await db
    .selectFrom("users")
    .where("email", "=", email)
    .select([
      "id",
      "full_name",
      "password_hash",
      "role",
      "email_verified",
      "phone",
      "phone_verified",
      "created_at",
      "updated_at",
    ])
    .limit(1)
    .execute();

  if (userData.length === 0) throw new Error("User not found.");

  // Transform database result to match UserRecord interface
  const userRecord = userData[0];

  const transformedUser: UserRecord = {
    id: userRecord.id,  // Keep as a string (UUID)
    fullName: userRecord.full_name,
    email: email,
    phone: userRecord.phone,
    passwordHash: userRecord.password_hash,
    emailVerified: userRecord.email_verified === "yes" ? "yes" : "no",
    phoneVerified: userRecord.phone_verified === "yes" ? "yes" : "no",
    role: userRecord.role as UserRole,
    createdAt: userRecord.created_at,
    updatedAt: userRecord.updated_at,
  };

  const isPasswordValid = await comparePassword(
    password,
    transformedUser.passwordHash
  );
  if (!isPasswordValid) throw new Error("Invalid credentials.");

  const safeUser = omitPassword(transformedUser); // Ensure sensitive data is omitted
  const accessToken = generateToken(transformedUser.id, transformedUser.role);

  return { user: safeUser, accessToken };
};

// ✅ Get User by ID
export const getUserById = async (requester: JwtPayload, id: string) => {
  // If requester is not admin and requesting someone else's data — deny
  if (requester.role !== "admin" && requester.id !== id) {
    throw new Error("Unauthorized access.");
  }

  const userData = await db
    .selectFrom("users")
    .where("id", "=", id.toString())
    .select([
      "id",
      "full_name",
      "email",
      "phone",
      "role",
      "email_verified",
      "phone_verified",
      "created_at",
      "updated_at",
    ])
    .limit(1)
    .execute();

  if (userData.length === 0) throw new Error("User not found");

  const userRecord = userData[0];

  // Transform userData to match the UserRecord interface
  const transformedUser: UserRecord = {
    id: userRecord.id, 
    fullName: userRecord.full_name,
    email: userRecord.email,
    phone: userRecord.phone,
    passwordHash: "", // Password hash should not be returned, leave empty or omit
    emailVerified: userRecord.email_verified === "yes" ? "yes" : "no", // Mapping string values
    phoneVerified: userRecord.phone_verified === "yes" ? "yes" : "no", // Mapping string values
    role: userRecord.role as UserRole, // Ensure role is of the correct type
    createdAt: userRecord.created_at, // Using the timestamp as is, assuming it's valid
    updatedAt: userRecord.updated_at, // Using the timestamp as is, assuming it's valid
  };

  return omitPassword(transformedUser); // Omit password before returning
};

// ✅ Delete User by ID
export const deleteUserById = async (id: string) => {
  await db.deleteFrom("users").where("id", "=", id.toString()).execute();

  return { deletedId: id };
};

// ✅ Get All Users
export const getAllUsers = async (
  requester: JwtPayload,
  page: number = 1,
  limit: number = 10
) => {
  if (requester.role !== "admin") {
    throw new Error("Access denied. Admins only.");
  }

  const offset = (page - 1) * limit;

  const [userData, totalUsers] = await Promise.all([
    db
      .selectFrom("users")
      .limit(limit)
      .offset(offset)
      .orderBy("created_at", "desc")
      .select(["id", "full_name", "email", "phone", "role", "created_at"])
      .execute(),
    db
      .selectFrom("users")
      .select([db.fn.count("id").as("count")]) // Count by "id" column
      .execute(),
  ]);

  return {
    total: totalUsers[0]?.count ?? 0, // Access the count and default to 0 if not found
    page,
    perPage: limit,
    users: userData.map(omitPassword),
  };
};

// ✅ Update User
export const updateUserById = async (
  userId: string,
  updateData: Partial<{
    fullName: string;
    email: string;
    phone: string;
    role: "admin" | "user";
  }>
) => {
  const filteredUpdateData = Object.fromEntries(
    Object.entries(updateData).filter(([_, value]) => value !== undefined)
  );

  if (Object.keys(filteredUpdateData).length === 0) {
    throw new Error("No valid fields provided for update.");
  }

  const [updatedUser] = await db
    .updateTable("users")
    .set(filteredUpdateData)
    .where("id", "=", userId.toString())
    .returning(["id", "full_name", "email", "phone", "role", "created_at"])
    .execute();

  if (!updatedUser) throw new Error("User not found or update failed.");

  return { updatedUser: omitPassword(updatedUser) };
};

// ✅ Logout User
export const logoutUser = async (email: string) => {
  // Best-effort logout implementation:
  // - If the app stored session/refresh tokens in a `sessions` (or similar) table, remove them.
  // - If no server-side sessions are used (stateless JWT), this becomes a no-op and logout is handled client-side.
  try {
  // Attempt to remove any server-side session entries for this user (if table exists).
  // Cast to any to avoid Kysely compile-time TableReference checks for optional tables.
  await (db as any).deleteFrom("sessions").where("email", "=", email).execute();
  } catch (error) {
    // Ignore errors (table might not exist) — JWTs are likely stateless here.
    // Optionally log the error for debugging.
    // console.warn('logoutUser: sessions table not present or delete failed', error);
  }

  return { success: true };
};
