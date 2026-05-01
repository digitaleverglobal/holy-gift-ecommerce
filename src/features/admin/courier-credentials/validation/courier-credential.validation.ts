import { z } from "zod";

const pathaoCredentialSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const steadfastCredentialSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

const redxCredentialSchema = z.object({
  phone: z.string().min(11, "Phone must be at least 11 digits").regex(/^8801\d{9}$/, "Phone must start with 8801"),
  password: z.string().min(1, "Password is required"),
});

const paperflyCredentialSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const courierCredentialSchema = z.discriminatedUnion("courier", [
  z.object({
    courier: z.literal("pathao"),
    credentials: pathaoCredentialSchema,
  }),
  z.object({
    courier: z.literal("steadfast"),
    credentials: steadfastCredentialSchema,
  }),
  z.object({
    courier: z.literal("redx"),
    credentials: redxCredentialSchema,
  }),
  z.object({
    courier: z.literal("paperfly"),
    credentials: paperflyCredentialSchema,
  }),
]);

const fraudCheckSchema = z.object({
  phone: z.string().min(10, "Phone number is required"),
});

export const CourierCredentialValidation = {
  pathaoCredentialSchema,
  steadfastCredentialSchema,
  redxCredentialSchema,
  paperflyCredentialSchema,
  courierCredentialSchema,
  fraudCheckSchema,
};
