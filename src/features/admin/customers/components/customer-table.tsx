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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Phone,
  MessageCircle,
  Copy,
  Calendar,
  Mail,
  MapPin,
  Package,
  TrendingUp,
} from "lucide-react";

import {
  formatDate,
  formatCurrency,
  formatSuccessRate,
  getSuccessRateColor,
  truncateText,
} from "../utils/customer";
import { toast } from "sonner";
import Pagination from "@/components/Shared/Pagination";
import { Customer } from "../types/customer";

interface CustomerTableProps {
  customers: Customer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  onPageChange: (key: string, value: string | null | undefined) => void;
}

export function CustomerTable({
  customers,
  pagination,
  onPageChange,
}: CustomerTableProps) {
  // const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);

  const handleCopyPhone = (phone: string) => {
    navigator.clipboard.writeText(phone);
    toast.success("Phone number copied to clipboard");
  };

  const handleWhatsApp = (phone: string) => {
    const cleanPhone = phone.replace(/\D/g, "");
    window.open(`https://wa.me/${cleanPhone}`, "_blank");
  };

  const handleCall = (phone: string) => {
    window.open(`tel:${phone}`, "_self");
  };

  const handleEmail = (email: string) => {
    window.open(`mailto:${email}`, "_self");
  };

  const getSuccessRateProgress = (successRate: string) => {
    const rate = parseFloat(successRate.replace("%", ""));
    return Math.min(Math.max(rate, 0), 100);
  };

  if (customers.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-gray-500">
            <Package className="mx-auto h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium mb-2">No customers found</h3>
            <p className="text-sm">
              Try adjusting your search criteria or filters.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className=" py-0">
      <CardContent className="p-0">
        <div className="overflow-x-auto ">
          <Table className="px-10 ">
            <TableHeader className="">
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold min-w-[280px]">
                  Customer Info
                </TableHead>
                <TableHead className="font-semibold text-center min-w-[120px]">
                  Orders
                </TableHead>
                <TableHead className="font-semibold min-w-[180px]">
                  Success Rate
                </TableHead>
                <TableHead className="font-semibold min-w-[150px]">
                  Total Amount
                </TableHead>
                <TableHead className="font-semibold min-w-[200px]">
                  Products
                </TableHead>
                <TableHead className="font-semibold min-w-[120px]">
                  Status
                </TableHead>
                <TableHead className="font-semibold min-w-[150px]">
                  Last Order
                </TableHead>
                <TableHead className="font-semibold min-w-[180px]">
                  Contact Info
                </TableHead>
                <TableHead className="font-semibold min-w-[200px]">
                  Address
                </TableHead>
                <TableHead className="font-semibold min-w-[120px]">
                  Tags
                </TableHead>
                <TableHead className="font-semibold min-w-[200px]">
                  Notes
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow
                  key={customer.customer_id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  {/* Customer Info */}
                  <TableCell>
                    <div className="space-y-2">
                      <div>
                        <div className="font-semibold text-gray-900">
                          {customer.customer_info.name}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-blue-600 font-medium">
                            {customer.customer_info.phone}
                          </span>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 hover:bg-blue-50"
                              onClick={() =>
                                handleCall(customer.customer_info.phone)
                              }
                              title="Call"
                            >
                              <Phone className="h-3 w-3 text-blue-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 hover:bg-green-50"
                              onClick={() =>
                                handleWhatsApp(customer.customer_info.phone)
                              }
                              title="WhatsApp"
                            >
                              <MessageCircle className="h-3 w-3 text-green-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 hover:bg-gray-50"
                              onClick={() =>
                                handleCopyPhone(customer.customer_info.phone)
                              }
                              title="Copy Phone"
                            >
                              <Copy className="h-3 w-3 text-gray-600" />
                            </Button>
                          </div>
                        </div>
                        {customer.customer_info.alternative_phone && (
                          <div className="text-xs text-gray-500 mt-1">
                            Alt: {customer.customer_info.alternative_phone}
                          </div>
                        )}
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                          <Calendar className="h-3 w-3" />
                          <span>Joined {formatDate(customer.joined)}</span>
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  {/* Orders */}
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <div className="text-2xl font-bold text-blue-600">
                        {customer.orders.total}
                      </div>
                      <div className="text-xs text-gray-500">
                        {customer.orders.completed} completed
                      </div>
                    </div>
                  </TableCell>

                  {/* Success Rate */}
                  <TableCell>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {formatSuccessRate(customer.orders.success_rate)}
                        </span>
                        <TrendingUp
                          className={`h-4 w-4 ${getSuccessRateColor(
                            customer.orders.success_rate
                          )}`}
                        />
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${
                            getSuccessRateProgress(
                              customer.orders.success_rate
                            ) >= 80
                              ? "bg-green-500"
                              : getSuccessRateProgress(
                                  customer.orders.success_rate
                                ) >= 60
                              ? "bg-yellow-500"
                              : "bg-red-500"
                          }`}
                          style={{
                            width: `${getSuccessRateProgress(
                              customer.orders.success_rate
                            )}%`,
                          }}
                        />
                      </div>
                      <div className="text-xs text-gray-500">
                        {customer.orders.success_rate_text}
                      </div>
                    </div>
                  </TableCell>

                  {/* Total Amount */}
                  <TableCell>
                    <div className="font-semibold text-green-600">
                      {formatCurrency(customer.total_order_amount)}
                    </div>
                    <div className="text-xs text-gray-500">
                      Avg:{" "}
                      {formatCurrency(
                        customer.total_order_amount /
                          (customer.orders.total || 1)
                      )}
                    </div>
                  </TableCell>

                  {/* Products */}
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm font-medium">
                        {customer.ordered_products.length} product
                        {customer.ordered_products.length !== 1 ? "s" : ""}
                      </div>
                      {customer.ordered_products.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {customer.ordered_products
                            .slice(0, 2)
                            .map((product, index) => (
                              <Badge
                                key={index}
                                variant="secondary"
                                className="text-xs"
                              >
                                {truncateText(product, 10)}
                              </Badge>
                            ))}
                          {customer.ordered_products.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{customer.ordered_products.length - 2} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <Badge
                      variant={
                        customer.status === "active" ? "default" : "secondary"
                      }
                      className="text-xs"
                    >
                      {customer.status.charAt(0).toUpperCase() +
                        customer.status.slice(1)}
                    </Badge>
                  </TableCell>

                  {/* Last Order */}
                  <TableCell>
                    <div className="text-sm">
                      {customer.last_order_date ? (
                        <div className="space-y-1">
                          <div className="font-medium text-gray-900">
                            {formatDate(customer.last_order_date)}
                          </div>
                          <div className="text-xs text-gray-500">
                            Last order
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400 italic">
                          No orders yet
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {/* Contact Info */}
                  <TableCell>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3 w-3 text-gray-400" />
                        <span className="text-sm text-blue-600 font-medium">
                          {customer.customer_info.phone}
                        </span>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 w-5 p-0 hover:bg-blue-50"
                            onClick={() =>
                              handleCall(customer.customer_info.phone)
                            }
                            title="Call"
                          >
                            <Phone className="h-3 w-3 text-blue-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 w-5 p-0 hover:bg-green-50"
                            onClick={() =>
                              handleWhatsApp(customer.customer_info.phone)
                            }
                            title="WhatsApp"
                          >
                            <MessageCircle className="h-3 w-3 text-green-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 w-5 p-0 hover:bg-gray-50"
                            onClick={() =>
                              handleCopyPhone(customer.customer_info.phone)
                            }
                            title="Copy"
                          >
                            <Copy className="h-3 w-3 text-gray-600" />
                          </Button>
                        </div>
                      </div>

                      {customer.customer_info.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="h-3 w-3 text-gray-400" />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 text-xs hover:underline text-blue-600"
                            onClick={() =>
                              handleEmail(customer.customer_info.email!)
                            }
                          >
                            {truncateText(customer.customer_info.email, 20)}
                          </Button>
                        </div>
                      )}

                      {customer.customer_info.alternative_phone && (
                        <div className="text-xs text-gray-500">
                          Alt: {customer.customer_info.alternative_phone}
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {/* Address */}
                  <TableCell>
                    <div className="space-y-1">
                      {customer.customer_info.address && (
                        <div className="flex items-start gap-2">
                          <MapPin className="h-3 w-3 text-gray-400 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">
                            {truncateText(customer.customer_info.address, 30)}
                          </span>
                        </div>
                      )}
                      {customer.customer_info.district && (
                        <div className="text-xs text-gray-500 ml-5">
                          {customer.customer_info.district}
                        </div>
                      )}
                      {!customer.customer_info.address &&
                        !customer.customer_info.district && (
                          <div className="text-xs text-gray-400 italic">
                            No address provided
                          </div>
                        )}
                    </div>
                  </TableCell>

                  {/* Tags */}
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {customer.tags && customer.tags.length > 0 ? (
                        customer.tags.slice(0, 2).map((tag, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs"
                          >
                            {tag.name}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-gray-400 italic">
                          No tags
                        </span>
                      )}
                      {customer.tags.length > 2 && (
                        <Badge variant="secondary" className="text-xs">
                          +{customer.tags.length - 2}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  {/* Notes */}
                  <TableCell>
                    <div className="max-w-48">
                      {customer.notes ? (
                        <span className="text-sm text-gray-700">
                          {truncateText(customer.notes, 40)}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400 italic">
                          No notes
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="border-t bg-gray-50 px-6 ">
          <Pagination
            pagination={pagination}
            currentPage={pagination.page}
            updateQuery={onPageChange}
          />
        </div>
      </CardContent>
    </Card>
  );
}
