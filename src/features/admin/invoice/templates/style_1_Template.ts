import { IPrintInvoiceData } from "../lib/invoiceUtils";
import { getCourierBarcodeInfo } from "../lib/courierBarcode";
import { IInvoiceSettings } from "../types/invoice.types";
import { siteDisplayAddress } from "@/config/site";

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
  const { courierLabel, consignmentId, barcodeValue } =
    getCourierBarcodeInfo(data);

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice - ${
    data.invoiceNumber
  }</title>
  <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
  <style>
  body{font-family:Arial,sans-serif;font-size:14px;max-width:210mm;min-height:297mm;margin:0 auto;padding:20mm;background:white}
  .invoice-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:30px;padding-bottom:20px;border-bottom:3px solid ${
    settings.invoice_color
  }}
  .company-info h1{margin:0 0 10px 0;font-size:32px;color:${
    settings.invoice_color
  };font-weight:bold}
  .company-info p{margin:5px 0;font-size:14px}
  .invoice-title{text-align:right}
  .invoice-title h2{margin:0 0 15px 0;font-size:28px;color:${
    settings.invoice_color
  }}
  .invoice-title p{margin:5px 0;font-size:14px}
  .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-bottom:30px}
  .info-box{padding:20px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0}
  .info-box h3{margin:0 0 15px 0;font-size:18px;color:${
    settings.invoice_color
  };border-bottom:2px solid ${settings.invoice_color};padding-bottom:8px}
  .info-box p{margin:8px 0;font-size:14px}
  .barcode-section{text-align:center;margin:30px 0;padding:20px;border:2px dashed #cbd5e1;border-radius:8px;background:#fafafa}
  .barcode-number{margin-top:10px;font-size:14px;font-weight:bold}
  .products-table{width:100%;border-collapse:collapse;margin-bottom:30px;font-size:14px}
  .products-table th{background:${
    settings.invoice_color
  };color:white;padding:12px;text-align:left;font-size:14px;font-weight:bold}
  .products-table td{padding:12px;border-bottom:1px solid #e2e8f0}
  .products-table .qty-col{text-align:center}
  .products-table .price-col{text-align:right}
  .totals-section{margin-left:auto;width:300px;margin-bottom:30px}
  .totals-table{width:100%;border-collapse:collapse;font-size:14px}
  .totals-table td{padding:10px;border:1px solid #e2e8f0}
  .totals-table .amount{text-align:right}
  .total-row{background:${settings.invoice_color};color:white;font-weight:bold}
  .total-row td{padding:12px}
  .footer{margin-top:40px;text-align:center;border-top:2px solid ${
    settings.invoice_color
  };padding-top:20px;font-size:14px;color:#64748b}
  @media print{@page{size:A4;margin:15mm}body{padding:0;box-shadow:none}}
  </style></head><body>
  <div class="invoice-header">
    <div class="company-info">
      <h1>${settings.header_text}</h1>
      <p>${siteDisplayAddress()}</p>
      <p><strong>Phone:</strong> ${
        data.siteConfig?.customer_support_number || "+880 17 195 50005"
      }</p>
    </div>
    <div class="invoice-title">
      <h2>INVOICE</h2>
      <p><strong>Invoice #:</strong> ${settings.order_prefix}${
    data.invoiceNumber
  }</p>
      <p><strong>Date:</strong> ${formatDate(data.orderDate)}</p>
    </div>
  </div>
  <div class="info-grid">
    <div class="info-box">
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
    <div class="info-box">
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
        consignmentId
          ? `<p><strong>${courierLabel} Consignment ID:</strong> ${consignmentId}</p>`
          : ""
      }
      ${
        data.steadfastTrackingCode
          ? `<p><strong>Tracking Code:</strong> ${data.steadfastTrackingCode}</p>`
          : ""
      }
      ${
        data.courierNote
          ? `<p><strong>Courier Note:</strong> ${data.courierNote}</p>`
          : ""
      }
    </div>
  </div>
  ${
    settings.enable_barcode
      ? `<div class="barcode-section"><canvas id="${barcodeId}"></canvas>${
          settings.enable_barcode_number
            ? `<div class="barcode-number">${barcodeValue}</div>`
            : ""
        }</div>`
      : ""
  }
  ${
    settings.show_product_info
      ? `<table class="products-table"><thead><tr><th>Product</th>${
          settings.show_product_sku ? "<th>SKU</th>" : ""
        }<th class="qty-col">Qty</th><th class="price-col">Price</th><th class="price-col">Total</th></tr></thead><tbody>${data.items
          .map(
            (item) =>
              `<tr><td>${item.name}${
                item.attributes && item.attributes.length > 0
                  ? `<div style="font-size: 12px; color: #64748b; margin-top: 4px;">${item.attributes
                      .map((attr) => attr.item_name)
                      .join(", ")}</div>`
                  : ""
              }</td>${
                settings.show_product_sku ? `<td>${item.sku}</td>` : ""
              }<td class="qty-col">${
                item.quantity
              }</td><td class="price-col">৳${item.unitPrice.toFixed(
                2
              )}</td><td class="price-col">৳${item.total.toFixed(2)}</td></tr>`
          )
          .join("")}</tbody></table>`
      : ""
  }
  <div class="totals-section">
    <table class="totals-table">
      <tr><td>Subtotal:</td><td class="amount">৳${data.subtotal.toFixed(
        2
      )}</td></tr>
      ${
        data.shippingCharge > 0
          ? `<tr><td>Shipping:</td><td class="amount">৳${data.shippingCharge.toFixed(
              2
            )}</td></tr>`
          : ""
      }
      ${
        data.discount > 0
          ? `<tr><td>Discount:</td><td class="amount">-৳${data.discount.toFixed(
              2
            )}</td></tr>`
          : ""
      }
      <tr class="total-row"><td><strong>Total:</strong></td><td class="amount"><strong>৳${data.total.toFixed(
        2
      )}</strong></td></tr>
    </table>
  </div>
  <div class="footer">
    <p>${settings.footer_text}</p>
  </div>
  <script>
  document.addEventListener('DOMContentLoaded', function() {
    if (typeof JsBarcode !== 'undefined') {
      const canvas = document.getElementById('${barcodeId}');
      if (canvas) {
        JsBarcode(canvas, "${barcodeValue}", {
          format: "CODE128", width: 2, height: 60, displayValue: false
        });
      }
    }
  });
  </script></body></html>`;
};
