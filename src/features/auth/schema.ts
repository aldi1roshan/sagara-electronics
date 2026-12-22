import { z } from "zod";

export const passwordField = z.string().min(10, "passwordLength").max(72, "tooLong");
export const loginSchema = z.object({
  email: z.string().trim().min(1, "required").pipe(z.email("email")),
  password: z.string().min(1, "required").max(200, "tooLong"),
});
export const forgotSchema = loginSchema.pick({ email: true });
export const resetSchema = z.object({ password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "passwordMatch" });
