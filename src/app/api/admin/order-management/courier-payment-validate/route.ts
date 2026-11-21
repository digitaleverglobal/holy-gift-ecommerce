import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import * as XLSX from "xlsx";

import { env } from "@/config";
import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { checkUserPermission } from "@/lib/permissions/checkPermission";

type MatchBy = "invoice-id" | "tracking-id";
type SheetRow = Record<string, unknown>;

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_ROWS = 20_000;

function text(value: unknown) {
  return String(value ?? "").trim();
}

function amount(value: unknown) {
  if (typeof value === "number") return value;
  const parsed = Number(text(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function POST(request: NextRequest) {
  try {
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    // The page and menu entry are gated by the same permission; enforce it
    // here too so the API can't be called directly without it.
    const permissionCheck = await checkUserPermission(
      String((token.user as any)._id),
      PERMISSIONS.COURIER_PAYMENT_VALIDATE.VIEW,
    );
    if (!permissionCheck.hasPermission) {
      return NextResponse.json(
        {
          success: false,
          message: "You do not have permission to validate courier payments.",
        },
        { status: 403 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const courier = text(formData.get("courier")).toLowerCase();
    const matchBy = text(formData.get("matchBy")) as MatchBy;

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "Please select a payment file." },
        { status: 400 },
      );
    }

    if (courier !== "steadfast") {
      return NextResponse.json(
        { success: false, message: "Only Steadfast is supported currently." },
        { status: 400 },
      );
    }

    if (matchBy !== "invoice-id" && matchBy !== "tracking-id") {
      return NextResponse.json(
        { success: false, message: "Select Invoice ID or Tracking ID." },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "File size must be 10 MB or less." },
        { status: 400 },
      );
    }

    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      return NextResponse.json(
        { success: false, message: "Only CSV and XLSX files are supported." },
        { status: 400 },
      );
    }

    const workbook = XLSX.read(Buffer.from(await file.arrayBuffer()), {
      type: "buffer",
      dense: true,
    });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<SheetRow>(firstSheet, { defval: "" });

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "The uploaded file has no data rows." },
        { status: 400 },
      );
    }

    if (rows.length > MAX_ROWS) {
      return NextResponse.json(
        { success: false, message: `A maximum of ${MAX_ROWS} rows is allowed.` },
        { status: 400 },
      );
    }

    const matchColumn = matchBy === "invoice-id" ? "Invoice" : "Tracking Code";
    const headers = Object.keys(rows[0]);
    const requiredColumns = [
      matchColumn,
      "COD Amount",
      "Shipping Charge",
      "Delivery Status",
    ];
    const missingColumns = requiredColumns.filter(
      (column) => !headers.includes(column),
    );

    if (missingColumns.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Missing required column(s): ${missingColumns.join(", ")}`,
        },
        { status: 400 },
      );
    }

    const matchValues = [
      ...new Set(rows.map((row) => text(row[matchColumn])).filter(Boolean)),
    ];

    await connectToDatabase();

    const query =
      matchBy === "tracking-id"
        ? { steadfast_tracking_code: { $in: matchValues } }
        : {
            $or: [
              { steadfast_invoice_id: { $in: matchValues } },
              { invoice_id: { $in: matchValues } },
            ],
          };

    const orders = await OrderModel.find(query)
      .select(
        "invoice_id steadfast_invoice_id steadfast_tracking_code customer shipping_address order_status due_amount grand_total shipping_charge cod_change cod_change_approved",
      )
      .populate({
        path: "customer",
        model: CustomerModel,
        select: "name phone address",
      })
      .lean();

    const orderMap = new Map<string, any>();
    for (const order of orders as any[]) {
      if (order.steadfast_invoice_id) {
        orderMap.set(text(order.steadfast_invoice_id), order);
      }
      if (order.invoice_id) orderMap.set(text(order.invoice_id), order);
      if (order.steadfast_tracking_code) {
        orderMap.set(text(order.steadfast_tracking_code), order);
      }
    }

    let found = 0;
    let codMatched = 0;
    const results = rows.map((row, index) => {
      const matchValue = text(row[matchColumn]);
      const order = orderMap.get(matchValue);
      const codInSheet = amount(row["COD Amount"]);
      const courierChargeInSheet = amount(row["Shipping Charge"]);

      if (!order) {
        return {
          rowNumber: index + 1,
          matchValue,
          found: false,
          steadfastInvoiceId: text(row["Invoice"]),
          trackingCode: text(row["Tracking Code"]),
          codInSheet,
          courierChargeInSheet,
          statusInSheet: text(row["Delivery Status"]),
          paymentStatus: text(row["Payment Status"]),
          customer: {
            name: text(row["Recipient Name"]),
            phone: text(row["Recipient Phone"]),
            address: text(row["Recipient Address"]),
          },
        };
      }

      found += 1;
      const codInOrder = amount(order.due_amount ?? order.grand_total);
      const codDifference = Number((codInSheet - codInOrder).toFixed(2));
      const isCodMatched = Math.abs(codDifference) < 0.01;
      if (isCodMatched) codMatched += 1;

      const customer = order.customer as any;
      return {
        rowNumber: index + 1,
        matchValue,
        found: true,
        orderId: String(order._id),
        orderInvoiceId: text(order.invoice_id),
        steadfastInvoiceId:
          text(order.steadfast_invoice_id) || text(row["Invoice"]),
        trackingCode:
          text(order.steadfast_tracking_code) || text(row["Tracking Code"]),
        customer: {
          name: text(customer?.name) || text(row["Recipient Name"]),
          phone: text(customer?.phone) || text(row["Recipient Phone"]),
          address:
            text(order.shipping_address) ||
            text(customer?.address) ||
            text(row["Recipient Address"]),
        },
        codInSheet,
        codInOrder,
        codDifference,
        codMatched: isCodMatched,
        codApproved: order.cod_change ? Boolean(order.cod_change_approved) : null,
        courierChargeInSheet,
        courierChargeInOrder: amount(order.shipping_charge),
        statusInSheet: text(row["Delivery Status"]),
        paymentStatus: text(row["Payment Status"]),
        orderStatus: text(order.order_status),
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        matchBy,
        fileName: file.name,
        summary: {
          totalRows: rows.length,
          found,
          notFound: rows.length - found,
          codMatched,
          codMismatched: found - codMatched,
        },
        results,
      },
    });
  } catch (error) {
    console.error("Courier payment validation failed:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to validate courier payment file.",
      },
      { status: 500 },
    );
  }
}
