// Updated Invoice utilities with JsBarcode and in-app preview

export interface IInvoiceSettings {
  _id?: string;
  template_name?: string;
  print_double: boolean;
  alert_second_print: boolean;
  invoice_color: string;
  order_prefix: string;
  enable_logo: boolean;
  enable_courier_name: boolean;
  enable_barcode: boolean;
  enable_barcode_number: boolean;
  hide_customer_address: boolean;
  show_invoice_serial: boolean;
  show_delivery_note: boolean;
  show_packing_note: boolean;
  show_product_info: boolean;
  show_product_sku: boolean;
  header_text: string;
  footer_text: string;
  order_by: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface IPrintInvoiceData {
  orderNumber: string;
  invoiceNumber: string;
  orderDate: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    district?: string;
  };
  items: Array<{
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  shippingCharge: number;
  discount: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderNote?: string;
  staffNote?: string;
  courierName?: string;
}

export const loadJsBarcode = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (typeof (window as any).JsBarcode !== "undefined") {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src =
      "https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load JsBarcode"));
    document.head.appendChild(script);
  });
};

export const printInvoice = (
  invoiceData: IPrintInvoiceData,
  settings: IInvoiceSettings
): void => {
  loadJsBarcode()
    .then(() => {
      const htmlContent = settings.template_name
        ? generateTemplateHTML(settings.template_name, invoiceData, settings)
        : generateInvoiceHTML(invoiceData, settings);

      // Direct print without modal
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            printWindow.close();
          }, 1000); // Increased timeout for barcode generation
        };
      }
    })
    .catch(() => {
      // Fallback without barcode if JsBarcode fails to load
      const htmlContent = generateInvoiceHTML(invoiceData, {
        ...settings,
        enable_barcode: false,
      });

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            printWindow.close();
          }, 500);
        };
      }
    });
};

// export const showPrintPreview = (
//   invoiceData: IPrintInvoiceData,
//   settings: IInvoiceSettings
// ): void => {
//   loadJsBarcode()
//     .then(() => {
//       const htmlContent = settings.template_name
//         ? generateTemplateHTML(settings.template_name, invoiceData, settings)
//         : generateInvoiceHTML(invoiceData, settings);
//       createPrintModal(htmlContent, invoiceData, settings);
//     })
//     .catch(() => {
//       const htmlContent = generateInvoiceHTML(invoiceData, {
//         ...settings,
//         enable_barcode: false,
//       });
//       createPrintModal(htmlContent, invoiceData, settings);
//     });
// };

// const createPrintModal = (
//   htmlContent: string,
//   invoiceData: IPrintInvoiceData,
//   settings: IInvoiceSettings
// ) => {
//   const modal = document.createElement("div");
//   modal.style.cssText =
//     "position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center";

//   modal.innerHTML = `
//     <div style="background:white;border-radius:8px;max-width:90vw;max-height:90vh;overflow:hidden;display:flex;flex-direction:column">
//       <div style="padding:15px 20px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center;background:#f8f9fa">
//         <h3 style="margin:0">Invoice Preview - ${
//           settings.template_name || "Default"
//         }</h3>
//         <button onclick="this.closest('div').remove()" style="background:none;border:none;font-size:24px;cursor:pointer">&times;</button>
//       </div>
//       <div style="flex:1;overflow-y:auto;padding:20px">
//         <iframe style="width:100%;height:600px;border:1px solid #ddd;transform:scale(0.8);transform-origin:top left;width:125%"></iframe>
//       </div>
//       <div style="padding:15px 20px;border-top:1px solid #eee;display:flex;gap:10px;justify-content:flex-end;background:#f8f9fa">
//         <button onclick="this.closest('div').remove()" style="padding:10px 20px;border:1px solid #ccc;background:white;border-radius:4px;cursor:pointer">Cancel</button>
//         <button id="printBtn" style="padding:10px 20px;border:none;background:#007bff;color:white;border-radius:4px;cursor:pointer">Print</button>
//       </div>
//     </div>
//   `;

//   document.body.appendChild(modal);

//   const iframe = modal.querySelector("iframe") as HTMLIFrameElement;
//   iframe.onload = () => {
//     iframe.contentDocument?.open();
//     iframe.contentDocument?.write(htmlContent);
//     iframe.contentDocument?.close();
//   };
//   iframe.src = "about:blank";

//   const printBtn = modal.querySelector("#printBtn") as HTMLButtonElement;
//   printBtn.onclick = () => {
//     const printWindow = window.open("", "_blank");
//     if (printWindow) {
//       printWindow.document.write(htmlContent);
//       printWindow.document.close();
//       printWindow.onload = () => {
//         setTimeout(() => {
//           printWindow.print();
//           printWindow.close();
//           modal.remove();
//         }, 500);
//       };
//     }
//   };
// };

export const generateInvoiceHTML = (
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
    <p>123 Business Street, City</p>
  </div>
  <div>
    <h2>INVOICE</h2>
    <p><strong>Invoice #:</strong> ${settings.order_prefix}${
    data.invoiceNumber
  }</p>
    <p><strong>Date:</strong> ${data.orderDate}</p>
  </div>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-bottom:30px">
  <div>
    <h3>Bill To</h3>
    <p><strong>${data.customer.name}</strong></p>
    <p>${data.customer.phone}</p>
    ${!settings.hide_customer_address ? `<p>${data.customer.address}</p>` : ""}
  </div>
  <div>
    <h3>Order Information</h3>
    <p><strong>Payment:</strong> ${data.paymentMethod}</p>
    <p><strong>Status:</strong> ${data.paymentStatus}</p>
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

export const generateTemplateHTML = (
  templateName: string,
  invoiceData: IPrintInvoiceData,
  settings: IInvoiceSettings
): string => {
  switch (templateName.toLowerCase()) {
    case "modern":
      return generateInvoiceHTML(invoiceData, {
        ...settings,
        invoice_color: "#667eea",
      });
    case "classic":
      return generateInvoiceHTML(invoiceData, {
        ...settings,
        invoice_color: "#2c3e50",
      });
    case "minimal":
      return generateInvoiceHTML(invoiceData, {
        ...settings,
        invoice_color: "#95a5a6",
      });
    default:
      return generateInvoiceHTML(invoiceData, settings);
  }
};

export const formatCurrency = (amount: number): string => {
  return `৳${(amount / 100).toFixed(2)}`;
};
