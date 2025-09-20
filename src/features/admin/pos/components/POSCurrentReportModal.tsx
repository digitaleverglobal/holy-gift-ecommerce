"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import {
  FileText,
  Package,
  RotateCcw,
  DollarSign,
  Clock,
  User,
  LogOut,
  Loader2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { POSSession, closePOSSession } from "../lib/api/posSessionService";
import { getCurrentSessionReport } from "../lib/api/customerService";

interface POSCurrentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSession: POSSession | null;
  onSessionClosed: () => void;
}

interface OrderItem {
  _id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  grand_total: number;
}

interface ReturnItem {
  _id: string;
  product_name: string;
  return_quantity: number;
  unit_price: number;
  return_amount: number;
}

export function POSCurrentReportModal({
  isOpen,
  onClose,
  activeSession,
  onSessionClosed,
}: POSCurrentReportModalProps) {
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [closingCash, setClosingCash] = useState("");

  const formatPrice = (price: number) => {
    return `${(price / 100).toFixed(2)} Tk`;
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Fetch real report data from API
  useEffect(() => {
    if (isOpen && activeSession) {
      fetchReportData();
    }
  }, [isOpen, activeSession]);

  const fetchReportData = async () => {
    if (!activeSession) return;

    setIsLoadingReport(true);
    try {
      // const response = await fetch(
      //   `/api/admin/pos-sessions/${activeSession._id}/report`
      // );

      // if (!response.ok) {
      //   throw new Error("Failed to fetch report data");
      // }
      const response = await getCurrentSessionReport(activeSession._id);
      console.log(response, "<-response");
      const reportData = response.data.report;
      // const reportData = data.data.report;

      setOrderItems(reportData.orderItems);
      setReturnItems(reportData.returnItems);
    } catch (error) {
      console.error("Error fetching report data:", error);
      toast.error("Failed to load report data");
      // Set empty arrays on error
      setOrderItems([]);
      setReturnItems([]);
    } finally {
      setIsLoadingReport(false);
    }
  };

  const calculateTotals = () => {
    const totalSales = orderItems.reduce(
      (sum, item) => sum + item.grand_total,
      0
    );
    const totalReturns = returnItems.reduce(
      (sum, item) => sum + item.return_amount,
      0
    );
    const netSales = totalSales - totalReturns;
    const cashAfterSales = (activeSession?.opening_cash || 0) + netSales;

    return {
      totalSales,
      totalReturns,
      netSales,
      cashAfterSales,
    };
  };

  const totals = calculateTotals();

  const handleCloseSession = async () => {
    if (!activeSession) return;

    if (!closingCash.trim()) {
      toast.error("Please enter closing cash amount");
      return;
    }

    const closingCashAmount = parseFloat(closingCash);
    if (isNaN(closingCashAmount) || closingCashAmount < 0) {
      toast.error("Please enter a valid closing cash amount");
      return;
    }

    setIsClosingSession(true);
    try {
      const response = await closePOSSession(activeSession._id, {
        closing_cash: Math.round(closingCashAmount * 100), // Convert to cents
        notes: "Session closed from current report",
      });

      if (response.success) {
        toast.success("POS session closed successfully!");
        onSessionClosed();
        onClose();
      }
    } catch (error: any) {
      console.error("Error closing session:", error);
      toast.error(error.message || "Failed to close POS session");
    } finally {
      setIsClosingSession(false);
    }
  };

  if (!activeSession) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="min-w-3/4 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5" />
            POS Current Report
          </DialogTitle>
        </DialogHeader>

        {isLoadingReport ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
            <span className="ml-2">Loading report...</span>
          </div>
        ) : (
          <div className="space-y-4 grid grid-cols-1 md:grid-cols-2 gap-2 ">
            <div className="col-span-1 space-y-2">
              {/* Order Items */}
              <Card className="py-2">
                <CardContent className="p-4">
                  <h3 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Order Items
                  </h3>

                  {orderItems.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">
                      No orders yet
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-gray-600 border-b pb-2">
                        <div className="col-span-2">Item</div>
                        <div className="text-center">Quantity</div>
                        <div className="text-right">Amount</div>
                      </div>

                      {/* Items */}
                      {orderItems.map((item) => (
                        <div
                          key={item._id}
                          className="grid grid-cols-4 gap-2 text-sm border-b pb-2"
                        >
                          <div className="col-span-2 font-medium">
                            {item.product_name}
                          </div>
                          <div className="text-center">
                            {item.quantity} Unit
                          </div>
                          <div className="text-right font-semibold">
                            {formatPrice(item.grand_total)}
                          </div>
                        </div>
                      ))}

                      {/* Total Sales */}
                      <div className="grid grid-cols-4 gap-2 text-sm font-bold border-t pt-2 bg-green-50 px-2 py-1 rounded">
                        <div className="col-span-3">Total Sales</div>
                        <div className="text-right text-green-600">
                          {formatPrice(totals.totalSales)}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Return Items */}
              <Card className="py-2">
                <CardContent className="p-4">
                  <h3 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                    <RotateCcw className="h-4 w-4" />
                    Return Items
                  </h3>

                  {returnItems.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">
                      No returns yet
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-gray-600 border-b pb-2">
                        <div className="col-span-2">Item</div>
                        <div className="text-center">Quantity</div>
                        <div className="text-right">Amount</div>
                      </div>

                      {/* Items */}
                      {returnItems.map((item) => (
                        <div
                          key={item._id}
                          className="grid grid-cols-4 gap-2 text-sm border-b pb-2"
                        >
                          <div className="col-span-2 font-medium">
                            {item.product_name}
                          </div>
                          <div className="text-center">
                            {item.return_quantity} Unit
                          </div>
                          <div className="text-right font-semibold text-red-600">
                            {formatPrice(item.return_amount)}
                          </div>
                        </div>
                      ))}

                      {/* Total Returns */}
                      <div className="grid grid-cols-4 gap-2 text-sm font-bold border-t pt-2 bg-red-50 px-2 py-1 rounded">
                        <div className="col-span-3">Total Sales Return</div>
                        <div className="text-right text-red-600">
                          {formatPrice(totals.totalReturns)}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            <div className=" col-span-1 space-y-2">
              {/* Session Summary */}
              <Card className="py-2">
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <Wallet className="h-4 w-4" />
                        Opening Cash
                      </span>
                      <span className="font-semibold">
                        {formatPrice(activeSession.opening_cash)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span>Cash After Sales</span>
                      <span className="font-semibold text-green-600">
                        {formatPrice(totals.cashAfterSales)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Opening Time
                      </span>
                      <span className="font-medium">
                        {formatDateTime(activeSession.start_time)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Opening By
                      </span>
                      <span className="font-medium">
                        {activeSession.opened_by?.name || "Unknown"}
                      </span>
                    </div>

                    {activeSession.notes && (
                      <div className="pt-2">
                        <span className="text-gray-600">Note:</span>
                        <p className="text-sm mt-1 p-2 bg-gray-50 rounded">
                          {activeSession.notes}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Close Session Section */}
              <Card className="border-red-200 py-2">
                <CardContent className="p-4">
                  <h3 className="font-medium text-red-800 mb-4 flex items-center gap-2">
                    <LogOut className="h-4 w-4" />
                    Close POS Session
                  </h3>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-medium text-gray-700">
                        Closing Cash Amount *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="100"
                        value={closingCash}
                        onChange={(e) => setClosingCash(e.target.value)}
                        disabled={isClosingSession}
                        className="mt-1 w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                      />
                    </div>

                    <Button
                      onClick={handleCloseSession}
                      variant="destructive"
                      className="w-full"
                      disabled={isClosingSession || !closingCash.trim()}
                    >
                      {isClosingSession ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <LogOut className="mr-2 h-4 w-4" />
                      )}
                      {isClosingSession
                        ? "Closing Session..."
                        : "Close POS Session"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
