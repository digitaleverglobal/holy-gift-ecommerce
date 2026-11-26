import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  pathaoLocationEnvironment,
  resolvePathaoLocation,
} from "@/lib/delivery/pathaoLocations";
import { sendResponse } from "@/utils/sendResponse";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

const bodySchema = z.object({
  city_id: z.coerce.number().int().positive(),
  zone_id: z.coerce.number().int().positive(),
  area_id: z.coerce.number().int().positive().optional().nullable(),
});

/** Staff (non-customer) session, else null. */
async function staffSession() {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") return null;
  return session;
}

function forbidden() {
  return NextResponse.json(
    sendResponse(
      false,
      permissionDeniedMessage([PERMISSIONS.ORDER.EDIT_CUSTOMER_INFO]),
    ),
    { status: 403 },
  );
}

async function canEditShipping() {
  return hasAnyPermission([PERMISSIONS.ORDER.EDIT_CUSTOMER_INFO]);
}

/**
 * PUT /api/admin/orders/[id]/pathao-location
 * Saves the recipient's Pathao city / zone / area on the order. The IDs are
 * checked against Pathao's lists and stored with their names.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await staffSession();
  if (!session) {
    return NextResponse.json(sendResponse(false, "Unauthorized"), { status: 401 });
  }
  if (!(await canEditShipping())) return forbidden();
  const orderId = (await params).id;
  if (!mongoose.isValidObjectId(orderId)) {
    return NextResponse.json(sendResponse(false, "Order not found"), { status: 404 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(sendResponse(false, "City and zone are required"), { status: 400 });
  }

  let location;
  let environment: "live" | "sandbox";
  try {
    location = await resolvePathaoLocation({
      city_id: parsed.data.city_id,
      zone_id: parsed.data.zone_id,
      area_id: parsed.data.area_id || undefined,
    });
    environment = await pathaoLocationEnvironment();
  } catch (error) {
    return NextResponse.json(
      sendResponse(false, error instanceof Error ? error.message : "Invalid Pathao location"),
      { status: 400 },
    );
  }

  await connectToDatabase();
  const pathaoLocation = {
    ...location,
    environment,
    updated_at: new Date(),
    updated_by: new mongoose.Types.ObjectId(session.user._id),
  };
  const result = await OrderModel.updateOne(
    { _id: orderId },
    { $set: { pathao_location: pathaoLocation } },
  );
  if (result.matchedCount === 0) {
    return NextResponse.json(sendResponse(false, "Order not found"), { status: 404 });
  }
  return NextResponse.json(sendResponse(true, "Pathao location updated", pathaoLocation));
}

/** DELETE /api/admin/orders/[id]/pathao-location — Pathao then derives it from the address. */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await staffSession();
  if (!session) {
    return NextResponse.json(sendResponse(false, "Unauthorized"), { status: 401 });
  }
  if (!(await canEditShipping())) return forbidden();
  const orderId = (await params).id;
  if (!mongoose.isValidObjectId(orderId)) {
    return NextResponse.json(sendResponse(false, "Order not found"), { status: 404 });
  }
  await connectToDatabase();
  await OrderModel.updateOne({ _id: orderId }, { $unset: { pathao_location: "" } });
  return NextResponse.json(sendResponse(true, "Pathao location cleared"));
}
