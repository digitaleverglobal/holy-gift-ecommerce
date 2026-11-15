import { z } from "zod";

// The official issue-token API needs the client id/secret and the merchant
// email/password, so username/password stay required
const pathaoCredentialSchema = z
  .object({
    username: z.string().trim().min(1, "Username is required"),
    password: z.string().min(1, "Password is required"),
    clientId: z.string().trim().min(1).optional(),
    clientSecret: z.string().trim().min(1).optional(),
  })
  .refine((c) => !!c.clientId === !!c.clientSecret, {
    message: "Enter both the Pathao client ID and client secret",
    path: ["clientSecret"],
  });

// API keys are what Steadfast's fraud check needs; email/password is the
// older merchant-panel login, still accepted as a fallback
const steadfastCredentialSchema = z
  .object({
    apiKey: z.string().trim().min(1).optional(),
    secretKey: z.string().trim().min(1).optional(),
    authToken: z.string().trim().min(1).optional(),
    email: z.string().trim().email("Valid email is required").optional(),
    password: z.string().min(1).optional(),
  })
  .refine(
    (c) => (c.apiKey && c.secretKey) || (c.email && c.password),
    { message: "Enter the Steadfast API key and secret key" },
  );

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
