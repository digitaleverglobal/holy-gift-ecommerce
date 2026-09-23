"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Loader2, PackageX } from "lucide-react";
import { formatCurrency, formatDate, getStatusColor } from "../utils/orderDetailsUtil";
import api from "@/lib/api";

interface ICompletedOrderItem {
  name: string;
  quantity: number;
}

interface ICompletedOrder {
  id: string;
  invoiceId: string;
  orderStatus: string;
  createdAt: string;
  items: ICompletedOrderItem[];
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
}

interface CompletedOrdersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId?: string | null;
  customerName?: string;
}

export function CompletedOrdersModal({
  open,
  onOpenChange,
  customerId,
  customerName,
}: CompletedOrdersModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<ICompletedOrder[]>([]);

  useEffect(() => {
    if (!open || !customerId) return;

    let cancelled = false;

    const fetchCompletedOrders = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await api.get(
          `/customers/${customerId}/completed-orders`
        );
        if (!cancelled) {
          setOrders(response.data?.data?.orders || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load completed orders."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchCompletedOrders();

    return () => {
      cancelled = true;
    };
  }, [open, customerId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Completed / Delivered Orders
            {customerName ? ` — ${customerName}` : ""}
          </DialogTitle>
          <DialogDescription>
            All orders from this customer that are marked completed or
            delivered. Click an invoice to open that order in a new tab.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading orders...
          </div>
        ) : error ? (
          <div className="py-10 text-center text-sm text-red-600">{error}</div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-sm text-gray-500">
            <PackageX className="h-8 w-8 text-gray-300" />
            No completed or delivered orders found for this customer.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <a
                        href={`/admin/order-management/${order.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                      >
                        {order.invoiceId}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-gray-600">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={`${getStatusColor(order.orderStatus)} capitalize`}
                        variant="secondary"
                      >
                        {order.orderStatus.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <ul className="space-y-0.5 text-sm text-gray-700">
                        {order.items.map((item, index) => (
                          <li key={index}>
                            {item.name}{" "}
                            <span className="text-gray-400">
                              x{item.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatCurrency(order.grandTotal)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatCurrency(order.paidAmount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
