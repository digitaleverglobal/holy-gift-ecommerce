import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  customerAnalyticsQuerySchema,
  queryCustomerAnalytics,
} from "@/features/admin/customers/server/customerAnalytics";

export async function GET(request: NextRequest) {
  if (!(await getServerAuthSession())?.user)
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  await connectToDatabase();
  const query = customerAnalyticsQuerySchema
    .omit({ page: true, limit: true })
    .parse(Object.fromEntries(request.nextUrl.searchParams));
  const customers = await queryCustomerAnalytics(
    { ...query, page: 1, limit: 100 },
    false,
    50001,
  );
  if (customers.length > 50000)
    return NextResponse.json(
      {
        message:
          "Export is larger than 50,000 rows. Narrow the filters and try again.",
      },
      { status: 413 },
    );
  const rows = customers.map((c: any) => ({
    "Customer ID": String(c._id),
    Name: c.name || "",
    Phone: c.phone || "",
    Email: c.email || "",
    Address: c.address || "",
    District: c.district || "",
    Status: c.status || "",
    "Total Orders": c.total_orders,
    "Delivered Orders": c.delivered_orders,
    "Cancelled Orders": c.cancelled_orders,
    "Returned Orders": c.returned_orders,
    "Total Order Value": c.total_order_amount,
    "Average Order Value": Math.round(c.average_order_value * 100) / 100,
    "First Order Date": c.first_order_date || "",
    "Last Order Date": c.last_order_date || "",
    "Courier Orders": c.total_courier_orders,
    "Successful Deliveries": c.successful_deliveries,
    "Failed/Returned Deliveries": c.failed_deliveries,
    "Courier Success Rate":
      c.courier_success_rate == null
        ? "N/A"
        : `${c.courier_success_rate.toFixed(2)}%`,
  }));
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet["!cols"] = Object.keys(rows[0] || { Customer: "" }).map(() => ({
    wch: 22,
  }));
  XLSX.utils.book_append_sheet(workbook, sheet, "Customers");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  const filename = `customers_export_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
