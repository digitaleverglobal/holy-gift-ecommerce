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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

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

            // Helper function to safely add text
            const safeText = (
              text: any,
              x: number,
              y: number,
              options?: any,
            ) => {
              const str = String(text || "");
              if (options && options.align) {
                // Handle alignment manually for compatibility
                if (options.align === "center") {
                  const width = doc.getTextWidth(str);
                  doc.text(str, x - width / 2, y);
                } else if (options.align === "right") {
                  const width = doc.getTextWidth(str);
                  doc.text(str, x - width, y);
                } else {
                  doc.text(str, x, y);
                }
              } else {
                doc.text(str, x, y);
              }
            };

            // === Header Section ===
            doc.setFont("helvetica", "bold");
            doc.setFontSize(22);
            safeText("Daily Profit/Loss Report", 105, 20, {
              align: "center",
            });

            doc.setFont("helvetica", "normal");
            doc.setFontSize(12);
            safeText(
              `Date: ${new Date(summary.date).toLocaleDateString()}`,
              105,
              28,
              { align: "center" },
            );
            safeText(`Generated: ${new Date().toLocaleString()}`, 105, 34, {
              align: "center",
            });

            // Draw separator line
            doc.setDrawColor(150);
            doc.line(10, 40, 200, 40);

            // === Summary Section ===
            let yPos = 50;
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            safeText("Summary", 10, yPos);

            yPos += 10;
            doc.setFontSize(12);
            doc.setFont("helvetica", "normal");

            const summaryData = [
              ["Total Products", String(summary.totalProducts)],
              ["Total Revenue", `BDT ${summary.totalRevenue.toLocaleString()}`],
              ...(summary.returnPercentage > 0
                ? [
                    [
                      "Returns (" + summary.returnPercentage + "%)",
                      `BDT ${summary.returnAmount.toLocaleString()}`,
                    ],
                  ]
                : []),
              ...(summary.returnPercentage > 0
                ? [
                    [
                      "Adjusted Revenue",
                      `BDT ${summary.adjustedRevenue.toLocaleString()}`,
                    ],
                  ]
                : []),
              ["Total Cost", `BDT ${summary.totalCost.toLocaleString()}`],
              [
                summary.totalProfit >= 0 ? "Total Profit" : "Total Loss",
                `BDT ${Math.abs(summary.totalProfit).toLocaleString()}`,
              ],
              ["Profit Margin", `${summary.profitMargin.toFixed(2)}%`],
            ];

            // Draw summary box
            doc.setDrawColor(200);
            doc.rect(10, yPos - 6, 190, summaryData.length * 10 + 4);

            summaryData.forEach(([label, value], i) => {
              const rowY = yPos + i * 10;
              doc.setFont("helvetica", "bold");
              safeText(label + ":", 15, rowY);
              doc.setFont("helvetica", "normal");
              safeText(value, 190, rowY, { align: "right" });
            });

            // === Products Table ===
            yPos += summaryData.length * 10 + 20;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(16);
            safeText("Product Details", 10, yPos);

            yPos += 10;
            doc.setFontSize(10);

            // Table headers with better spacing
            const headers = [
              "Product",
              "SKU",
              "Cost",
              "Selling",
              "Units",
              "Revenue",
              "Profit/Loss",
            ];
            const colX = [12, 55, 80, 105, 130, 150, 175];

            doc.setFillColor(230, 230, 230);
            doc.rect(10, yPos - 5, 190, 8, "F");

            headers.forEach((h, i) => {
              doc.setFont("helvetica", "bold");
              safeText(h, colX[i], yPos);
            });

            yPos += 6;
            doc.setFont("helvetica", "normal");

            summary.products.forEach((product) => {
              if (yPos > 270) {
                doc.addPage();
                yPos = 20;
              }

              // Ensure all values are strings and handle undefined/null values
              safeText(
                (product.title || "N/A").substring(0, 18),
                colX[0],
                yPos,
              );
              safeText((product.SKU || "N/A").substring(0, 10), colX[1], yPos);
              safeText(
                `${(product.costPrice || 0).toLocaleString()}`,
                colX[2],
                yPos,
              );
              safeText(
                `${(
                  product.sellingPrice ||
                  product.special_price ||
                  0
                ).toLocaleString()}`,
                colX[3],
                yPos,
              );
              safeText(String(product.unitsSold || 0), colX[4], yPos);
              safeText(
                `${(product.totalRevenue || 0).toLocaleString()}`,
                colX[5],
                yPos,
              );
              safeText(
                `${(product.profit || 0).toLocaleString()}`,
                colX[6],
                yPos,
              );

              yPos += 8;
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
        setSendSuccess(result.message || "Email sent successfully!");
        handleClose();
        toast.success(result.message || "Email sent successfully!");
      } else {
        setSendError(result.error || "Failed to send email");
        toast.error(result.error || "Failed to send email");
      }
    } catch (err: any) {
      const errorMessage = err?.message || "Failed to send email";
      setSendError(errorMessage);
      toast.error(errorMessage);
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
          <StrictUserPermissionsWrapper
            permission={PERMISSIONS.DAILY_LOSS_PROFIT.CALCULATED_VALUE}
          >
            <Button
              onClick={onDownloadPDF}
              disabled={isCalculating}
              size="sm"
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
          </StrictUserPermissionsWrapper>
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
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.DAILY_LOSS_PROFIT.CALCULATED_VALUE}
      >
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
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
                  Total Revenue
                </span>
              </div>
              <p className="text-2xl font-bold text-green-900">
                ৳{summary.totalRevenue.toFixed(2)}
              </p>
            </div>

            {summary.returnPercentage > 0 && (
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="h-5 w-5 text-red-600" />
                  <span className="text-sm font-medium text-red-800">
                    Returns ({summary.returnPercentage}%)
                  </span>
                </div>
                <p className="text-2xl font-bold text-red-900">
                  ৳{summary.returnAmount.toFixed(2)}
                </p>
              </div>
            )}

            <div className="bg-emerald-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                <span className="text-sm font-medium text-emerald-800">
                  Adjusted Revenue
                </span>
              </div>
              <p className="text-2xl font-bold text-emerald-900">
                ৳{summary.adjustedRevenue.toFixed(2)}
              </p>
            </div>

            <div className="bg-orange-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-5 w-5 text-orange-600" />
                <span className="text-sm font-medium text-orange-800">
                  Cost
                </span>
              </div>
              <p className="text-2xl font-bold text-orange-900">
                ৳{(summary.totalCost - summary.returnAmount).toFixed(2)}
              </p>
            </div>

            <div
              className={`p-4 rounded-lg ${
                isProfit ? "bg-green-50" : "bg-red-50"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                {isProfit ? (
                  <TrendingUp className="h-5 w-5 text-green-600" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-red-600" />
                )}
                <span
                  className={`text-sm font-medium ${
                    isProfit ? "text-green-800" : "text-red-800"
                  }`}
                >
                  {isProfit ? "Profit" : "Loss"}
                </span>
              </div>
              <p
                className={`text-2xl font-bold ${
                  isProfit ? "text-green-900" : "text-red-900"
                }`}
              >
                ৳{Math.abs(summary.totalProfit).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                Profit Margin
              </span>
              <span
                className={`font-medium ${
                  isProfit ? "text-green-600" : "text-red-600"
                }`}
              >
                {summary.profitMargin.toFixed(2)}%
              </span>
            </div>
          </div>

          {/* Email Modal */}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Send Summary via Email</DialogTitle>
              </DialogHeader>

              <div className="flex flex-col gap-3">
                <label className="text-sm font-medium text-gray-700">
                  Recipient Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter recipient email"
                />
                {sendError && (
                  <p className="text-red-600 text-sm">{sendError}</p>
                )}
                {sendSuccess && (
                  <p className="text-green-600 text-sm">{sendSuccess}</p>
                )}
              </div>
              <DialogFooter className="flex justify-end gap-2">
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
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </StrictUserPermissionsWrapper>
    </Card>
  );
}
