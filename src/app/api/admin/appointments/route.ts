import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { AppointmentModel } from "@/features/admin/appointments/schema/appointment.schema";
import { SerialSettingModel } from "@/features/admin/appointments/schema/serialSetting.schema";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

function padNumber(num: number, digits: number) {
  return num.toString().padStart(digits, "0");
}

export async function GET(req: Request) {
  await connectToDatabase();

  // Permission: view (or export)
  const url = new URL(req.url);
  const exportType = url.searchParams.get("export");
  const required = exportType
    ? PERMISSIONS.APPOINTMENT.EXPORT
    : PERMISSIONS.APPOINTMENT.VIEW;
  const allowed = await hasPermission(required as any);
  if (!allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  }
  const params = url.searchParams;

  const page = parseInt(params.get("page") || "1", 10);
  const pageSize = parseInt(params.get("pageSize") || "20", 10);
  const search = params.get("search") || "";
  const startDate = params.get("startDate");
  const endDate = params.get("endDate");

  const filter: any = {};

  // Date filtering: default to today
  const today = new Date();
  const defaultStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const defaultEnd = new Date(defaultStart);
  defaultEnd.setDate(defaultEnd.getDate() + 1);

  const s = startDate ? new Date(startDate) : defaultStart;
  const e = endDate ? new Date(endDate) : defaultEnd;

  filter.appointment_date = { $gte: s, $lt: e };

  if (search) {
    const regex = new RegExp(
      search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [{ name: regex }, { phone: regex }, { serial: regex }];
  }

  const total = await AppointmentModel.countDocuments(filter);

  const items = await AppointmentModel.find(filter)
    .sort({ appointment_date: -1, createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .lean();

  // Export handling
  if (exportType === "csv" || exportType === "excel") {
    const rows = await AppointmentModel.find(filter)
      .sort({ appointment_date: -1 })
      .lean();
    const header = [
      "serial",
      "name",
      "phone",
      "appointment_date",
      "payment",
      "note",
    ];
    const csvLines = [header.join(",")];
    rows.forEach((r: any) => {
      csvLines.push(
        [
          r.serial,
          `"${(r.name || "").replace(/"/g, '""')}"`,
          r.phone,
          r.appointment_date ? new Date(r.appointment_date).toISOString() : "",
          r.payment ?? "",
          `"${(r.note || "").replace(/"/g, '""')}"`,
        ].join(","),
      );
    });
    const csv = csvLines.join("\n");
    const filename = `appointments_${Date.now()}.${exportType === "excel" ? "xlsx" : "csv"}`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  return NextResponse.json({
    success: true,
    data: items,
    total,
    page,
    pageSize,
  });
}

export async function POST(req: Request) {
  await connectToDatabase();

  // Permission: create
  const allowed = await hasPermission(PERMISSIONS.APPOINTMENT.CREATE as any);
  if (!allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  }

  const body = await req.json();
  const {
    name,
    phone,
    appointment_date,
    serial: providedSerial,
    payment,
    note,
    created_by,
  } = body;

  if (!name || !phone || !appointment_date) {
    return NextResponse.json(
      {
        success: false,
        message: "name, phone and appointment_date are required",
      },
      { status: 400 },
    );
  }

  // Determine or generate serial
  let serialStr = providedSerial;
  let serialNumber = 0;
  // Use atomic updates to increment the serial counter to avoid race conditions.
  // If admin provided a serial, skip counter update.
  if (!serialStr) {
    const now = new Date();

    // Ensure there's a settings document (upsert with defaults)
    await SerialSettingModel.findOneAndUpdate(
      {},
      {
        $setOnInsert: {
          prefix: "",
          digits: 4,
          start_from: 1,
          last_number: 0,
          reset: "never",
        },
      },
      { upsert: true },
    );

    // If reset is configured as 'everyday', and last_reset_at is before today, reset last_number to start_from-1
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    await SerialSettingModel.findOneAndUpdate(
      {
        reset: "everyday",
        $or: [
          { last_reset_at: { $exists: false } },
          { last_reset_at: { $lt: todayStart } },
        ],
      },
      {
        $set: {
          last_number:
            ((await SerialSettingModel.findOne())?.start_from || 1) - 1,
          last_reset_at: now,
        },
      },
      { upsert: true },
    );

    // Atomically increment last_number and return the updated document
    const updated = await SerialSettingModel.findOneAndUpdate(
      {},
      { $inc: { last_number: 1 } },
      { returnDocument: "after", upsert: true },
    );

    serialNumber = updated?.last_number || 0;
    const padded = padNumber(serialNumber, updated?.digits || 4);
    serialStr = `${updated?.prefix || ""}${padded}`;
  } else {
    // If admin provided a serial, we won't touch the setting counter
    const numeric = parseInt((serialStr || "").replace(/\D/g, ""), 10);
    if (!isNaN(numeric)) serialNumber = numeric;
  }

  try {
    const created = await AppointmentModel.create({
      name,
      phone,
      appointment_date: new Date(appointment_date),
      serial: serialStr,
      serial_number: serialNumber,
      payment,
      note,
      created_by,
    });

    return NextResponse.json({ success: true, data: created });
  } catch (err: any) {
    // Handle duplicate serial by returning conflict
    if (err && err.code === 11000) {
      return NextResponse.json(
        { success: false, message: "Serial already exists" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to create appointment" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  await connectToDatabase();

  const allowed = await hasPermission(PERMISSIONS.APPOINTMENT.CREATE as any);
  if (!allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  }

  const body = await req.json();
  const { id, name, phone, appointment_date, payment, note } = body;
  if (!id)
    return NextResponse.json(
      { success: false, message: "id is required" },
      { status: 400 },
    );

  try {
    const updated = await AppointmentModel.findByIdAndUpdate(
      id,
      {
        ...(name !== undefined ? { name } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(appointment_date !== undefined
          ? { appointment_date: new Date(appointment_date) }
          : {}),
        ...(payment !== undefined ? { payment } : {}),
        ...(note !== undefined ? { note } : {}),
      },
      { new: true },
    ).lean();

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Failed to update" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  await connectToDatabase();

  const allowed = await hasPermission(PERMISSIONS.APPOINTMENT.DELETE as any);
  if (!allowed) {
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  }

  try {
    const body = await req.json().catch(() => null);
    // Support query id as fallback
    const url = new URL(req.url);
    const qid = url.searchParams.get("id");

    if (body && Array.isArray(body.ids)) {
      const ids = body.ids;
      const res = await AppointmentModel.deleteMany({ _id: { $in: ids } });
      return NextResponse.json({
        success: true,
        deletedCount: res.deletedCount || 0,
      });
    }

    const id = (body && body.id) || qid;
    if (!id) {
      return NextResponse.json(
        { success: false, message: "id or ids required" },
        { status: 400 },
      );
    }

    const res = await AppointmentModel.deleteOne({ _id: id });
    return NextResponse.json({
      success: true,
      deletedCount: res.deletedCount || 0,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Failed to delete" },
      { status: 500 },
    );
  }
}
