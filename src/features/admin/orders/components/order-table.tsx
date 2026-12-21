"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  ChevronLeft,
  ChevronRight,
  Phone,
  MessageCircle,
  Copy,
  Search,
  Printer,
  BarChart3,
  FileText,
  RefreshCw,
  PhoneIncoming,
} from "lucide-react";
import { Order } from "../types/order";
import { useRouter } from "next/navigation";
import { copyToClipboard } from "@/utils/copyUtils";
import { CrossSellBadge } from "@/components/Shared/CrossSellBadge";

interface OrderTableProps {
  orders: Order[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function OrderTable({
  orders,
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  searchQuery,
  onSearchChange,
}: OrderTableProps) {
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [isSendingIVR, setIsSendingIVR] = useState(false);

  const router = useRouter();

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedOrders(orders.map((order) => order.id));
    } else {
      setSelectedOrders([]);
    }
  };

  const handleSelectOrder = (orderId: string, checked: boolean) => {
    if (checked) {
      setSelectedOrders((prev) => [...prev, orderId]);
    } else {
      setSelectedOrders((prev) => prev.filter((id) => id !== orderId));
    }
  };

  const handleCopyPhone = (phone: string) => {
    copyToClipboard(phone);
  };

  const handleWhatsApp = (phone: string) => {
    window.open(`https://wa.me/${phone.replace("+", "")}`, "_blank");
  };

  const handleCall = (phone: string) => {
    window.open(`tel:${phone}`, "_self");
  };

  const handleSendIVRCall = async () => {
    setIsSendingIVR(true);
    try {
      const response = await fetch("/api/admin/ivr/send-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_ids: selectedOrders }),
      });

      const data = await response.json();

      if (data.success) {
        alert(
          `IVR calls initiated:\n- Success: ${data.succeeded}\n- Failed: ${data.failed}`,
        );
        if (data.succeeded > 0) {
          setSelectedOrders([]);
        }
      } else {
        alert(data.error?.message || "Failed to send IVR calls");
      }
    } catch (error) {
      alert("Failed to send IVR calls");
    } finally {
      setIsSendingIVR(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      delivered: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      completed: "bg-blue-100 text-blue-800",
      confirmed: "bg-yellow-100 text-yellow-800",
      processing: "bg-purple-100 text-purple-800",
      pending: "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  const getPaymentStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      full_paid: "text-green-600",
      full_due: "text-red-600",
      semi_paid: "text-yellow-600",
    };
    return colors[status] || "text-gray-600";
  };

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="space-y-4">
      {/* Search and Actions */}
      <Card className="">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 max-w-md ">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search orders..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
            {selectedOrders.length > 0 && (
              <div className="flex items-center gap-2">
                <Badge variant="default">
                  {selectedOrders.length} selected
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedOrders([])}
                >
                  Clear selection
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Order Table */}
      <Card>
        <CardContent className="p-0 ">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        selectedOrders.length === orders.length &&
                        orders.length > 0
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Notes</TableHead>
                  <TableHead className="font-semibold min-w-[200px]">
                    Invoice
                  </TableHead>
                  <TableHead className="font-semibold min-w-[250px]">
                    Name & Number
                  </TableHead>
                  <TableHead className="font-semibold min-w-[200px]">
                    Date
                  </TableHead>
                  <TableHead className="font-semibold min-w-[250px]">
                    Courier
                  </TableHead>
                  <TableHead className="font-semibold min-w-[150px]">
                    Total
                  </TableHead>
                  <TableHead className="font-semibold">Employee</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow
                    onClick={() =>
                      router.push(
                        `/admin/order-management/orders/all-orders/${order.id}`,
                      )
                    }
                    key={order.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <TableCell>
                      <Checkbox
                        checked={selectedOrders.includes(order.id)}
                        onCheckedChange={(checked) =>
                          handleSelectOrder(order.id, checked as boolean)
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(order.status)}>
                        {order.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-gray-600 max-w-[150px] truncate">
                        {order.notes}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        <div className="font-mono text-sm font-medium">
                          {order.invoiceId}
                        </div>
                        <div className="space-y-1">
                          {order.items.slice(0, 2).map((item, index) => (
                            <div key={index} className="text-xs text-gray-600">
                              {item.quantity}x {item.productName} - ৳
                              {item.afterDiscount}
                            </div>
                          ))}
                          {order.items.length > 2 && (
                            <div className="text-xs text-gray-500">
                              +{order.items.length - 2} more items
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        <div className="font-medium text-gray-900">
                          {order.customerName}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600">
                            {order.customerPhone}
                          </span>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 hover:bg-blue-50"
                              onClick={() => handleCall(order.customerPhone)}
                            >
                              <Phone className="h-3 w-3 text-blue-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 hover:bg-green-50"
                              onClick={() =>
                                handleWhatsApp(order.customerPhone)
                              }
                            >
                              <MessageCircle className="h-3 w-3 text-green-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 hover:bg-gray-50"
                              onClick={() =>
                                handleCopyPhone(order.customerPhone)
                              }
                            >
                              <Copy className="h-3 w-3 text-gray-600" />
                            </Button>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {order.orderSource.replace("_", " ")}
                        </Badge>
                        <CrossSellBadge
                          hasAdditionalProducts={order.has_additional_products}
                          saleType={order.sale_type}
                          additionalProductsAmount={
                            order.additional_products_amount
                          }
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1 text-sm">
                        <div>
                          Created:{" "}
                          {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                        <div>
                          Updated:{" "}
                          {new Date(order.updatedAt).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500">
                          By: {order.updatedBy}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        <div className="font-medium capitalize">
                          {order.courier.name}
                        </div>
                        <div className="text-sm">
                          <div>Status: {order.courier.status}</div>
                          {order.courier.submittedAt && (
                            <div className="text-xs text-gray-500">
                              Submitted:{" "}
                              {new Date(
                                order.courier.submittedAt,
                              ).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>Success Rate</span>
                            <span>{order.courierSuccessRate}%</span>
                          </div>
                          <Progress
                            value={order.courierSuccessRate}
                            className="h-1"
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1 text-sm">
                        <div className="font-medium">
                          ৳{order.pricing.total}
                        </div>
                        <div className="text-xs text-gray-600">
                          Less: ৳{order.pricing.discount}
                        </div>
                        <div
                          className={`text-xs font-medium ${getPaymentStatusColor(
                            order.paymentStatus,
                          )}`}
                        >
                          Paid: ৳{order.pricing.paid}
                        </div>
                        <div className="text-xs text-red-600">
                          Due: ৳{order.pricing.due}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-gray-900">
                        {order.assignedEmployee}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div>
                Showing {startItem} to {endItem} of {totalItems} orders
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum =
                    currentPage <= 3 ? i + 1 : currentPage - 2 + i;
                  if (pageNum > totalPages) return null;

                  return (
                    <Button
                      key={pageNum}
                      variant={pageNum === currentPage ? "default" : "ghost"}
                      size="sm"
                      onClick={() => onPageChange(pageNum)}
                      className="w-8 h-8"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <>
                    <span className="px-2 text-gray-500">...</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onPageChange(totalPages)}
                      className="w-8 h-8"
                    >
                      {totalPages}
                    </Button>
                  </>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bottom Actions */}
      {selectedOrders.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Badge variant="default" className="text-sm">
                  {selectedOrders.length} order
                  {selectedOrders.length > 1 ? "s" : ""} selected
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedOrders([])}
                  className="text-gray-500 hover:text-gray-700"
                >
                  Clear selection
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="flex items-center gap-2">
                <Printer className="h-4 w-4" />
                Print Selected ({selectedOrders.length})
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Print Barcode
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Print Info
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Print Info2
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Update Courier Status
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={handleSendIVRCall}
                disabled={isSendingIVR}
              >
                <PhoneIncoming className="h-4 w-4" />
                {isSendingIVR
                  ? "Sending IVR..."
                  : `IVR Call (${selectedOrders.length})`}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
