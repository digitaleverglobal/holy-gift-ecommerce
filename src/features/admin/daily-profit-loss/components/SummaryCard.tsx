"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  Mail,
} from "lucide-react";
import { ProfitLossSummary } from "../types/profitLoss";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { generatePDF } from "../pdfGenerator";

interface SummaryCardProps {
  summary: ProfitLossSummary | null;
  onDownloadPDF: () => void;
  isCalculating: boolean;
}

export function SummaryCard({
  summary,
  onDownloadPDF,
  isCalculating,
}: SummaryCardProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");

  if (!summary) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            Add products and click calculate to see summary
          </p>
        </CardContent>
      </Card>
    );
  }

  const isProfit = summary.totalProfit >= 0;

  // Helper to send email
  const handleSendEmail = async () => {
    setSending(true);
    setSendError("");
    setSendSuccess("");
    try {
      // Dynamically load jsPDF and generate PDF as Blob
      const pdfBlob = await new Promise<Blob>((resolve, reject) => {
        const script = document.createElement("script");
        script.src =
          "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
        script.onload = () => {
          try {
            const { jsPDF } = (window as any).jspdf;
            const doc = new jsPDF();

            // Header
            doc.setFontSize(20);
            doc.text("Daily Profit/Loss Report", 20, 30);

            doc.setFontSize(12);
            doc.text(
              `Date: ${new Date(summary.date).toLocaleDateString()}`,
              20,
              45
            );
            doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, 55);

            // Summary Section
            doc.setFontSize(16);
            doc.text("Summary", 20, 80);

            doc.setFontSize(12);
            doc.text(`Total Products: ${summary.totalProducts}`, 20, 95);
            doc.text(
              `Total Revenue: $${summary.totalRevenue?.toFixed(2)}`,
              20,
              105
            );
            doc.text(`Total Cost: $${summary.totalCost?.toFixed(2)}`, 20, 115);

            const isProfit = summary.totalProfit >= 0;
            doc.text(
              `Total ${isProfit ? "Profit" : "Loss"}: $${Math.abs(summary.totalProfit)?.toFixed(2)}`,
              20,
              125
            );
            doc.text(
              `Profit Margin: ${summary.profitMargin?.toFixed(2)}%`,
              20,
              135
            );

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

            // Get PDF as Blob
            const pdfBlob = doc.output("blob");
            resolve(pdfBlob);
          } catch (err) {
            reject(err);
          }
        };
        script.onerror = reject;
        document.head.appendChild(script);
      });

      // Prepare form data
      const formData = new FormData();
      formData.append("email", email);
      formData.append("summary", JSON.stringify(summary));
      formData.append("pdf", pdfBlob, `daily-profit-loss-${summary.date}.pdf`);

      const res = await fetch("/api/admin/send-profit-loss-email", {
        method: "POST",
        body: formData,
      });
      const result = await res.json();
      if (result.success) {
        setSendSuccess("Email sent successfully!");
        handleClose();
      } else {
        setSendError(result.error || "Failed to send email");
      }
    } catch (err) {
      setSendError("Failed to send email");
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setEmail("");
    setSendError("");
    setSendSuccess("");
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          {isProfit ? (
            <TrendingUp className="h-5 w-5 text-green-600" />
          ) : (
            <TrendingDown className="h-5 w-5 text-red-600" />
          )}
          Daily Summary - {new Date(summary.date).toLocaleDateString()}
        </CardTitle>
        <div className="flex gap-2">
          <Button
            onClick={onDownloadPDF}
            disabled={isCalculating}
            size="sm"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
          <Button
            onClick={() => setOpen(true)}
            disabled={isCalculating}
            size="sm"
            className="flex items-center gap-2"
            variant="outline"
          >
            <Mail className="h-4 w-4" />
            Send Email
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Package className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">
                Products
              </span>
            </div>
            <p className="text-2xl font-bold text-blue-900">
              {summary.totalProducts}
            </p>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                Revenue
              </span>
            </div>
            <p className="text-2xl font-bold text-green-900">
              ${summary.totalRevenue.toFixed(2)}
            </p>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-5 w-5 text-orange-600" />
              <span className="text-sm font-medium text-orange-800">Cost</span>
            </div>
            <p className="text-2xl font-bold text-orange-900">
              ${summary.totalCost.toFixed(2)}
            </p>
          </div>

          <div
            className={`p-4 rounded-lg ${isProfit ? "bg-green-50" : "bg-red-50"}`}
          >
            <div className="flex items-center gap-2 mb-2">
              {isProfit ? (
                <TrendingUp className="h-5 w-5 text-green-600" />
              ) : (
                <TrendingDown className="h-5 w-5 text-red-600" />
              )}
              <span
                className={`text-sm font-medium ${isProfit ? "text-green-800" : "text-red-800"}`}
              >
                {isProfit ? "Profit" : "Loss"}
              </span>
            </div>
            <p
              className={`text-2xl font-bold ${isProfit ? "text-green-900" : "text-red-900"}`}
            >
              ${Math.abs(summary.totalProfit).toFixed(2)}
            </p>
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Profit Margin</span>
            <span
              className={`font-medium ${isProfit ? "text-green-600" : "text-red-600"}`}
            >
              {summary.profitMargin.toFixed(2)}%
            </span>
          </div>
        </div>

        {/* Email Modal */}
        <Dialog open={open} onOpenChange={setOpen}>
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30">
            <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
              <h2 className="text-lg font-bold mb-4">Send Summary via Email</h2>
              <label className="block mb-2 text-sm font-medium">
                Recipient Email
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter recipient email"
                className="mb-4"
              />
              {sendError && <p className="text-red-600 mb-2">{sendError}</p>}
              {sendSuccess && (
                <p className="text-green-600 mb-2">{sendSuccess}</p>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSendEmail}
                  disabled={sending || !email}
                  className="flex items-center gap-2"
                >
                  <Mail className="h-4 w-4" />
                  {sending ? "Sending..." : "Send Email"}
                </Button>
              </div>
            </div>
          </div>
        </Dialog>
      </CardContent>
    </Card>
  );
}
