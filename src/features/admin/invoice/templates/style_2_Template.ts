import { IPrintInvoiceData } from "../lib/invoiceUtils";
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

// export const generateStyle2InvoiceHTML = (
//   data: IPrintInvoiceData,
//   settings: IInvoiceSettings
// ): string => {
//   console.log("Generate POS:", data);
//   const barcodeId = `barcode-${data.invoiceNumber.replace(
//     /[^a-zA-Z0-9]/g,
//     ""
//   )}`;

//   return `<!DOCTYPE html>
// <html>
// <head>
// <meta charset="utf-8" />
// <title>Invoice ${data.invoiceNumber}</title>

// <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>

// <style>
// /* === GLOBAL === */
// body {
//   font-family: Arial, sans-serif;
//   max-width: 50mm;
//   font-size: 10px;
//   margin: 0 auto;
//   padding: 2.5mm;
//   color: #000;
//   background: #fff;
//   line-height: 1.38;
// }

// /* === HEADER === */
// .top-row {
//   display: flex;
//   justify-content: space-between;
//   align-items: flex-start;
// }

// .header-left {
//   font-size: 12px;
//   font-weight: bold;
// }

// .header-right {
//   font-size: 10px;
//   font-weight: bold;
//   text-align: right;
// }

// /* === CUSTOMER INFO === */
// .customer-phone {
//   font-size: 10px;
//   margin-top: 0.5mm;
// }

// .customer-address {
//   margin-top: 1mm;
//   font-size: 9px;
//   white-space: pre-line;
// }

// /* === PRODUCT BOX (Replica Image02) === */
// .product-box {
//   border: 1px solid #000;
//   padding: 1.2mm;
//   margin-top: 2mm;
//   position: relative;
// }

// .product-title {
//   font-size: 10px;
//   font-weight: bold;
//   margin-bottom: 1mm;
// }

// .product-meta {
//   font-size: 9px;
//   margin-bottom: 0.8mm;
// }

// .product-right {
//   text-align: right;
//   font-size: 10px;
//   font-weight: bold;
// }

// /* === BARCODE === */
// .barcode-section {
//   text-align: center;
//   margin: 2mm 0 1mm 0;
// }

// .barcode-section canvas {
//   max-width: 45mm;
// }

// .barcode-number {
//   font-size: 9px;
//   margin-top: 0.4mm;
// }

// /* === TOTALS === */
// .totals {
//   margin-top: 2mm;
//   font-size: 10px;
// }

// .total-row {
//   display: flex;
//   justify-content: space-between;
//   margin: 0.8mm 0;
// }

// .cod-amount {
//   font-size: 12px;
//   font-weight: bold;
// }

// /* === PRINT === */
// @media print {
//   @page { size: 50mm 75mm; margin: 0; }
//   body { padding: 2mm !important; }
// }
// </style>
// </head>

// <body>

// <!-- ===== HEADER ===== -->
// <div class="top-row">
//   <div class="header-left">${data.customer.name}</div>
//   <div class="header-right">${settings.order_prefix}${data.invoiceNumber}</div>
// </div>

// <div class="customer-phone">${data.customer.phone}</div>

// <div class="customer-address">${data.customer.address}</div>

// <!-- ===== PRODUCT BOX ===== -->
// <div class="product-box">
//   <div class="product-title">${data.items[0].name}</div>

//   <div class="product-meta">
//     Price: ৳${data.items[0].unitPrice.toFixed(2)}
//   </div>

//   <div class="product-right">
//     Qty: ${data.items[0].quantity}<br>
//     ৳${data.items[0].total.toFixed(2)}
//   </div>
// </div>

// <!-- ===== BARCODE (kept in your position) ===== -->
// ${
//   settings.enable_barcode
//     ? `
// <div class="barcode-section">
//   <canvas id="${barcodeId}"></canvas>
//   ${
//     settings.enable_barcode_number
//       ? `<div class="barcode-number">${data.invoiceNumber}</div>`
//       : ""
//   }
// </div>
// `
//     : ""
// }

// <!-- ===== TOTALS (Image02 replica) ===== -->
// <div class="totals">
//   <div class="total-row">
//     <span>Subtotal:</span>
//     <span>৳${data.subtotal.toFixed(2)}</span>
//   </div>
//   <div class="total-row">
//     <span>Shipping:</span>
//     <span>৳${data.shippingCharge.toFixed(2)}</span>
//   </div>

//   <div class="total-row">
//     <span>Paid:</span>
//     <span>৳${(data.paid ?? 0).toFixed(2)}</span>
//   </div>

//   <div class="total-row cod-amount">
//     <span>COD:</span>
//     <span>৳${data.total.toFixed(2)}</span>
//   </div>
// </div>

// <script>
// document.addEventListener("DOMContentLoaded", function () {
//   if (typeof JsBarcode !== "undefined") {
//     const canvas = document.getElementById("${barcodeId}");
//     if (canvas) {
//       JsBarcode(canvas, "${data.invoiceNumber}", {
//         format: "CODE128",
//         width: 1,
//         height: 25,
//         displayValue: false,
//         margin: 0
//       });
//     }
//   }
// });
// </script>

// </body>
// </html>`;
// };

export const generateStyle2InvoiceHTML = (
  data: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  const barcodeId = `barcode-${data.invoiceNumber.replace(
    /[^a-zA-Z0-9]/g,
    ""
  )}`;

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
  display: flex;
  justify-content: space-between;
  margin-top: 2mm;
}

/* ===== BARCODE + STEADFAST ===== */
.barcode-section {
  font-size: 9px;
  line-height: 1;
}

.barcode-section canvas {
  max-width: 45mm;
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
}
.left-side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5mm; /* remove large spacing */
}
.packaging-note {
  font-size: 9px;
  margin: 0;
  padding: 0;
  line-height: 1.2;
  white-space: pre-line;
}

/* ===== TOTALS ===== */
.totals {
  font-size: 10px;
}
.total-row {
  display: flex;
  justify-content: space-between;
  margin: 0.8mm 0;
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
  <div class="header-left">${data.customer.name}</div>
  <div class="header-right">${data.invoiceNumber}</div>
</div>

<div class="customer-phone">${data.customer.phone}</div>
<div class="customer-address">${data.customer.address}</div>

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
          <div class="unit-price">৳${item.unitPrice.toFixed(2)}</div>
        </td>
        <td style="text-align:center;">${item.quantity}</td>
        <td style="text-align:center;">৳${item.total.toFixed(2)}</td>
      </tr>
    `
      )
      .join("")}
  </tbody>
</table>

<!-- ===== BOTTOM SECTION ===== -->
<div class="bottom-section">

  <!-- LEFT: BARCODE + STEADFAST -->
  <div class="left-side">
  ${
    settings.enable_barcode
      ? `<div class="barcode-section">
      ${
        data.steadfastConsignmentId
          ? `<div class="barcode-title">Steadfast</div>`
          : ""
      }
           
           ${
             data.steadfastConsignmentId
               ? `<div class="barcode-number">${data.steadfastConsignmentId}</div>`
               : ""
           }
           <canvas id="${barcodeId}"></canvas>
         </div>`
      : ""
  }
  ${
    data.packagingNote
      ? `<div class="packaging-note">
      <strong>Packaging Note:</strong><br/>
      ${data.packagingNote}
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
      JsBarcode(canvas, "${data.invoiceNumber}", {
        format: "CODE128",
        width: 1,
        height: 25,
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
