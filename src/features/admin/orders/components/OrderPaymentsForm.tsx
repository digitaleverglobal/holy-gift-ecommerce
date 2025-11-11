"use client";

import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CreditCard,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Banknote,
} from "lucide-react";
import { format } from "date-fns";
import {
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
  FieldErrors,
} from "react-hook-form";
import { OrderFormData } from "../types/order-form";

interface OrderPayment {
  id: string;
  amount: number;
  payment_method: string;
  note?: string;
  date: string;
}

interface OrderPaymentsFormProps {
  register: UseFormRegister<OrderFormData>;
  setValue: UseFormSetValue<OrderFormData>;
  watch: UseFormWatch<OrderFormData>;
  errors: FieldErrors<OrderFormData>;
  payments: OrderPayment[];
  onPaymentsChange: (payments: OrderPayment[]) => void;
  grandTotal: number;
}

export function OrderPaymentsForm({
  register,
  setValue,
  watch,
  errors,
  payments,
  onPaymentsChange,
  grandTotal,
}: OrderPaymentsFormProps) {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  const paymentMethods = [
    { value: "cash", label: "Cash" },
    { value: "bkash", label: "bKash" },
    { value: "nagad", label: "Nagad" },
    { value: "rocket", label: "Rocket" },
    { value: "bank", label: "Bank Transfer" },
    { value: "card", label: "Card Payment" },
  ];

  const totalPayments = useMemo(() => {
    return payments.reduce((sum, payment) => sum + payment.amount, 0);
  }, [payments]);

  const remainingDue = useMemo(() => {
    return Math.max(0, grandTotal - totalPayments);
  }, [grandTotal, totalPayments]);

  const handleAddPayment = () => {
    if (!paymentAmount || !paymentMethod) return;

    const amount = parseFloat(paymentAmount);
    if (amount <= 0 || amount > remainingDue) {
      return;
    }

    const newPayment: OrderPayment = {
      id: Date.now().toString(),
      amount: amount,
      payment_method: paymentMethod,
      note: paymentNote || "",
      date: new Date().toISOString(),
    };

    const updatedPayments = [...payments, newPayment];
    onPaymentsChange(updatedPayments);

    // Update advance payment in form
    setValue("advancePayment", totalPayments + amount);
    setValue("due", grandTotal - (totalPayments + amount));

    // Reset form
    setPaymentAmount("");
    setPaymentMethod("");
    setPaymentNote("");
    setIsAddingPayment(false);
  };

  const handleRemovePayment = (paymentId: string) => {
    const updatedPayments = payments.filter((p) => p.id !== paymentId);
    onPaymentsChange(updatedPayments);

    // Update advance payment in form
    const newTotalPayments = updatedPayments.reduce(
      (sum, payment) => sum + payment.amount,
      0
    );
    setValue("advancePayment", newTotalPayments);
    setValue("due", grandTotal - newTotalPayments);
  };

  return (
    <Card>
      <CardHeader
        className="cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Order Payments ({payments.length})
          </div>
          <div className="flex items-center gap-2">
            {payments.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                Total: ৳{totalPayments.toFixed(2)}
              </Badge>
            )}
            <div className="transition-transform duration-200 ease-in-out">
              {isCollapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </div>
          </div>
        </CardTitle>
      </CardHeader>

      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isCollapsed ? "max-h-0 opacity-0" : "max-h-[2000px] opacity-100"
        }`}
      >
        <CardContent className="space-y-4 transition-all duration-300 ease-in-out">
          {/* Payment Summary */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Grand Total</p>
                <p className="font-semibold text-lg">
                  ৳{grandTotal.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Total Paid</p>
                <p className="font-semibold text-lg text-green-600">
                  ৳{totalPayments.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Due Amount</p>
                <p className="font-semibold text-lg text-red-600">
                  ৳{remainingDue.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Add New Payment Section */}
          {isAddingPayment ? (
            <div className="bg-gray-50 p-4 rounded-lg border space-y-4">
              <h4 className="font-medium text-gray-900">Add New Payment</h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Amount *
                  </label>
                  <Input
                    type="number"
                    placeholder="Enter amount"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    min="0"
                    max={remainingDue}
                    step="0.01"
                  />
                  {parseFloat(paymentAmount) > remainingDue && (
                    <p className="text-xs text-red-500 mt-1">
                      Amount cannot exceed due amount (৳
                      {remainingDue.toFixed(2)})
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method *
                  </label>
                  <Select
                    value={paymentMethod}
                    onValueChange={setPaymentMethod}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map((method) => (
                        <SelectItem key={method.value} value={method.value}>
                          {method.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Note or Reference
                </label>
                <Textarea
                  placeholder="Payment note or reference..."
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={handleAddPayment}
                  disabled={
                    !paymentAmount ||
                    !paymentMethod ||
                    parseFloat(paymentAmount) <= 0 ||
                    parseFloat(paymentAmount) > remainingDue
                  }
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Payment
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsAddingPayment(false);
                    setPaymentAmount("");
                    setPaymentMethod("");
                    setPaymentNote("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddingPayment(true)}
              disabled={remainingDue <= 0}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Payment{" "}
              {remainingDue > 0 && `(৳${remainingDue.toFixed(2)} due)`}
            </Button>
          )}

          {/* Payments List */}
          {payments.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <Banknote className="h-12 w-12 text-gray-300 mx-auto mb-2" />
              <p>No payments added yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="bg-white border rounded-lg p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-semibold text-lg text-green-600">
                        ৳{payment.amount.toFixed(2)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {paymentMethods.find(
                          (m) => m.value === payment.payment_method
                        )?.label || payment.payment_method}
                      </Badge>
                    </div>
                    {payment.note && (
                      <p className="text-sm text-gray-600 mb-1">
                        {payment.note}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      {format(new Date(payment.date), "MMM dd, yyyy, h:mm a")}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemovePayment(payment.id)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-900">
                    Total Payments:
                  </span>
                  <span className="font-bold text-lg text-blue-600">
                    ৳{totalPayments.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}
