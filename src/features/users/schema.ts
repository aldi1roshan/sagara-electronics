import { z } from "zod";
import { passwordField } from "@/features/auth/schema";

export const ROLES = ["ADMIN", "SALES"] as const;
const fullName = z.string().trim().min(1, "required").min(2, "tooShort").max(120, "tooLong");
const phone = z.string().trim().refine((v) => v === "" || /^\+?[0-9][0-9 ()-]{6,22}[0-9]$/.test(v), "phone");

export const createUserSchema = z.object({
  fullName, phone, email: z.string().trim().toLowerCase().min(1, "required").pipe(z.email("email")), role: z.enum(ROLES), password: passwordField,
});
export const updateUserSchema = z.object({ fullName, phone, role: z.enum(ROLES), isActive: z.boolean() });
