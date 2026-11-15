import * as XLSX from "xlsx";

export type CustomerExportFormat = "csv" | "xlsx";

/** Hard cap on exported rows; larger exports must be narrowed by filters. */
export const CUSTOMER_EXPORT_MAX_ROWS = 50_000;

const formatDate = (value: unknown) => {
  if (!value) return "";
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return "";
  // Business runs on Dhaka time; "sv-SE" yields a sortable YYYY-MM-DD HH:mm.
  return date.toLocaleString("sv-SE", {
    timeZone: "Asia/Dhaka",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const round2 = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.round(value * 100) / 100
    : 0;

export function toCustomerExportRow(customer: any) {
  const tags = (customer.customer_tags || [])
    .map((tag: any) => tag?.name || tag?.title)
    .filter(Boolean)
    .join(", ");
  return {
    "Customer ID": String(customer._id),
    Name: customer.name || "",
    Phone: customer.phone || "",
    "Alternative Phone": customer.alternative_phone || "",
    Email: customer.email || "",
    Address: customer.address || "",
    District: customer.district || "",
    Tag: tags,
    Status: customer.status || "",
    "Total Orders": customer.total_orders ?? 0,
    "Delivered Orders": customer.delivered_orders ?? 0,
    "Cancelled Orders": customer.cancelled_orders ?? 0,
    "Returned Orders": customer.returned_orders ?? 0,
    "Total Order Value": round2(customer.total_order_amount),
    "Average Order Value": round2(customer.average_order_value),
    "First Order Date": formatDate(customer.first_order_date),
    "Last Order Date": formatDate(customer.last_order_date),
    "Courier Orders": customer.total_courier_orders ?? 0,
    "Successful Deliveries": customer.successful_deliveries ?? 0,
    "Failed/Returned Deliveries": customer.failed_deliveries ?? 0,
    "Courier Success Rate":
      typeof customer.courier_success_rate === "number"
        ? `${customer.courier_success_rate.toFixed(2)}%`
        : "N/A",
    "Customer Since": formatDate(customer.createdAt),
  };
}

export const CUSTOMER_EXPORT_HEADERS = Object.keys(
  toCustomerExportRow({ _id: "" }),
);

export function buildCustomerExportFile(
  customers: any[],
  format: CustomerExportFormat,
  now = new Date(),
) {
  const rows = customers.map(toCustomerExportRow);
  const sheet = XLSX.utils.json_to_sheet(rows, {
    header: CUSTOMER_EXPORT_HEADERS,
  });
  const stamp = now.toISOString().slice(0, 10);

  if (format === "csv") {
    // BOM so Excel opens UTF-8 (Bangla names/addresses) correctly.
    const csv = String.fromCharCode(0xfeff) + XLSX.utils.sheet_to_csv(sheet);
    return {
      body: Buffer.from(csv, "utf8"),
      contentType: "text/csv; charset=utf-8",
      filename: `customers_${stamp}.csv`,
    };
  }

  sheet["!cols"] = CUSTOMER_EXPORT_HEADERS.map((header) => ({
    wch: Math.max(14, header.length + 2),
  }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Customers");
  return {
    body: XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer,
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    filename: `customers_${stamp}.xlsx`,
  };
}
