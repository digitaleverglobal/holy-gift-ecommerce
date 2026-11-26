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
  User,
  Calendar,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Edit,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { useRouter } from "next/navigation";
import { IOrderPayment } from "../../order-details/types/order-details";
import {
  adjustPaymentOnAddPayment,
  updatePayment,
  deletePayment,
} from "../../order-details/server/adjustPaymentOnAddPayment";
import {
  formatCurrency,
  formatDate,
  getPaymentMethodColor,
} from "../../order-details/utils/orderDetailsUtil";

interface IOrderPaymentsSectionProps {
  payments: IOrderPayment[];
  orderId: string;
}

export function CODOrderPaymentsSection({
  payments,
  orderId,
}: IOrderPaymentsSectionProps) {
  const router = useRouter();
  const can = useCan();
  const canAddPayment = can(PERMISSIONS.ORDER.ADD_PAYMENT);
  const canEditPayment = can(PERMISSIONS.ORDER.PAYMENT_EDIT);
  const canDeletePayment = can(PERMISSIONS.ORDER.PAYMENT_DELETE);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [deletingPaymentId, setDeletingPaymentId] = useState<string | null>(
    null
  );
  const [isUpdating, setIsUpdating] = useState(false);

  const handleEditPayment = (payment: IOrderPayment) => {
    setEditingPaymentId(payment.id);
    setPaymentAmount(payment.amount.toString());
    setPaymentMethod(payment.payment_method || "");
    setPaymentNote(payment.note || "");
    setIsAddingPayment(true);
  };

  const handleCancelEdit = () => {
    setEditingPaymentId(null);
    setPaymentAmount("");
    setPaymentMethod("");
    setPaymentNote("");
    setIsAddingPayment(false);
  };

  const handleDeletePayment = async () => {
    if (!deletingPaymentId) return;

    setIsUpdating(true);
    await deletePayment(deletingPaymentId, orderId)
      .then((res) => {
        if (!res.success) {
          toast.error(res.error || "Failed to delete payment");
          return;
        }
        toast.success("Payment deleted successfully");
        router.refresh();
      })
      .catch((error) => {
        toast.error(error.message || "Failed to delete payment");
      })
      .finally(() => {
        setDeletingPaymentId(null);
        setIsUpdating(false);
      });
  };

  const handleAddPayment = async () => {
    if (!paymentAmount || !paymentMethod) return;

    setIsUpdating(true);

    if (editingPaymentId) {
      // Update existing payment
      await updatePayment(
        editingPaymentId,
        orderId,
        parseFloat(paymentAmount),
        paymentMethod,
        paymentNote || ""
      )
        .then((res) => {
          if (!res.success) {
            toast.error(res.error || "Failed to update payment");
            return;
          }
          toast.success("Payment updated successfully");
          router.refresh();
        })
        .catch((error) => {
          toast.error(error.message || "Failed to update payment");
        })
        .finally(() => {
          setPaymentAmount("");
          setPaymentMethod("");
          setPaymentNote("");
          setIsAddingPayment(false);
          setEditingPaymentId(null);
          setIsUpdating(false);
        });
    } else {
      // Add new payment
      await adjustPaymentOnAddPayment(
        orderId,
        parseFloat(paymentAmount),
        paymentMethod,
        paymentNote || ""
      )
        .then((res) => {
          if (!res.success) {
            toast.error(res.error || "Failed to add payment");
            return;
          }
          toast.success("Payment added successfully");
          router.refresh();
        })
        .catch((error) => {
          toast.error(error.message || "Failed to add payment");
        })
        .finally(() => {
          setPaymentAmount("");
          setPaymentMethod("");
          setPaymentNote("");
          setIsAddingPayment(false);
          setIsUpdating(false);
        });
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
              <Badge className="bg-green-100 text-green-800">
                Total: {formatCurrency(totalPayments)}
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
                  disabled={!paymentAmount || !paymentMethod || isUpdating}
                >
                  {isUpdating
                    ? "Processing..."
                    : editingPaymentId
                    ? "Update Payment"
                    : "Add Payment"}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancelEdit}
                  size="sm"
                  disabled={isUpdating}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : canAddPayment ? (
            <Button
              variant="outline"
              onClick={() => setIsAddingPayment(true)}
              className="w-full border-dashed"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Payment
            </Button>
          ) : null}

          {/* Payments List */}
          {payments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CreditCard className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No payments recorded yet</p>
              <p className="text-sm">Payment history will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((payment, index) => (
                <div
                  key={payment.id}
                  className={`p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-all duration-300 ease-in-out ${
                    isCollapsed
                      ? "transform translate-y-2 opacity-0"
                      : "transform translate-y-0 opacity-100"
                  }`}
                  style={{
                    transitionDelay: isCollapsed ? "0ms" : `${index * 50}ms`,
                  }}
                >
                  {/* Line 1: Amount, Method, Created By */}
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <span className="text-lg font-semibold text-gray-900">
                      {formatCurrency(payment.amount)}
                    </span>
                    <Badge
                      className={getPaymentMethodColor(
                        payment.payment_method || ""
                      )}
                    >
                      {payment.payment_method || "Unknown"}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <User className="h-3 w-3" />
                      <span>{payment.created_by.name}</span>
                    </div>
                  </div>

                  {/* Line 2: Note (optional) */}
                  {payment.note && payment.note.trim().length > 0 && (
                    <p className="text-sm text-gray-800 whitespace-pre-wrap mb-2">
                      {payment.note}
                    </p>
                  )}

                  {/* Line 3: Date and Actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDate(payment.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {canEditPayment && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditPayment(payment)}
                          className="h-7 px-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                          disabled={isUpdating}
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                      )}
                      {canDeletePayment && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingPaymentId(payment.id)}
                          className="h-7 px-2 text-red-600 hover:text-red-800 hover:bg-red-50"
                          disabled={isUpdating}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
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
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deletingPaymentId}
        onOpenChange={(open) => !open && setDeletingPaymentId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this payment? This will adjust the
              order's paid and due amounts accordingly.
              <br />
              <br />
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePayment}
              disabled={isUpdating}
              className="bg-red-600 hover:bg-red-700"
            >
              {isUpdating ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
