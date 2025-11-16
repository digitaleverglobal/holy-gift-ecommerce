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
body{font-family:Arial,sans-serif;font-size:12px;max-width:210mm;margin:0 auto;padding:20px}
.invoice-header{display:flex;justify-content:space-between;margin-bottom:30px;border-bottom:2px solid ${
    settings.invoice_color
  };padding-bottom:20px}
.company-info h1{margin:0;font-size:24px;color:${settings.invoice_color}}
.barcode-section{text-align:center;margin:20px 0;padding:10px;border:1px dashed #ccc}
.products-table{width:100%;border-collapse:collapse;margin:20px 0}
.products-table th{background:${
    settings.invoice_color
  };color:white;padding:12px 8px}
.products-table td{padding:10px 8px;border-bottom:1px solid #eee}
.totals-table{width:300px;margin-left:auto}
.totals-table td{padding:8px 12px;border:1px solid #ddd}
.total-row{background:${settings.invoice_color};color:white;font-weight:bold}
@media print{@page{size:A4;margin:15mm}}
</style></head><body>
<div class="invoice-header">
  <div class="company-info">
    <h1>${settings.header_text}</h1>
    <p>www.holygift.com</p>
    <p><strong>Phone:</strong> ${
      data.siteConfig?.customer_support_number || "+880 17 195 50005"
    }</p>
  </div>
  <div>
    <h2>INVOICE</h2>
    <p><strong>Invoice #:</strong> ${settings.order_prefix}${
    data.invoiceNumber
  }</p>
    <p><strong>Date:</strong> ${formatDate(data.orderDate)}</p>
  </div>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-bottom:30px">
  <div>
    <h3>Bill To</h3>
    <p><strong>${data.customer.name}</strong></p>
    <p>${data.customer.phone}</p>
    ${
      data.customer.district
        ? `<p><strong>District:</strong> ${data.customer.district}</p>`
        : ""
    }
    ${
      data.customer.thana
        ? `<p><strong>Thana:</strong> ${data.customer.thana}</p>`
        : ""
    }
    ${
      !settings.hide_customer_address
        ? `<p><strong>Address:</strong> ${data.customer.address}</p>`
        : ""
    }
  </div>
  <div>
    <h3>Order Information</h3>
    <p><strong>Payment:</strong> ${data.paymentMethod}</p>
    <p><strong>Status:</strong> ${data.paymentStatus}</p>
    ${data.courier ? `<p><strong>Courier:</strong> ${data.courier}</p>` : ""}
    ${
      data.courierInvId
        ? `<p><strong>Courier Invoice:</strong> ${data.courierInvId}</p>`
        : ""
    }
    ${
      data.steadfastConsignmentId
        ? `<p><strong>Consignment ID:</strong> ${data.steadfastConsignmentId}</p>`
        : ""
    }
    ${
      data.steadfastTrackingCode
        ? `<p><strong>Tracking Code:</strong> ${data.steadfastTrackingCode}</p>`
        : ""
    }
  </div>
</div>
${
  settings.enable_barcode
    ? `<div class="barcode-section"><canvas id="${barcodeId}"></canvas>${
        settings.enable_barcode_number ? `<div>${data.invoiceNumber}</div>` : ""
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
<div style="margin-top:40px;text-align:center;border-top:1px solid #eee;padding-top:20px">
  <p>${settings.footer_text}</p>
</div>
<script>
document.addEventListener('DOMContentLoaded', function() {
  if (typeof JsBarcode !== 'undefined') {
    const canvas = document.getElementById('${barcodeId}');
    if (canvas) {
      JsBarcode(canvas, "${data.invoiceNumber}", {
        format: "CODE128", width: 2, height: 60, displayValue: false
      });
    }
  }
});
</script></body></html>`;
};
