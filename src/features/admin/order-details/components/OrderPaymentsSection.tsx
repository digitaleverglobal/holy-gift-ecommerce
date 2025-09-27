"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CreditCard,
  Plus,
  Edit,
  Trash2,
  User,
  Calendar,
  DollarSign,
  Save,
  X,
} from "lucide-react";
import type { OrderPayment } from "../types/order-details";

interface OrderPaymentsSectionProps {
  payments: OrderPayment[];
  onAddPayment: (payment: {
    amount: number;
    method: string;
    note?: string;
  }) => void;
}

export function OrderPaymentsSection({
  payments,
  onAddPayment,
}: OrderPaymentsSectionProps) {
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editingAmount, setEditingAmount] = useState("");
  const [editingMethod, setEditingMethod] = useState("");

  const handleAddPayment = () => {
    if (!paymentAmount || !paymentMethod) return;

    onAddPayment({
      amount: parseFloat(paymentAmount),
      method: paymentMethod,
      note: paymentNote || undefined,
    });

    setPaymentAmount("");
    setPaymentMethod("");
    setPaymentNote("");
    setIsAddingPayment(false);
  };

  const handleEditPayment = (paymentId: string) => {
    const payment = payments.find((p) => p.id === paymentId);
    if (payment) {
      setEditingPaymentId(paymentId);
      setEditingAmount(payment.amount.toString());
      setEditingMethod(payment.paymentMethod || "");
    }
  };

  const handleSaveEdit = () => {
    // In a real app, you'd call an onUpdatePayment prop
    console.log("Update payment:", editingPaymentId, {
      amount: parseFloat(editingAmount),
      method: editingMethod,
    });
    setEditingPaymentId(null);
    setEditingAmount("");
    setEditingMethod("");
  };

  const handleDeletePayment = (paymentId: string) => {
    // In a real app, you'd call an onDeletePayment prop
    console.log("Delete payment:", paymentId);
  };

  const formatCurrency = (amount: number) => {
    return `৳${amount.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getPaymentMethodColor = (method: string) => {
    switch (method.toLowerCase()) {
      case "cash":
        return "bg-green-100 text-green-800";
      case "bkash":
        return "bg-pink-100 text-pink-800";
      case "nagad":
        return "bg-orange-100 text-orange-800";
      case "rocket":
        return "bg-purple-100 text-purple-800";
      case "bank":
        return "bg-blue-100 text-blue-800";
      case "card":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const paymentMethods = [
    { value: "cash", label: "Cash" },
    { value: "bkash", label: "bKash" },
    { value: "nagad", label: "Nagad" },
    { value: "rocket", label: "Rocket" },
    { value: "bank", label: "Bank Transfer" },
    { value: "card", label: "Card Payment" },
  ];

  const totalPayments = payments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Order Payments ({payments.length})
          {payments.length > 0 && (
            <div className="ml-auto">
              <Badge className="bg-green-100 text-green-800">
                Total: {formatCurrency(totalPayments)}
              </Badge>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add New Payment Section */}
        {isAddingPayment ? (
          <div className="space-y-4 p-4 border border-dashed border-gray-300 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="paymentAmount">Amount*</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="paymentAmount"
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Payment Method*</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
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

            <div className="space-y-2">
              <Label htmlFor="paymentNote">Note (Optional)</Label>
              <Textarea
                id="paymentNote"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                placeholder="Payment note or reference..."
                rows={2}
                className="resize-none"
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleAddPayment}
                size="sm"
                disabled={!paymentAmount || !paymentMethod}
              >
                Add Payment
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddingPayment(false);
                  setPaymentAmount("");
                  setPaymentMethod("");
                  setPaymentNote("");
                }}
                size="sm"
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="outline"
            onClick={() => setIsAddingPayment(true)}
            className="w-full border-dashed"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Payment
          </Button>
        )}

        {/* Payments List */}
        {payments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CreditCard className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No payments recorded yet</p>
            <p className="text-sm">Payment history will appear here</p>
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold text-gray-900">
                        {formatCurrency(payment.amount)}
                      </span>
                      <Badge
                        className={getPaymentMethodColor(
                          payment.paymentMethod || ""
                        )}
                      >
                        {payment.paymentMethod || "Unknown"}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        <span>{payment.addedBy.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(payment.date)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleEditPayment(payment.id)}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => handleDeletePayment(payment.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                {editingPaymentId === payment.id ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label>Amount</Label>
                        <Input
                          type="number"
                          value={editingAmount}
                          onChange={(e) => setEditingAmount(e.target.value)}
                          step="0.01"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Payment Method</Label>
                        <Select
                          value={editingMethod}
                          onValueChange={setEditingMethod}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {paymentMethods.map((method) => (
                              <SelectItem
                                key={method.value}
                                value={method.value}
                              >
                                {method.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button onClick={handleSaveEdit} size="sm">
                        <Save className="h-3 w-3 mr-2" />
                        Save Changes
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditingPaymentId(null);
                          setEditingAmount("");
                          setEditingMethod("");
                        }}
                        size="sm"
                      >
                        <X className="h-3 w-3 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}

            {/* Total Summary */}
            <Separator />
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="font-semibold text-gray-900">
                Total Payments:
              </span>
              <span className="text-lg font-bold text-green-600">
                {formatCurrency(totalPayments)}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
