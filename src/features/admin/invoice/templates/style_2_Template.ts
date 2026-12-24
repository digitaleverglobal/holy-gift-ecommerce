import { IPrintInvoiceData } from "../lib/invoiceUtils";
import { getCourierBarcodeInfo } from "../lib/courierBarcode";
import { IInvoiceSettings } from "../types/invoice.types";

// Helper function to format date
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";

  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'

  return `${day} ${month}, ${year} ${hours}:${minutes}${ampm}`;
};

export const generateStyle2InvoiceHTML = (
  data: IPrintInvoiceData,
  settings: IInvoiceSettings,
): string => {
  const barcodeId = `barcode-${data.invoiceNumber.replace(
    /[^a-zA-Z0-9]/g,
    "",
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
/* ===== GLOBAL ===== */
body {
  font-family: Arial, sans-serif;
  max-width: 50mm;
  font-size: 10px;
  margin: 0 auto;
  padding: 1.5mm;
  color: #000;
  background: #fff;
  line-height: 1.38;
}

/* ===== HEADER ===== */
.top-row {
  display: flex;
  justify-content: space-between;
}
.header-left {
  font-size: 12px;
  font-weight: bold;
}
.header-right {
  font-size: 10px;
  font-weight: bold;
}

/* ===== CUSTOMER INFO ===== */
.customer-phone {
  font-size: 10px;
  margin-top: 0.6mm;
}
.customer-address {
  font-size: 9px;
  margin-top: 1mm;
  white-space: pre-line;
}

/* ===== PRODUCT TABLE ===== */
.products-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1mm;
  font-size: 9px;
}

.products-table th {
  border: 1px solid #000;
  padding: 0.6mm;
  background: #f1f1f1;
  text-align: center;
  font-size: 9px;
  font-weight: bold;
}

.products-table td {
  border: 1px solid #000;
  padding: 0.6mm;
  font-size: 9px;
}

.product-name {
  font-weight: bold;
  font-size: 9px;
}

.unit-price {
  font-size: 8px;
  color: #444;
}

/* ===== BOTTOM SECTION ===== */
.bottom-section {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  column-gap: 1mm;
  margin-top: 2mm;
}

/* ===== BARCODE + STEADFAST ===== */
.barcode-section {
  font-size: 9px;
  line-height: 1;
  max-width: 100%;
}

.barcode-section canvas {
  max-width: 100%;
  height: auto;
  margin: 0;
  padding: 0;
  display: block;
  line-height: 0;
}
.barcode-title {
  font-weight: bold;
  margin-bottom: 0.5mm;
}
.barcode-number {
  margin-top: 0.4mm;
  font-size:12px
}
.left-side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5mm; /* remove large spacing */
  min-width: 0;
}
.packaging-note {
  font-size: 9px;
  margin: 0;
  padding: 0;
  line-height: 1;
  white-space: pre-line;
}

.courier-note {
  font-size: 9px;
  margin: 0.5mm 0 0 0;
  padding: 0;
  line-height: 1.3;
  white-space: pre-line;
}

/* ===== TOTALS ===== */
.totals {
  font-size: 10px;
}
.total-row {
  display: flex;
  justify-content: space-between;
  gap: 1mm;
  margin: 0.3mm 0;
  white-space: nowrap;
}
.cod-amount {
  font-size: 12px;
  font-weight: bold;
}
.header-text, .footer-text {
  text-align: center;
  font-size: 9px;
  font-weight: bold;
  margin-bottom: 1mm;
}

/* ===== PRINT ===== */
@media print {
  @page { size: 50mm 75mm; margin: 0; }
  body { padding: 2mm !important; }
}
</style>
</head>

<body>

<!-- ===== HEADER ===== -->
${
  settings.header_text &&
  `<div class="header-text">
    ${settings.header_text}
    </div>`
}
<div class="top-row">
  <div class="header-right">Invoice Id: ${data.invoiceNumber}</div>
</div>

<!-- ===== PRODUCT TABLE ===== -->
<table class="products-table">
  <thead>
    <tr>
      <th>Product</th>
      <th>Qty</th>
      <th>Total</th>
    </tr>
  </thead>
  <tbody>
    ${data.items
      .map(
        (item) => `
      <tr>
        <td>
          <div class="product-name">${item.name}</div>
          ${
            item.attributes && item.attributes.length > 0
              ? `<div style="font-size: 8px; color: #666; margin-top: 0.5mm;">${item.attributes
                  .map((attr) => attr.item_name)
                  .join(", ")}</div>`
              : ""
          }
          <div class="unit-price">৳${item.unitPrice.toFixed(2)}</div>
        </td>
        <td style="text-align:center;">${item.quantity}</td>
        <td style="text-align:center;">৳${item.total.toFixed(2)}</td>
      </tr>
    `,
      )
      .join("")}
  </tbody>
</table>

<!-- ===== BOTTOM SECTION ===== -->
<div class="bottom-section">

  <!-- LEFT: BARCODE + COURIER CONSIGNMENT -->
  <div class="left-side">
  ${
    settings.enable_barcode
      ? `<div class="barcode-section">
      ${courierLabel ? `<div class="barcode-title">${courierLabel}</div>` : ""}
      ${consignmentId ? `<div class="barcode-number">${consignmentId}</div>` : ""}
           <canvas id="${barcodeId}"></canvas>
         </div>`
      : ""
  }

  </div>

  <!-- RIGHT: TOTALS -->
  <div class="totals">
    <div class="total-row">
      <span>Subtotal:</span>
      <span>৳${data.subtotal.toFixed(2)}</span>
    </div>
    <div class="total-row">
      <span>Shipping:</span>
      <span>৳${data.shippingCharge.toFixed(2)}</span>
    </div>
    ${
      data.discount > 0
        ? `<div class="total-row">
      <span>Discount:</span>
      <span>৳${data.discount.toFixed(2)}</span> 
    </div>`
        : ""
    }
    ${
      data?.paid > 0
        ? `<div class="total-row">
      <span>Paid:</span>
      <span>৳${data?.paid.toFixed(2)}</span> 
    </div>`
        : ""
    }

    <div class="total-row cod-amount">
      <span>COD:</span>
      <span>৳${data.dueAmount.toFixed(2)}</span>
    </div>
  </div>

</div>
  ${
    data.packagingNote
      ? `<div class="packaging-note">
      <strong>Packaging Note:</strong><br/>
      ${data.packagingNote}
    </div>`
      : ""
  }
${
  data.courierNote
    ? `<div class="courier-note">
      <strong>Courier Note:</strong><br/>
      ${data.courierNote}
    </div>`
    : ""
  }
${
  settings.footer_text &&
  `<div class="footer-text">
    ${settings.footer_text}
    </div>`
}

<script>
document.addEventListener("DOMContentLoaded", function () {
  if (typeof JsBarcode !== "undefined") {
    const canvas = document.getElementById("${barcodeId}");
    if (canvas) {
      JsBarcode(canvas, "${barcodeValue}", {
        format: "CODE128",
        width: 1,
        height: 25,
        displayValue: false,
        margin: 10
      });
    }
  }
});
</script>

</body>
</html>`;
};
