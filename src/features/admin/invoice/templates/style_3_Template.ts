import { IPrintInvoiceData } from "../lib/invoiceUtils";
import { getCourierBarcodeInfo } from "../lib/courierBarcode";
import { IInvoiceSettings } from "../types/invoice.types";

// Style 3: 75mm x 75mm square courier label (customer, dual barcodes,
// order/courier IDs, per-item rows, totals with COD)
// Font stack leads with Windows Bangla-capable fonts so Bengali product
// names print instead of rendering as boxes.

// Helper to format date as DD/MM/YYYY hh:mmpm
const formatDateShort = (dateString: string): string => {
  const date = new Date(dateString);

  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "pm" : "am";

  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'

  return `${day}/${month}/${year} ${hours
    .toString()
    .padStart(2, "0")}:${minutes}${ampm}`;
};

// Helper to format amounts with thousands separator, e.g. 1,500.00
const formatAmount = (amount: number): string =>
  amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const generateStyle3InvoiceHTML = (
  data: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  const invBarcodeId = `barcode-inv-${data.invoiceNumber.replace(
    /[^a-zA-Z0-9]/g,
    ""
  )}`;
  const courierBarcodeId = `barcode-courier-${data.invoiceNumber.replace(
    /[^a-zA-Z0-9]/g,
    ""
  )}`;
  const { courierLabel, consignmentId, barcodeValue } =
    getCourierBarcodeInfo(data);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Invoice ${data.invoiceNumber}</title>

<script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>

<style>
body {
  font-family: "Nirmala UI", "Noto Sans Bengali", "Vrinda", Arial, sans-serif;
  width: 75mm;
  font-size: 10px;
  margin: 0 auto;
  padding: 1.5mm;
  color: #000;
  background: #fff;
  line-height: 1.35;
}

/* ===== HEADER ===== */
.customer-name {
  text-align: center;
  font-size: 13px;
  font-weight: bold;
}
.courier-line {
  text-align: center;
  font-size: 10px;
  font-weight: bold;
  margin-top: 0.5mm;
}
.courier-note {
  border: 1px solid #000;
  border-radius: 2mm;
  padding: 1mm 1.5mm;
  margin-top: 1mm;
  font-size: 9px;
  line-height: 1.3;
  white-space: pre-wrap;
}

/* ===== BARCODES ===== */
.barcode-section {
  text-align: center;
  margin-top: 1mm;
}
.barcode-section canvas {
  max-width: 70mm;
  display: block;
  margin: 0 auto;
  line-height: 0;
}
/* Courier barcode stretches to the full content width so it matches the
   rounded order box below and scans easily */
.barcode-section-full canvas {
  width: 100%;
  max-width: none;
}
.barcode-number-lg {
  font-size: 12px;
  font-weight: bold;
  margin-top: 0.4mm;
}
.barcode-number-sm {
  font-size: 9px;
  margin-top: 0.4mm;
}

/* ===== ORDER INFO BOX ===== */
.order-box {
  border: 1px solid #000;
  border-radius: 2.5mm;
  padding: 1.2mm 1.5mm;
  margin-top: 1.5mm;
  font-size: 11px;
  font-weight: bold;
}
.order-box p {
  margin: 0.4mm 0;
}

/* ===== PRODUCT + TOTALS TABLES ===== */
.rows-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1.5mm;
}
.rows-table td {
  border: 1px solid #000;
  padding: 0.8mm 1.2mm;
}
.rows-table .row-label {
  font-weight: bold;
}
.rows-table .row-value {
  width: 24mm;
  text-align: right;
  font-weight: bold;
  white-space: nowrap;
}
.product-name {
  font-weight: bold;
}
.product-attributes {
  font-size: 8px;
  color: #444;
  margin-top: 0.3mm;
}
.cod-row .row-label,
.cod-row .row-value {
  font-size: 11px;
}

/* ===== PRINT DATE ===== */
.print-date {
  font-size: 9px;
  margin-top: 1mm;
}

/* ===== PRINT ===== */
@media print {
  @page { size: 75mm 75mm; margin: 0; }
  body { padding: 1.5mm !important; }
}
</style>
</head>

<body>

<!-- ===== CUSTOMER + COURIER ===== -->
${
  data.customer.name
    ? `<div class="customer-name">${data.customer.name}</div>`
    : ""
}
${
  courierLabel && consignmentId
    ? `<div class="courier-line">${courierLabel}: ${consignmentId}</div>`
    : ""
}
${
  data.courierNote
    ? `<div class="courier-note">
      <strong>Courier Note:</strong> ${data.courierNote}
    </div>`
    : ""
}

<!-- ===== BARCODE 1: INVOICE NUMBER ===== -->
<div class="barcode-section">
  <canvas id="${invBarcodeId}"></canvas>
  <div class="barcode-number-lg">${data.invoiceNumber}</div>
</div>
${
  courierLabel
    ? `<!-- ===== BARCODE 2: COURIER CONSIGNMENT (full width) ===== -->
<div class="barcode-section barcode-section-full">
  <canvas id="${courierBarcodeId}"></canvas>
  <div class="barcode-number-sm">${consignmentId}</div>
</div>`
    : ""
}

<!-- ===== ORDER INFO BOX ===== -->
<div class="order-box">
  <p>Order ID: ${settings.order_prefix}${data.invoiceNumber}</p>
  ${
    courierLabel && consignmentId
      ? `<p>${courierLabel} ID: ${consignmentId}</p>`
      : ""
  }
</div>

<!-- ===== PRODUCT ROWS ===== -->
<table class="rows-table">
  ${data.items
    .map(
      (item) => `
  <tr>
    <td class="row-label">
      <div class="product-name">${item.name}</div>
      ${
        item.attributes && item.attributes.length > 0
          ? `<div class="product-attributes">${item.attributes
              .map((attr) => attr.item_name)
              .join(", ")}</div>`
          : ""
      }
    </td>
    <td class="row-value">Q. ${item.quantity}</td>
  </tr>
`
    )
    .join("")}

  <!-- ===== TOTAL ROWS ===== -->
  <tr>
    <td class="row-label">Sub Total</td>
    <td class="row-value">${formatAmount(data.subtotal)} Tk</td>
  </tr>
  ${
    data.shippingCharge > 0
      ? `<tr>
    <td class="row-label">Shipping</td>
    <td class="row-value">${formatAmount(data.shippingCharge)} Tk</td>
  </tr>`
      : ""
  }
  ${
    data.discount > 0
      ? `<tr>
    <td class="row-label">Discount</td>
    <td class="row-value">${formatAmount(data.discount)} Tk</td>
  </tr>`
      : ""
  }
  ${
    data?.paid > 0
      ? `<tr>
    <td class="row-label">Paid</td>
    <td class="row-value">${formatAmount(data.paid)} Tk</td>
  </tr>`
      : ""
  }
  <tr class="cod-row">
    <td class="row-label">COD</td>
    <td class="row-value">${formatAmount(data.dueAmount)} Tk</td>
  </tr>
</table>

<!-- ===== PRINT DATE ===== -->
<div class="print-date">P: ${formatDateShort(data.orderDate)}</div>

<script>
document.addEventListener("DOMContentLoaded", function () {
  if (typeof JsBarcode !== "undefined") {
    const invCanvas = document.getElementById("${invBarcodeId}");
    if (invCanvas) {
      JsBarcode(invCanvas, "${data.invoiceNumber}", {
        format: "CODE128",
        width: 1.5,
        height: 30,
        displayValue: false,
        margin: 0
      });
    }
    const courierCanvas = document.getElementById("${courierBarcodeId}");
    if (courierCanvas) {
      JsBarcode(courierCanvas, "${barcodeValue}", {
        format: "CODE128",
        width: 2,
        height: 38,
        displayValue: false,
        margin: 0
      });
    }
  }
});
</script>

</body>
</html>`;
};
