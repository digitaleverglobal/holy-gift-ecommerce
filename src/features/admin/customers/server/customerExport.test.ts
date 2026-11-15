import assert from "node:assert/strict";
import { test } from "node:test";
import * as XLSX from "xlsx";
import {
  buildCustomerExportFile,
  CUSTOMER_EXPORT_HEADERS,
  toCustomerExportRow,
} from "./customerExport";

const customer = {
  _id: "507f1f77bcf86cd799439011",
  name: "রহিম, Uddin",
  phone: "01712345678",
  customer_tags: [{ name: "VIP" }],
  total_orders: 3,
  delivered_orders: 2,
  total_order_amount: 1234.567,
  average_order_value: 411.5223,
  courier_success_rate: 66.6666,
  last_order_date: new Date("2026-11-01T18:30:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

test("export rows format numbers, tags, rates, and Dhaka dates", () => {
  const row = toCustomerExportRow(customer);
  assert.equal(row.Tag, "VIP");
  assert.equal(row["Total Order Value"], 1234.57);
  assert.equal(row["Average Order Value"], 411.52);
  assert.equal(row["Courier Success Rate"], "66.67%");
  assert.equal(row["Last Order Date"], "2026-11-02 00:30");
  assert.equal(row["First Order Date"], "");
  assert.equal(toCustomerExportRow({ _id: "x" })["Courier Success Rate"], "N/A");
});

test("csv export has a BOM, header row, and quoted values", () => {
  const file = buildCustomerExportFile([customer], "csv");
  const text = file.body.toString("utf8");
  assert.equal(text.charCodeAt(0), 0xfeff);
  const [header, line] = text.slice(1).split("\n");
  assert.equal(header, CUSTOMER_EXPORT_HEADERS.join(","));
  assert.match(line, /"রহিম, Uddin"/);
  assert.match(file.filename, /\.csv$/);
});

test("xlsx export round-trips and keeps phone leading zero", () => {
  const file = buildCustomerExportFile([customer], "xlsx");
  const workbook = XLSX.read(file.body, { type: "buffer" });
  const rows = XLSX.utils.sheet_to_json<any>(workbook.Sheets.Customers);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].Phone, "01712345678");
  assert.match(file.filename, /\.xlsx$/);
});

test("empty export still has headers", () => {
  const file = buildCustomerExportFile([], "csv");
  assert.equal(
    file.body.toString("utf8").slice(1).trim(),
    CUSTOMER_EXPORT_HEADERS.join(","),
  );
});
