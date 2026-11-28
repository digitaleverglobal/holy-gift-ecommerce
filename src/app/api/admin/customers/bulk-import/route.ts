import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";

import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";

// Validation schema for bulk import
const bulkImportSchema = z.object({
  customers: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1, "Name is required").max(100),
      phone: z
        .union([z.string(), z.number()])
        .transform((val) => String(val))
        .pipe(z.string().min(10, "Phone must be at least 10 digits").max(20)),
      email: z
        .string()
        .email("Invalid email format")
        .optional()
        .or(z.literal("")),
      address: z.string().optional().or(z.literal("")),
      district: z.string().optional().or(z.literal("")),
      thana: z.string().optional().or(z.literal("")),
      isRemoved: z.boolean(),
    })
  ),
});

interface ImportResult {
  success: boolean;
  created: number;
  skipped: number;
  failed: number;
  details: {
    created: Array<{ phone: string; name: string }>;
    skipped: Array<{ phone: string; name: string; reason: string }>;
    failed: Array<{ phone: string; name: string; error: string }>;
  };
}

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.SETTINGS.IMPORT, PERMISSIONS.SETTINGS.GENERAL]);
  if (denied) return denied;

  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = bulkImportSchema.parse(body);

    // Filter out removed customers
    const customersToProcess = validatedData.customers.filter(
      (customer) => !customer.isRemoved
    );

    if (customersToProcess.length === 0) {
      return Response.json(
        {
          success: false,
          message: "No valid customers to import",
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const result: ImportResult = {
      success: true,
      created: 0,
      skipped: 0,
      failed: 0,
      details: {
        created: [],
        skipped: [],
        failed: [],
      },
    };

    // Extract all phone numbers for batch checking
    const phoneNumbers = customersToProcess.map((c) => c.phone);

    // Check which phones already exist in the database
    const existingCustomers = await CustomerModel.find({
      phone: { $in: phoneNumbers },
    })
      .select("phone")
      .lean();

    const existingPhones = new Set(existingCustomers.map((c) => c.phone));

    // Process each customer
    for (const customer of customersToProcess) {
      try {
        // Normalize phone number - ensure it starts with +880
        let normalizedPhone = customer.phone.trim();

        // If doesn't start with +880, add it
        if (!normalizedPhone.startsWith("+880")) {
          // Remove any existing + or 0 prefix
          normalizedPhone = normalizedPhone.replace(/^\+?0*/, "");
          // Add +880 prefix
          normalizedPhone = `+880${normalizedPhone}`;
        }

        // Check if phone already exists
        if (existingPhones.has(normalizedPhone)) {
          result.skipped++;
          result.details.skipped.push({
            phone: normalizedPhone,
            name: customer.name,
            reason: "Phone number already exists",
          });
          continue;
        }

        // Check if email exists (if provided and not empty)
        if (customer.email && customer.email.trim() !== "") {
          const emailExists = await CustomerModel.findOne({
            email: customer.email,
          });
          if (emailExists) {
            result.skipped++;
            result.details.skipped.push({
              phone: normalizedPhone,
              name: customer.name,
              reason: `Email already exists (${customer.email})`,
            });
            continue;
          }
        }

        // Create new customer
        const newCustomerData: any = {
          name: customer.name,
          phone: normalizedPhone,
        };

        // Add optional fields if they exist and are not empty
        if (customer.email && customer.email.trim() !== "") {
          newCustomerData.email = customer.email;
        }
        if (customer.address && customer.address.trim() !== "") {
          newCustomerData.address = customer.address;
        }
        if (customer.district && customer.district.trim() !== "") {
          newCustomerData.district = customer.district;
        }
        // Note: 'thana' is not in the schema, so we skip it

        const newCustomer = new CustomerModel(newCustomerData);
        await newCustomer.save();

        result.created++;
        result.details.created.push({
          phone: normalizedPhone,
          name: customer.name,
        });

        // Add to existing phones set to prevent duplicates within the same batch
        existingPhones.add(normalizedPhone);
      } catch (error: any) {
        result.failed++;
        result.details.failed.push({
          phone: customer.phone,
          name: customer.name,
          error: error.message || "Unknown error occurred",
        });
      }
    }

    // Prepare response message
    let message = "";
    if (result.created > 0) {
      message += `Successfully created ${result.created} customer(s). `;
    }
    if (result.skipped > 0) {
      message += `Skipped ${result.skipped} existing customer(s). `;
    }
    if (result.failed > 0) {
      message += `Failed to create ${result.failed} customer(s). `;
    }

    return createSuccessResponse({
      ...result,
      message: message.trim(),
    });
  } catch (error) {
    console.error("Error in bulk import:", error);

    if (error instanceof z.ZodError) {
      return Response.json(
        {
          success: false,
          message: "Validation error",
          errors: error.issues,
        },
        { status: 400 }
      );
    }

    return handleApiError(error);
  }
}
