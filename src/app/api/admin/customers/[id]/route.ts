import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import handleZodError from "@/utils/handleZodError";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema for customer update
const updateCustomerSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z.string().min(10).max(20).optional(),
  alternative_phone: z.string().min(10).max(20).optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().min(1).max(500).optional(),
  district: z.string().min(1).max(100).optional(),
  customer_tag: z.string().nullable().optional(),
  notes: z.string().max(1000).optional(),
  status: z.enum(["active", "inactive", "blocked", "blacklisted"]).optional(),
});
interface RouteParams {
  params: { id: string };
}
// GET - Get single customer
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Safe mode check - return not found if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        { status: false, message: "Customer not found" },
        { status: 404 }
      );
    }

    await connectToDatabase();
    // const { id } = await params;
    const customer = await CustomerModel.findById(params.id)
      .populate({
        path: "customer_tag",
        select: "name _id",
        model: CustomerTagModel,
      })
      .lean();

    if (!customer) {
      return NextResponse.json(
        { status: false, message: "Customer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: true,
      message: "Customer retrieved successfully",
      data: customer,
    });
  } catch (error) {
    console.error("Error fetching customer:", error);
    return NextResponse.json(
      { status: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

// PATCH - Update customer
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const denied = await permissionGate([PERMISSIONS.CUSTOMER.EDIT]);
  if (denied) return denied;

  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = updateCustomerSchema.parse(body);

    await connectToDatabase();

    // Check if customer exists
    const existingCustomer = await CustomerModel.findById(params.id);
    if (!existingCustomer) {
      return NextResponse.json(
        { status: false, message: "Customer not found" },
        { status: 404 }
      );
    }

    // If updating phone, check for uniqueness
    if (validatedData.phone && validatedData.phone !== existingCustomer.phone) {
      const phoneExists = await CustomerModel.findOne({
        phone: validatedData.phone,
        _id: { $ne: params.id },
      });
      if (phoneExists) {
        return NextResponse.json(
          { status: false, message: "Phone number already exists" },
          { status: 400 }
        );
      }
    }

    // If updating email, check for uniqueness
    if (validatedData.email && validatedData.email !== existingCustomer.email) {
      const emailExists = await CustomerModel.findOne({
        email: validatedData.email,
        _id: { $ne: params.id },
      });
      if (emailExists) {
        return NextResponse.json(
          { status: false, message: "Email already exists" },
          { status: 400 }
        );
      }
    }

    // Validate customer tag if provided
    if (validatedData.customer_tag) {
      const tagExists = await CustomerTagModel.findById(
        validatedData.customer_tag
      );
      if (!tagExists) {
        return NextResponse.json(
          { status: false, message: "Customer tag not found" },
          { status: 400 }
        );
      }
    }

    const updatedCustomer = await CustomerModel.findByIdAndUpdate(
      params.id,
      validatedData,
      { new: true, runValidators: true }
    )
      .populate({
        path: "customer_tag",
        select: "name _id",
      })
      .lean();

    return NextResponse.json({
      status: true,
      message: "Customer updated successfully",
      data: updatedCustomer,
    });
  } catch (error) {
    console.error("Error updating customer:", error);

    if (error instanceof z.ZodError) {
      return handleZodError(error);
    }

    return NextResponse.json(
      { status: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete customer
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const denied = await permissionGate([PERMISSIONS.CUSTOMER.DELETE]);
  if (denied) return denied;

  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const customer = await CustomerModel.findById(params.id);
    if (!customer) {
      return NextResponse.json(
        { status: false, message: "Customer not found" },
        { status: 404 }
      );
    }

    // Check if customer has orders before deletion
    // You might want to prevent deletion if there are orders
    // For now, we'll allow deletion

    await CustomerModel.findByIdAndDelete(params.id);

    return NextResponse.json({
      status: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting customer:", error);
    return NextResponse.json(
      { status: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
