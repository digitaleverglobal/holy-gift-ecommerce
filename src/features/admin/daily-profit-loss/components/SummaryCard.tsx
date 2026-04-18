"use client";

<<<<<<< HEAD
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
=======
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Mail } from "lucide-react";
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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

<<<<<<< HEAD
=======
interface StatCardProps {
  emoji: string;
  label: string;
  value: string;
  colorClass: string;
  valueCls?: string;
}

function StatCard({
  emoji,
  label,
  value,
  colorClass,
  valueCls,
}: StatCardProps) {
  return (
    <div className={`rounded-xl p-4 flex flex-col gap-1 border ${colorClass}`}>
      <div className="flex items-center gap-1.5">
        <span className="text-lg leading-none">{emoji}</span>
        <span className="text-xs font-medium text-gray-600 leading-tight">
          {label}
        </span>
      </div>
      <p
        className={`text-xl font-bold tracking-tight mt-1 ${valueCls ?? "text-gray-900"}`}
      >
        {value}
      </p>
    </div>
  );
}

>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            Add products and click calculate to see summary
=======
      <Card className="border-dashed">
        <CardContent className="p-10 text-center">
          <span className="text-4xl block mb-3">📊</span>
          <p className="text-muted-foreground text-sm">
            Add products and click Calculate to see the daily summary
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
          </p>
        </CardContent>
      </Card>
    );
  }

  const isProfit = summary.totalProfit >= 0;
<<<<<<< HEAD

  // Helper to send email
=======
  const hasReturns = summary.returnPercentage > 0;
  const productCosts =
    summary.totalCost - summary.marketingSpends - summary.otherExpenses;

>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
  const handleSendEmail = async () => {
    setSending(true);
    setSendError("");
    setSendSuccess("");
    try {
<<<<<<< HEAD
      // Dynamically load jsPDF and generate PDF as Blob
=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
      const pdfBlob = await new Promise<Blob>((resolve, reject) => {
        const script = document.createElement("script");
        script.src =
          "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
        script.onload = () => {
          try {
            const { jsPDF } = (window as any).jspdf;
            const doc = new jsPDF();

<<<<<<< HEAD
            // Helper function to safely add text
=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            const safeText = (
              text: any,
              x: number,
              y: number,
              options?: any,
            ) => {
              const str = String(text || "");
<<<<<<< HEAD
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
=======
              if (options?.align === "center") {
                doc.text(str, x - doc.getTextWidth(str) / 2, y);
              } else if (options?.align === "right") {
                doc.text(str, x - doc.getTextWidth(str), y);
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
              } else {
                doc.text(str, x, y);
              }
            };

<<<<<<< HEAD
            // === Header Section ===
            doc.setFont("helvetica", "bold");
            doc.setFontSize(22);
            safeText("Daily Profit/Loss Report", 105, 20, {
              align: "center",
            });

=======
            doc.setFont("helvetica", "bold");
            doc.setFontSize(22);
            safeText("Daily Profit/Loss Report", 105, 20, { align: "center" });
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD

            // Draw separator line
            doc.setDrawColor(150);
            doc.line(10, 40, 200, 40);

            // === Summary Section ===
=======
            doc.setDrawColor(150);
            doc.line(10, 40, 200, 40);

>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            let yPos = 50;
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            safeText("Summary", 10, yPos);
<<<<<<< HEAD

=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            yPos += 10;
            doc.setFontSize(12);
            doc.setFont("helvetica", "normal");

            const summaryData = [
              ["Total Products", String(summary.totalProducts)],
              ["Total Revenue", `BDT ${summary.totalRevenue.toLocaleString()}`],
<<<<<<< HEAD
              ...(summary.returnPercentage > 0
=======
              ...(hasReturns
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
                ? [
                    [
                      "Returns (" + summary.returnPercentage + "%)",
                      `BDT ${summary.returnAmount.toLocaleString()}`,
                    ],
                  ]
                : []),
<<<<<<< HEAD
              ...(summary.returnPercentage > 0
=======
              ...(hasReturns
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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

<<<<<<< HEAD
            // Draw summary box
            doc.setDrawColor(200);
            doc.rect(10, yPos - 6, 190, summaryData.length * 10 + 4);

=======
            doc.setDrawColor(200);
            doc.rect(10, yPos - 6, 190, summaryData.length * 10 + 4);
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            summaryData.forEach(([label, value], i) => {
              const rowY = yPos + i * 10;
              doc.setFont("helvetica", "bold");
              safeText(label + ":", 15, rowY);
              doc.setFont("helvetica", "normal");
              safeText(value, 190, rowY, { align: "right" });
            });

<<<<<<< HEAD
            // === Products Table ===
=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            yPos += summaryData.length * 10 + 20;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(16);
            safeText("Product Details", 10, yPos);
<<<<<<< HEAD

            yPos += 10;
            doc.setFontSize(10);

            // Table headers with better spacing
=======
            yPos += 10;
            doc.setFontSize(10);

>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD

            doc.setFillColor(230, 230, 230);
            doc.rect(10, yPos - 5, 190, 8, "F");

=======
            doc.setFillColor(230, 230, 230);
            doc.rect(10, yPos - 5, 190, 8, "F");
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            headers.forEach((h, i) => {
              doc.setFont("helvetica", "bold");
              safeText(h, colX[i], yPos);
            });

            yPos += 6;
            doc.setFont("helvetica", "normal");
<<<<<<< HEAD

=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            summary.products.forEach((product) => {
              if (yPos > 270) {
                doc.addPage();
                yPos = 20;
              }
<<<<<<< HEAD

              // Ensure all values are strings and handle undefined/null values
=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD
                `${(
                  product.sellingPrice ||
                  product.special_price ||
                  0
                ).toLocaleString()}`,
=======
                `${(product.sellingPrice || product.special_price || 0).toLocaleString()}`,
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD

              yPos += 8;
            });

            // Get PDF as Blob
            const pdfBlob = doc.output("blob");
            resolve(pdfBlob);
=======
              yPos += 8;
            });

            resolve(doc.output("blob"));
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
          } catch (err) {
            reject(err);
          }
        };
        script.onerror = reject;
        document.head.appendChild(script);
      });

<<<<<<< HEAD
      // Prepare form data
=======
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD
      const errorMessage = err?.message || "Failed to send email";
      setSendError(errorMessage);
      toast.error(errorMessage);
=======
      const msg = err?.message || "Failed to send email";
      setSendError(msg);
      toast.error(msg);
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD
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
=======
    <Card className="overflow-hidden shadow-sm pt-0 gap-0">
      {/* Gradient header band */}
      <div
        className={`px-6 py-4 ${
          isProfit
            ? "bg-gradient-to-r from-green-500 to-emerald-600"
            : "bg-gradient-to-r from-red-500 to-rose-600"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-white/80 text-xs font-medium uppercase tracking-wider mb-0.5">
              Daily Summary
            </p>
            <h2 className="text-white text-lg font-bold flex items-center gap-2">
              {isProfit ? "📈" : "📉"}
              {new Date(summary.date).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </h2>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.DAILY_LOSS_PROFIT.CALCULATED_VALUE}
            >
              <Button
                onClick={onDownloadPDF}
                disabled={isCalculating}
                size="sm"
                className="bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-sm gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
            </StrictUserPermissionsWrapper>
            <Button
              onClick={() => setOpen(true)}
              disabled={isCalculating}
              size="sm"
              className="bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-sm gap-1.5"
            >
              <Mail className="h-3.5 w-3.5" />
              Email
            </Button>
          </div>
        </div>
      </div>

      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.DAILY_LOSS_PROFIT.CALCULATED_VALUE}
      >
        <CardContent className="p-5 space-y-5">
          {/* Stat cards grid */}
          <div
            className={`grid gap-3 ${
              hasReturns
                ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6"
                : "grid-cols-2 sm:grid-cols-4"
            }`}
          >
            <StatCard
              emoji="📦"
              label="Products"
              value={String(summary.totalProducts)}
              colorClass="bg-blue-50 border-blue-100"
              valueCls="text-blue-900"
            />
            <StatCard
              emoji="💰"
              label="Gross Revenue"
              value={`৳${summary.totalRevenue.toFixed(2)}`}
              colorClass="bg-green-50 border-green-100"
              valueCls="text-green-900"
            />
            {hasReturns && (
              <StatCard
                emoji="🔄"
                label={`Returns (${summary.returnPercentage}%)`}
                value={`৳${summary.returnAmount.toFixed(2)}`}
                colorClass="bg-red-50 border-red-100"
                valueCls="text-red-700"
              />
            )}
            {hasReturns && (
              <StatCard
                emoji="💵"
                label="Net Revenue"
                value={`৳${summary.adjustedRevenue.toFixed(2)}`}
                colorClass="bg-emerald-50 border-emerald-100"
                valueCls="text-emerald-900"
              />
            )}
            <StatCard
              emoji="💸"
              label="Total Cost"
              value={`৳${summary.totalCost.toFixed(2)}`}
              colorClass="bg-orange-50 border-orange-100"
              valueCls="text-orange-900"
            />
            <StatCard
              emoji={isProfit ? "📈" : "📉"}
              label={isProfit ? "Net Profit" : "Net Loss"}
              value={`৳${Math.abs(summary.totalProfit).toFixed(2)}`}
              colorClass={
                isProfit
                  ? "bg-green-50 border-green-200"
                  : "bg-red-50 border-red-200"
              }
              valueCls={isProfit ? "text-green-700" : "text-red-700"}
            />
          </div>

          {/* Profit margin badge */}
          <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-100">
            <span className="text-sm text-gray-500 flex items-center gap-1.5">
              🎯 <span>Profit Margin</span>
            </span>
            <span
              className={`text-sm font-bold px-3 py-0.5 rounded-full ${
                isProfit
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {summary.profitMargin.toFixed(2)}%
            </span>
          </div>

          {/* Calculation Breakdown */}
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-200">
              <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                🧮 Calculation Breakdown
              </h4>
            </div>

            <div className="p-4 space-y-2 text-sm">
              {/* Gross Revenue row */}
              <div className="flex justify-between items-baseline">
                <span className="text-gray-700 font-medium">
                  Gross Revenue
                  <span className="text-xs text-gray-400 font-normal ml-1.5">
                    (selling price × units sold)
                  </span>
                </span>
                <span className="font-semibold tabular-nums">
                  ৳{summary.totalRevenue.toFixed(2)}
                </span>
              </div>

              {/* Returns block */}
              {hasReturns && (
                <div className="rounded-lg bg-red-50 border border-red-100 p-3 space-y-1.5">
                  <div className="flex justify-between font-medium text-red-700">
                    <span>
                      🔄 Return Deduction&nbsp;
                      <span className="font-normal text-xs">
                        ({summary.returnPercentage}% applied per product)
                      </span>
                    </span>
                    <span className="tabular-nums">
                      −৳{summary.returnAmount.toFixed(2)}
                    </span>
                  </div>
                  {summary.products.map((p) =>
                    (p.returnAmount ?? 0) > 0 ? (
                      <div
                        key={p._id}
                        className="flex justify-between text-xs text-red-500 pl-3"
                      >
                        <span className="truncate max-w-[62%]">
                          {p.title}&nbsp;·&nbsp;৳{p.totalRevenue.toFixed(2)} ×{" "}
                          {summary.returnPercentage}%
                        </span>
                        <span className="tabular-nums flex-shrink-0">
                          −৳{(p.returnAmount ?? 0).toFixed(2)}
                        </span>
                      </div>
                    ) : null,
                  )}
                  <div className="flex justify-between font-semibold text-emerald-700 border-t border-red-200 pt-1.5">
                    <span>💵 Net Revenue (after returns)</span>
                    <span className="tabular-nums">
                      ৳{summary.adjustedRevenue.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {/* Cost block */}
              <div className="rounded-lg bg-orange-50 border border-orange-100 p-3 space-y-1.5">
                <div className="flex justify-between font-medium text-orange-700">
                  <span>💸 Total Cost</span>
                  <span className="tabular-nums">
                    −৳{summary.totalCost.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-orange-500 pl-3">
                  <span>Product costs (cost × units per product)</span>
                  <span className="tabular-nums">
                    ৳{productCosts.toFixed(2)}
                  </span>
                </div>
                {summary.marketingSpends > 0 && (
                  <div className="flex justify-between text-xs text-orange-500 pl-3">
                    <span>📢 Marketing Spends</span>
                    <span className="tabular-nums">
                      ৳{summary.marketingSpends.toFixed(2)}
                    </span>
                  </div>
                )}
                {summary.otherExpenses > 0 && (
                  <div className="flex justify-between text-xs text-orange-500 pl-3">
                    <span>📋 Other Expenses</span>
                    <span className="tabular-nums">
                      ৳{summary.otherExpenses.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              {/* Result line */}
              <div
                className={`flex justify-between items-baseline font-bold text-base border-t-2 pt-2 ${
                  isProfit
                    ? "border-green-300 text-green-700"
                    : "border-red-300 text-red-700"
                }`}
              >
                <span>
                  {isProfit ? "📈" : "📉"} Net {isProfit ? "Profit" : "Loss"}
                  <span className="text-xs font-normal ml-1.5 text-gray-500">
                    = {hasReturns ? "Net Revenue" : "Revenue"} − Total Cost
                  </span>
                </span>
                <span className="tabular-nums">
                  {isProfit ? "" : "−"}৳
                  {Math.abs(summary.totalProfit).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-xs text-gray-400">
                <span>
                  🎯 Margin = Net {isProfit ? "Profit" : "Loss"} ÷{" "}
                  {hasReturns ? "Net Revenue" : "Revenue"} × 100
                </span>
                <span className="font-medium text-gray-600 tabular-nums">
                  {summary.profitMargin.toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </StrictUserPermissionsWrapper>

      {/* Email Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>✉️ Send Summary via Email</DialogTitle>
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
            {sendError && <p className="text-red-600 text-sm">{sendError}</p>}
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
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
    </Card>
  );
}
