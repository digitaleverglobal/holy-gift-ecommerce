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

export const generateStyle2InvoiceHTML = (
  data: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  const barcodeId = `barcode-${data.invoiceNumber.replace(
    /[^a-zA-Z0-9]/g,
    ""
  )}`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>POS Invoice - ${
    data.invoiceNumber
  }</title>
<script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
<style>
body{
  font-family:Arial,sans-serif;
  font-size:14px;
  max-width:80mm;
  margin:0 auto;
  padding:10px;
  background:#fff;
  color:#333;
}
.pos-header{
  text-align:center;
  margin-bottom:20px;
  border-bottom:1px solid #333;
  padding-bottom:15px;
}
.pos-title{
  font-size:20px;
  font-weight:bold;
  margin:0 0 10px 0;
  text-transform:uppercase;
}
.company-info{
  margin-bottom:15px;
  line-height:1.4;
}
.company-name{
  font-weight:bold;
  font-size:16px;
  margin-bottom:5px;
}
.invoice-details{
  text-align:left;
  margin-bottom:15px;
}
.invoice-details div{
  margin-bottom:3px;
}
.products-section{
  margin:15px 0;
}
.products-table{
  width:100%;
  border-collapse:collapse;
  border:1px solid #333;
}
.products-table th{
  background:#f0f0f0;
  border:1px solid #333;
  padding:8px 4px;
  text-align:center;
  font-weight:bold;
  font-size:12px;
}
.products-table td{
  border:1px solid #333;
  padding:6px 4px;
  text-align:center;
  font-size:12px;
}
.product-name{
  text-align:left !important;
  font-weight:bold;
}
.product-price{
  font-size:11px;
  color:#666;
  text-align:left !important;
}
.totals-section{
  margin-top:15px;
  text-align:right;
  border-top:1px solid #333;
  padding-top:10px;
}
.total-row{
  margin:3px 0;
  display:flex;
  justify-content:space-between;
}
.total-row.final{
  font-weight:bold;
  font-size:16px;
  border-top:1px solid #333;
  padding-top:5px;
  margin-top:8px;
}
.footer{
  text-align:center;
  margin-top:20px;
  padding-top:15px;
  border-top:1px solid #333;
  font-style:italic;
  color:#666;
}
.barcode-section{
  text-align:center;
  margin:15px 0;
  padding:10px;
}
@media print{
  @page{size:80mm auto;margin:5mm}
  body{padding:5px}
}
</style></head><body>
<div class="pos-header">
  <div class="pos-title">POS Invoice</div>
  
  <div class="company-info">
    <div class="company-name">${settings.header_text || "Holy Gift"}</div>
    <div>www.holygift.com</div>
    <div><strong>Phone:</strong> ${
      data.siteConfig?.customer_support_number || "+880 17 195 50005"
    }</div>
  </div>
</div>

<div class="invoice-details">
  <div><strong>Customer:</strong> ${data.customer.name}</div>
  ${
    data.customer.district
      ? `<div><strong>District:</strong> ${data.customer.district}</div>`
      : ""
  }
  ${
    data.customer.thana
      ? `<div><strong>Thana:</strong> ${data.customer.thana}</div>`
      : ""
  }
  <div><strong>Address:</strong> ${data.customer.address}</div>
  <div><strong>Date:</strong> ${formatDate(data.orderDate)}</div>
  <div><strong>Invoice #:</strong> ${settings.order_prefix}${
    data.invoiceNumber
  }</div>
  ${data.courier ? `<div><strong>Courier:</strong> ${data.courier}</div>` : ""}
  ${
    data.courierInvId
      ? `<div><strong>Courier Invoice:</strong> ${data.courierInvId}</div>`
      : ""
  }
  ${
    data.steadfastConsignmentId
      ? `<div><strong>Consignment ID:</strong> ${data.steadfastConsignmentId}</div>`
      : ""
  }
  ${
    data.steadfastTrackingCode
      ? `<div><strong>Tracking Code:</strong> ${data.steadfastTrackingCode}</div>`
      : ""
  }
</div>

${
  settings.enable_barcode
    ? `<div class="barcode-section">
         <canvas id="${barcodeId}"></canvas>
         ${
           settings.enable_barcode_number
             ? `<div style="margin-top:5px;font-size:10px;">${data.invoiceNumber}</div>`
             : ""
         }
       </div>`
    : ""
}

<div class="products-section">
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
          (item) =>
            `<tr>
              <td class="product-name">
                ${item.name}
                <div class="product-price">Price: ${item.unitPrice.toFixed(
                  2
                )} Tk</div>
              </td>
              <td>${item.quantity}</td>
              <td>${item.total.toFixed(2)} Tk</td>
            </tr>`
        )
        .join("")}
    </tbody>
  </table>
</div>

<div class="totals-section">
  <div class="total-row">
    <span><strong>Subtotal:</strong></span>
    <span>${data.subtotal.toFixed(2)} Tk</span>
  </div>
  ${
    data.shippingCharge > 0
      ? `<div class="total-row">
           <span><strong>Shipping:</strong></span>
           <span>${data.shippingCharge.toFixed(2)} Tk</span>
         </div>`
      : ""
  }
  ${
    data.discount > 0
      ? `<div class="total-row">
           <span><strong>Discount:</strong></span>
           <span>-${data.discount.toFixed(2)} Tk</span>
         </div>`
      : ""
  }
  <div class="total-row">
    <span><strong>Paid:</strong></span>
    <span>${(data.paid ?? 0).toFixed(2)} Tk</span>
  </div>
  <div class="total-row final">
    <span><strong>Due:</strong></span>
    <span>${(data.total - (data.paid ?? 0)).toFixed(2)} Tk</span>
  </div>
</div>

<div class="footer">
  <p>Thank you for shopping with us!</p>
  ${settings.footer_text ? `<p>${settings.footer_text}</p>` : ""}
</div>

<script>
document.addEventListener('DOMContentLoaded', function() {
  if (typeof JsBarcode !== 'undefined') {
    const canvas = document.getElementById('${barcodeId}');
    if (canvas) {
      JsBarcode(canvas, "${data.invoiceNumber}", {
        format: "CODE128", 
        width: 1.5, 
        height: 40, 
        displayValue: false,
        margin: 0
      });
    }
  }
});
</script></body></html>`;
};
