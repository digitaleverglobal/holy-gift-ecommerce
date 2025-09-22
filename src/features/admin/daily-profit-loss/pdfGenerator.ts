import { ProfitLossSummary } from "./types/profitLoss";

declare global {
  interface Window {
    jspdf: any;
  }
}

export function generatePDF(summary: ProfitLossSummary) {
  // Load jsPDF dynamically
  const script = document.createElement("script");
  script.src =
    "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
  script.onload = () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Header
    doc.setFontSize(20);
    doc.text("Daily Profit/Loss Report", 20, 30);

    doc.setFontSize(12);
    doc.text(`Date: ${new Date(summary.date).toLocaleDateString()}`, 20, 45);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, 55);

    // Summary Section
    doc.setFontSize(16);
    doc.text("Summary", 20, 80);

    doc.setFontSize(12);
    doc.text(`Total Products: ${summary.totalProducts}`, 20, 95);
    doc.text(`Total Revenue: $${summary.totalRevenue?.toFixed(2)}`, 20, 105);
    doc.text(`Total Cost: $${summary.totalCost?.toFixed(2)}`, 20, 115);

    const isProfit = summary.totalProfit >= 0;
    doc.text(
      `Total ${isProfit ? "Profit" : "Loss"}: $${Math.abs(summary.totalProfit)?.toFixed(2)}`,
      20,
      125
    );
    doc.text(`Profit Margin: ${summary.profitMargin?.toFixed(2)}%`, 20, 135);

    // Products Table Header
    doc.setFontSize(16);
    doc.text("Product Details", 5, 160);

    doc.setFontSize(10);
    let yPos = 175;

    // Table headers
    doc.text("Product Name", 5, yPos);
    doc.text("SKU", 55, yPos);
    doc.text("Cost", 85, yPos);
    doc.text("Selling", 110, yPos);
    doc.text("Units", 135, yPos);
    doc.text("Revenue", 155, yPos);
    doc.text("Profit/Loss", 175, yPos);

    yPos += 10;

    // Draw line
    doc.line(5, yPos - 5, 220, yPos - 5);

    // Table content
    summary.products.forEach((product, index) => {
      if (yPos > 270) {
        // Check if we need a new page
        doc.addPage();
        yPos = 30;
      }

      doc.text(product.title.substring(0, 15), 5, yPos);
      doc.text(product.SKU, 55, yPos);
      doc.text(`$${product.costPrice?.toFixed(2)}`, 85, yPos);
      doc.text(`$${product.sellingPrice?.toFixed(2)}`, 110, yPos);
      doc.text(product.unitsSold.toString(), 135, yPos);
      doc.text(`$${product.totalRevenue?.toFixed(2)}`, 155, yPos);
      doc.text(`$${product.profit?.toFixed(2)}`, 175, yPos);

      yPos += 15;
    });

    // Save the PDF
    doc.save(`daily-profit-loss-${summary.date}.pdf`);
  };

  document.head.appendChild(script);
}
