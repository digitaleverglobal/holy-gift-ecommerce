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

export const generateStyle1InvoiceHTML = (
  data: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  const barcodeId = `barcode-${data.invoiceNumber.replace(
    /[^a-zA-Z0-9]/g,
    ""
  )}`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice - ${
    data.invoiceNumber
  }</title>
<script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
<style>
body{font-family:Arial,sans-serif;font-size:7px;max-width:50mm;margin:0 auto;padding:2mm}
.invoice-header{display:flex;justify-content:space-between;margin-bottom:3mm;border-bottom:1px solid ${
    settings.invoice_color
  };padding-bottom:2mm}
.company-info h1{margin:0;font-size:10px;color:${settings.invoice_color}}
.barcode-section{text-align:center;margin:2mm 0;padding:1mm;border:1px dashed #ccc}
.products-table{width:100%;border-collapse:collapse;margin:2mm 0}
.products-table th{background:${
    settings.invoice_color
  };color:white;padding:1mm;font-size:6px}
.products-table td{padding:1mm;border-bottom:1px solid #eee;font-size:6px}
.totals-table{width:100%;margin-left:auto}
.totals-table td{padding:1mm;border:1px solid #ddd;font-size:7px}
.total-row{background:${settings.invoice_color};color:white;font-weight:bold}
@media print{@page{size:50mm 75mm;margin:2mm}}
</style></head><body>
<div class="invoice-header">
  <div class="company-info">
    <h1>${settings.header_text}</h1>
    <p style="font-size:6px;margin:1mm 0">www.holygift.com</p>
    <p style="font-size:6px;margin:1mm 0"><strong>Phone:</strong> ${
      data.siteConfig?.customer_support_number || "+880 17 195 50005"
    }</p>
  </div>
  <div>
    <h2 style="font-size:9px;margin:0">INVOICE</h2>
    <p style="font-size:6px;margin:1mm 0"><strong>Invoice #:</strong> ${
      settings.order_prefix
    }${data.invoiceNumber}</p>
    <p style="font-size:6px;margin:1mm 0"><strong>Date:</strong> ${formatDate(
      data.orderDate
    )}</p>
  </div>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:2mm;margin-bottom:3mm;font-size:6px">
  <div>
    <h3 style="font-size:7px;margin:0 0 1mm 0">Bill To</h3>
    <p style="margin:0.5mm 0"><strong>${data.customer.name}</strong></p>
    <p style="margin:0.5mm 0">${data.customer.phone}</p>
    ${
      data.customer.district
        ? `<p style="margin:0.5mm 0"><strong>District:</strong> ${data.customer.district}</p>`
        : ""
    }
    ${
      data.customer.thana
        ? `<p style="margin:0.5mm 0"><strong>Thana:</strong> ${data.customer.thana}</p>`
        : ""
    }
    ${
      !settings.hide_customer_address
        ? `<p style="margin:0.5mm 0"><strong>Address:</strong> ${data.customer.address}</p>`
        : ""
    }
  </div>
  <div>
    <h3 style="font-size:7px;margin:0 0 1mm 0">Order Information</h3>
    <p style="margin:0.5mm 0"><strong>Payment:</strong> ${
      data.paymentMethod
    }</p>
    <p style="margin:0.5mm 0"><strong>Status:</strong> ${data.paymentStatus}</p>
    ${
      data.courier
        ? `<p style="margin:0.5mm 0"><strong>Courier:</strong> ${data.courier}</p>`
        : ""
    }
    ${
      data.courierInvId
        ? `<p style="margin:0.5mm 0"><strong>Courier Invoice:</strong> ${data.courierInvId}</p>`
        : ""
    }
    ${
      data.steadfastConsignmentId
        ? `<p style="margin:0.5mm 0"><strong>Consignment ID:</strong> ${data.steadfastConsignmentId}</p>`
        : ""
    }
    ${
      data.steadfastTrackingCode
        ? `<p style="margin:0.5mm 0"><strong>Tracking Code:</strong> ${data.steadfastTrackingCode}</p>`
        : ""
    }
  </div>
</div>
${
  settings.enable_barcode
    ? `<div class="barcode-section"><canvas id="${barcodeId}" style="max-width:45mm"></canvas>${
        settings.enable_barcode_number
          ? `<div style="font-size:6px">${data.invoiceNumber}</div>`
          : ""
      }</div>`
    : ""
}
${
  settings.show_product_info
    ? `<table class="products-table"><thead><tr><th>Product</th>${
        settings.show_product_sku ? "<th>SKU</th>" : ""
      }<th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${data.items
        .map(
          (item) =>
            `<tr><td>${item.name}</td>${
              settings.show_product_sku ? `<td>${item.sku}</td>` : ""
            }<td>${item.quantity}</td><td>৳${item.unitPrice.toFixed(
              2
            )}</td><td>৳${item.total.toFixed(2)}</td></tr>`
        )
        .join("")}</tbody></table>`
    : ""
}
<table class="totals-table">
  <tr><td>Subtotal:</td><td>৳${data.subtotal.toFixed(2)}</td></tr>
  ${
    data.shippingCharge > 0
      ? `<tr><td>Shipping:</td><td>৳${data.shippingCharge.toFixed(2)}</td></tr>`
      : ""
  }
  ${
    data.discount > 0
      ? `<tr><td>Discount:</td><td>-৳${data.discount.toFixed(2)}</td></tr>`
      : ""
  }
  <tr class="total-row"><td><strong>Total:</strong></td><td><strong>৳${data.total.toFixed(
    2
  )}</strong></td></tr>
</table>
<div style="margin-top:3mm;text-align:center;border-top:1px solid #eee;padding-top:2mm;font-size:6px">
  <p style="margin:1mm 0">${settings.footer_text}</p>
</div>
<script>
document.addEventListener('DOMContentLoaded', function() {
  if (typeof JsBarcode !== 'undefined') {
    const canvas = document.getElementById('${barcodeId}');
    if (canvas) {
      JsBarcode(canvas, "${data.invoiceNumber}", {
        format: "CODE128", width: 1, height: 30, displayValue: false
      });
    }
  }
});
</script></body></html>`;
};
