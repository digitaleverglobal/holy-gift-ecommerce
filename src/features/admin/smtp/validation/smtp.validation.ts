import { z } from "zod";

const createSMTPConfigSchema = z.object({
  host: z.string().min(1, "SMTP host is required"),
  port: z.number().int().positive().default(587),
  secure: z.boolean().default(false),
  auth: z.object({
    user: z.email("Auth user must be a valid email"),
    pass: z.string().min(1, "SMTP password is required"),
  }),
  fromName: z.string().min(1, "From name is required"),
  fromEmail: z.email("From email must be valid"),
  replyTo: z.email("Reply-to must be valid").optional(),
  isActive: z.boolean().default(true),
  createdBy: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId")
    .optional(),
});

const updateSMTPConfigSchema = createSMTPConfigSchema.partial();

export const SMTPValidation = {
  createSMTPConfigSchema,
  updateSMTPConfigSchema,
};
