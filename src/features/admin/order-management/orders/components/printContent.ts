import { OrderDetailsProps } from "../types";
import { orderStatus } from "../utils/constant";
import { formatDate } from "../utils/lib";

// Generate the HTML content that matches the modal UI exactly
export const printContent = (selectedRows: OrderDetailsProps[]) => {
  return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Selected Orders - ${new Date().toLocaleDateString()}</title>
          <meta charset="utf-8">
          <style>
            @media print {
              @page {
                size: A4 landscape;
                margin: 15mm;
              }
              body {
                font-family: Arial, sans-serif;
                font-size: 12px;
                line-height: 1.4;
                color: #333;
              }
            }
            body {
              font-family: Arial, sans-serif;
              font-size: 12px;
              line-height: 1.4;
              color: #333;
              max-width: 100%;
              margin: 0;
              padding: 20px;
            }
            .print-header {
              text-align: center;
              margin-bottom: 20px;
              border-bottom: 2px solid #333;
              padding-bottom: 10px;
            }
            .print-header h1 {
              margin: 0 0 5px 0;
              font-size: 24px;
              color: #333;
            }
            .print-header .subtitle {
              margin: 0;
              color: #666;
              font-size: 14px;
            }
            .print-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 20px;
              padding: 10px;
              background: #f8f9fa;
              border-radius: 4px;
            }
            .print-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 20px;
            }
            .print-table th {
              background-color: #f8f9fa;
              border: 1px solid #dee2e6;
              padding: 8px 12px;
              text-align: left;
              font-weight: bold;
            }
            .print-table td {
              border: 1px solid #dee2e6;
              padding: 8px 12px;
              vertical-align: top;
            }
            .print-table img {
              max-width: 70px;
              height: auto;
              border-radius: 4px;
            }
            .print-footer {
              margin-top: 30px;
              text-align: center;
              font-size: 11px;
              color: #666;
              border-top: 1px solid #dee2e6;
              padding-top: 10px;
            }
            .text-right {
              text-align: right;
            }
            .text-center {
              text-align: center;
            }
            .status-badge {
              padding: 2px 8px;
              border-radius: 12px;
              font-size: 10px;
              font-weight: bold;
              display: inline-block;
              margin: 2px;
            }
            .duplicate-row {
              background-color: #fef3cd !important;
            }
            .product-item {
              margin-bottom: 4px;
              padding: 4px;
              border-bottom: 1px dashed #eee;
            }
            .product-item:last-child {
              border-bottom: none;
            }
          </style>
        </head>
        <body>
          <div class="print-header">
            <h1>Selected Orders Report</h1>
            <p class="subtitle">Generated on: ${new Date().toLocaleString()}</p>
          </div>
          
          <div class="print-info">
            <div>
              <strong>Total Selected Orders:</strong> ${selectedRows.length}
            </div>
            <div>
              <strong>Generated:</strong> ${new Date().toLocaleString()}
            </div>
          </div>

          <table class="print-table">
            <thead>
              <tr>
                <th>S.No.</th>
                <th>Status</th>
                <th>Invoice ID</th>
                <th>Name & Phone</th>
                <th>Date</th>
                <th>Address</th>
                <th>Products</th>
                <th>Summary</th>
                <th>Employee</th>
              </tr>
            </thead>
            <tbody>
              ${selectedRows
                .map((order, index) => {
                  const statusText =
                    orderStatus[
                      order.order_status as keyof typeof orderStatus
                    ] ?? "";
                  const createdDate = formatDate(order.createdAt);
                  const updatedDate = formatDate(order.updatedAt);

                  return `
                  <tr ${order.is_duplicate ? 'class="duplicate-row"' : ""}>
                    <td class="text-center">${index + 1}</td>
                    <td>
                      <span class="status-badge">${statusText}</span>
                    </td>
                    <td>
                      <strong>${order.invoice_id}</strong>
                      ${order.order_source?.name ? `<div><small>Source: ${order.order_source.name}</small></div>` : ""}
                    </td>
                    <td>
                      <strong>${order.customer?.name || "N/A"}</strong><br/>
                      <strong>📞 ${order.customer?.phone || "N/A"}</strong>
                    </td>
                    <td>
                      <strong>C:</strong> ${createdDate}<br/>
                      <strong>U:</strong> ${updatedDate}<br/>
                      <strong>By:</strong> ${order?.activity_log?.admin_details?.name || "N/A"}
                    </td>
                    <td>${order.shipping_address || "N/A"}</td>
                    <td>
                      ${order.items
                        .map((item) => {
                          const variant = item.product_variant_id;
                          const product = variant?.product_id;
                          return `
                          <div class="product-item">
                            ${item.quantity} x ${product?.title || "Product"} 
                            ${variant?.SKU ? `(SKU: ${variant.SKU})` : ""} — 
                            ${variant?.special_price ?? variant?.regular_price ?? 0}Tk - 
                            Stock: ${variant?.stock ?? "N/A"} Unit
                          </div>
                        `;
                        })
                        .join("")}
                    </td>
                    <td>
                      <div style="font-size: 11px;">
                        <div>Total: ${order.grand_total || 0}</div>
                        <div>Less: ${order.discount_amount || 0}</div>
                        <div>Paid: ${order.paid_amount || 0}</div>
                        <div>Due: ${order.due_amount || 0}</div>
                      </div>
                    </td>
                    <td>${order.assigned_to?.name || "N/A"}</td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>

          <div class="print-footer">
            <p>Generated from HolyGift Order Management System</p>
            <p>Total Selected Records: ${selectedRows.length}</p>
          </div>

          <script>
            // Auto-print when loaded
            window.onload = function() {
              setTimeout(function() {
                window.print();
                setTimeout(function() {
                  window.close();
                }, 500);
              }, 250);
            };
          </script>
        </body>
      </html>
    `;
};
