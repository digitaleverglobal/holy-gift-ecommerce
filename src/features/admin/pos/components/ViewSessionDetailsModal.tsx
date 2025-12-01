"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { POSSession } from "../lib/api/posSessionService";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/formatCurrency";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";
import { useEffect, useState, Fragment } from "react";
import { getPOSSessionOrders } from "../lib/api/posSessionsListService";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronLeft, ChevronRight, Eye, Edit } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

interface ViewSessionDetailsModalProps {
  session: POSSession;
  isOpen: boolean;
  onClose: () => void;
}

interface OrderItem {
  _id: string;
  product_variant_id: {
    _id: string;
    product_id: {
      title: string;
      images?: string[];
    };
  };
  quantity: number;
  unit_price: number;
  grand_total: number;
  discount_amount?: number;
  return_quantity?: number;
}

interface Order {
  _id: string;
  invoice_id: string;
  customer: {
    _id: string;
    name: string;
    phone: string;
    district?: string;
    address?: string;
  };
  order_status: string;
  payment_status: string;
  grand_total: number;
  subtotal: number;
  discount_amount?: number;
  createdAt: string;
  items: OrderItem[];
}

interface SessionOrdersData {
  session: POSSession;
  orders: Order[];
  statistics: {
    totalOrders: number;
    totalSales: number;
    totalItems: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function ViewSessionDetailsModal({
  session,
  isOpen,
  onClose,
}: ViewSessionDetailsModalProps) {
  const [loading, setLoading] = useState(true);
  const [ordersData, setOrdersData] = useState<SessionOrdersData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && session._id) {
      fetchOrders(currentPage);
    }
  }, [isOpen, session._id, currentPage]);

  const fetchOrders = async (page: number) => {
    setLoading(true);
    try {
      const response = (await getPOSSessionOrders(
        session._id.toString(),
        page,
        10
      )) as { success: boolean; data: SessionOrdersData };
      if (response.success) {
        setOrdersData(response.data);
      }
    } catch (error) {
      console.error("Failed to fetch session orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateDuration = () => {
    if (!session.end_time) return "Ongoing";
    const start = new Date(session.start_time).getTime();
    const end = new Date(session.end_time).getTime();
    const diffMs = end - start;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const getStatusColor = (status: string) => {
    const statusColors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      processing: "bg-blue-100 text-blue-800",
      confirmed: "bg-green-100 text-green-800",
      delivered: "bg-green-100 text-green-800",
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      returned: "bg-orange-100 text-orange-800",
    };
    return statusColors[status] || "bg-gray-100 text-gray-800";
  };

  const getPaymentStatusColor = (status: string) => {
    const statusColors: Record<string, string> = {
      paid: "bg-green-100 text-green-800",
      unpaid: "bg-red-100 text-red-800",
      partial: "bg-yellow-100 text-yellow-800",
      refunded: "bg-purple-100 text-purple-800",
    };
    return statusColors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="min-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>POS Session Details & Orders</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Session Info Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge
                variant={session.status === "open" ? "default" : "secondary"}
              >
                {session.status.toUpperCase()}
              </Badge>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Duration</p>
              <p className="font-medium">{calculateDuration()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Opening Cash</p>
              <p className="font-medium">
                {formatCurrency(session.opening_cash)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Closing Cash</p>
              <p className="font-medium">
                {session.closing_cash !== null &&
                session.closing_cash !== undefined
                  ? formatCurrency(session.closing_cash)
                  : "-"}
              </p>
            </div>
          </div>

          <Separator />

          {/* Statistics */}
          {ordersData && (
            <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
              <div className="text-center">
                <p className="text-2xl font-bold">
                  {ordersData.statistics.totalOrders}
                </p>
                <p className="text-sm text-muted-foreground">Total Orders</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">
                  {formatCurrency(ordersData.statistics.totalSales)}
                </p>
                <p className="text-sm text-muted-foreground">Total Sales</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">
                  {ordersData.statistics.totalItems}
                </p>
                <p className="text-sm text-muted-foreground">Total Items</p>
              </div>
            </div>
          )}

          <Separator />

          {/* Orders Table */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Orders in this Session</h3>

            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : ordersData && ordersData.orders.length > 0 ? (
              <>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ordersData.orders.map((order) => (
                        <Fragment key={order._id}>
                          <TableRow>
                            <TableCell className="font-medium">
                              {order.invoice_id}
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">
                                  {order.customer.name}
                                </p>
                                {order.customer.district && (
                                  <p className="text-xs text-muted-foreground">
                                    {order.customer.district}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>{order.customer.phone}</TableCell>
                            <TableCell>{order.items.length} items</TableCell>
                            <TableCell className="font-medium">
                              {formatCurrency(order.grand_total)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={getStatusColor(order.order_status)}
                              >
                                {order.order_status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={getPaymentStatusColor(
                                  order.payment_status
                                )}
                              >
                                {order.payment_status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {format(new Date(order.createdAt), "PPp")}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setExpandedOrderId(
                                      expandedOrderId === order._id
                                        ? null
                                        : order._id
                                    )
                                  }
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                {/* <Link
                                  href={`/admin/orders/${order.invoice_id}`}
                                  target="_blank"
                                >
                                  <Button variant="ghost" size="sm">
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </Link> */}
                              </div>
                            </TableCell>
                          </TableRow>

                          {/* Expanded Order Items */}
                          {expandedOrderId === order._id && (
                            <TableRow>
                              <TableCell colSpan={9} className="bg-muted/50">
                                <div className="p-4 space-y-3">
                                  <h4 className="font-semibold text-sm">
                                    Order Items:
                                  </h4>
                                  <div className="space-y-2">
                                    {order.items.map((item) => (
                                      <div
                                        key={item._id}
                                        className="flex justify-between items-center p-2 bg-white rounded border"
                                      >
                                        <div className="flex-1">
                                          <p className="font-medium text-sm">
                                            {item.product_variant_id.product_id
                                              .title || "Product"}
                                          </p>
                                          <p className="text-xs text-muted-foreground">
                                            Qty: {item.quantity} × ৳
                                            {item.unit_price}
                                            {item.return_quantity &&
                                              item.return_quantity > 0 && (
                                                <span className="text-red-600 ml-2">
                                                  (Returned:{" "}
                                                  {item.return_quantity})
                                                </span>
                                              )}
                                          </p>
                                        </div>
                                        <div className="text-right">
                                          <p className="font-semibold">
                                            {formatCurrency(item.grand_total)}
                                          </p>
                                          {item.discount_amount &&
                                            item.discount_amount > 0 && (
                                              <p className="text-xs text-green-600">
                                                -৳{item.discount_amount} off
                                              </p>
                                            )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="pt-2 border-t">
                                    <div className="flex justify-between text-sm">
                                      <span className="text-muted-foreground">
                                        Subtotal:
                                      </span>
                                      <span>
                                        {formatCurrency(order.subtotal)}
                                      </span>
                                    </div>
                                    {order.discount_amount &&
                                      order.discount_amount > 0 && (
                                        <div className="flex justify-between text-sm text-green-600">
                                          <span>Discount:</span>
                                          <span>-৳{order.discount_amount}</span>
                                        </div>
                                      )}
                                    <div className="flex justify-between font-semibold">
                                      <span>Total:</span>
                                      <span>
                                        {formatCurrency(order.grand_total)}
                                      </span>
                                    </div>
                                  </div>
                                  {order.customer.address && (
                                    <div className="pt-2 border-t">
                                      <p className="text-sm text-muted-foreground">
                                        Delivery Address:
                                      </p>
                                      <p className="text-sm">
                                        {order.customer.address}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {ordersData.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Showing {(currentPage - 1) * 10 + 1} to{" "}
                      {Math.min(currentPage * 10, ordersData.pagination.total)}{" "}
                      of {ordersData.pagination.total} orders
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>
                      <div className="text-sm">
                        Page {currentPage} of {ordersData.pagination.totalPages}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(currentPage + 1)}
                        disabled={
                          currentPage === ordersData.pagination.totalPages
                        }
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No orders found in this session
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
