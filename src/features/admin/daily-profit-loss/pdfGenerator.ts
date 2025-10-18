import { ProfitLossSummary } from "./types/profitLoss";

// Use @react-pdf/renderer for better React integration
export async function generatePDF(summary: ProfitLossSummary) {
  try {
    // Check if we're in the browser
    if (typeof window === "undefined") {
      throw new Error("PDF generation is only available in the browser");
    }

    // Use a simpler approach with HTML to PDF conversion
    // Create HTML content for the PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Daily Profit/Loss Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; font-size: 12px; }
          .header { text-align: center; margin-bottom: 30px; }
          .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
          .subtitle { color: #666; margin-bottom: 5px; }
          .section { margin: 20px 0; }
          .section-title { font-size: 18px; font-weight: bold; margin-bottom: 15px; color: #333; }
          .summary-item { margin-bottom: 8px; }
          .profit { color: #16a34a; font-weight: bold; }
          .loss { color: #dc2626; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: center; font-size: 10px; }
          th { background-color: #f3f4f6; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9fafb; }
          .currency { font-family: monospace; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">Daily Profit/Loss Report</div>
          <div class="subtitle">Date: ${new Date(
            summary.date
          ).toLocaleDateString()}</div>
          <div class="subtitle">Generated on: ${new Date().toLocaleString()}</div>
        </div>
        
        <div class="section">
          <div class="section-title">Summary</div>
          <div class="summary-item">Total Products: ${
            summary.totalProducts
          }</div>
          <div class="summary-item">Total Revenue: <span class="currency">৳${summary.totalRevenue?.toFixed(
            2
          )}</span></div>
          <div class="summary-item">Total Cost: <span class="currency">৳${summary.totalCost?.toFixed(
            2
          )}</span></div>
          <div class="summary-item">Marketing Spends: <span class="currency">৳${
            summary.marketingSpends?.toFixed(2) || "0.00"
          }</span></div>
          <div class="summary-item">Other Expenses: <span class="currency">৳${
            summary.otherExpenses?.toFixed(2) || "0.00"
          }</span></div>
          <div class="summary-item ${
            summary.totalProfit >= 0 ? "profit" : "loss"
          }">
            Total ${
              summary.totalProfit >= 0 ? "Profit" : "Loss"
            }: <span class="currency">৳${Math.abs(summary.totalProfit)?.toFixed(
      2
    )}</span>
          </div>
          <div class="summary-item">Profit Margin: ${summary.profitMargin?.toFixed(
            2
          )}%</div>
        </div>
        
        <div class="section">
          <div class="section-title">Product Details</div>
          <table>
            <thead>
              <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Cost Price</th>
                <th>Selling Price</th>
                <th>Units Sold</th>
                <th>Revenue</th>
                <th>Profit/Loss</th>
              </tr>
            </thead>
            <tbody>
              ${summary.products
                .map(
                  (product) => `
                <tr>
                  <td>${product.title.substring(0, 20)}</td>
                  <td>${product.SKU || "N/A"}</td>
                  <td class="currency">৳${
                    product.costPrice?.toFixed(2) || "0.00"
                  }</td>
                  <td class="currency">৳${
                    product.sellingPrice?.toFixed(2) || "0.00"
                  }</td>
                  <td>${product.unitsSold?.toString() || "0"}</td>
                  <td class="currency">৳${
                    product.totalRevenue?.toFixed(2) || "0.00"
                  }</td>
                  <td class="currency ${
                    (product.profit || 0) >= 0 ? "profit" : "loss"
                  }">৳${product.profit?.toFixed(2) || "0.00"}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </body>
      </html>
    `;

    // Convert HTML to PDF using browser's print functionality
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      throw new Error("Unable to open print window");
    }

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    // Wait for content to load then trigger print dialog
    printWindow.onload = () => {
      printWindow.print();
      setTimeout(() => {
        printWindow.close();
      }, 1000);
    };
  } catch (error) {
    console.error("Error generating PDF:", error);
    throw new Error("Failed to generate PDF report");
  }
}
