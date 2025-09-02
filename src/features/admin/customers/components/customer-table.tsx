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
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  CustomerInfo,
  SuccessRateProgress,
  ProductList,
} from "./customer-info";
import { Customer } from "../types/customer";

interface CustomerTableProps {
  customers: Customer[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export function CustomerTable({
  customers,
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
}: CustomerTableProps) {
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCustomers(customers.map((customer) => customer.id));
    } else {
      setSelectedCustomers([]);
    }
  };

  const handleSelectCustomer = (customerId: string, checked: boolean) => {
    if (checked) {
      setSelectedCustomers((prev) => [...prev, customerId]);
    } else {
      setSelectedCustomers((prev) => prev.filter((id) => id !== customerId));
    }
  };

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-12">
                  <Checkbox
                    checked={
                      selectedCustomers.length === customers.length &&
                      customers.length > 0
                    }
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead className="font-semibold">Customer ID</TableHead>
                <TableHead className="font-semibold min-w-[250px]">
                  Customer Info
                </TableHead>
                <TableHead className="font-semibold text-center">
                  Orders
                </TableHead>
                <TableHead className="font-semibold text-center">
                  Delivered/Completed
                </TableHead>
                <TableHead className="font-semibold min-w-[200px]">
                  Success Rate
                </TableHead>
                <TableHead className="font-semibold min-w-[200px]">
                  Ordered Products
                </TableHead>
                <TableHead className="font-semibold">Tags</TableHead>
                <TableHead className="font-semibold min-w-[150px]">
                  Notes
                </TableHead>
                <TableHead className="font-semibold min-w-[200px]">
                  Address
                </TableHead>
                <TableHead className="font-semibold">Email</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow
                  key={customer.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <TableCell>
                    <Checkbox
                      checked={selectedCustomers.includes(customer.id)}
                      onCheckedChange={(checked) =>
                        handleSelectCustomer(customer.id, checked as boolean)
                      }
                    />
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium">
                    {customer.id}
                  </TableCell>
                  <TableCell>
                    <CustomerInfo customer={customer} />
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="font-semibold text-blue-600">
                      {customer.totalOrders}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <div className="text-sm">
                        <span className="font-medium text-green-600">
                          {customer.deliveredOrders}
                        </span>
                        <span className="text-gray-400 mx-1">/</span>
                        <span className="font-medium text-blue-600">
                          {customer.completedOrders}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <SuccessRateProgress
                      successRate={customer.successRate}
                      totalOrders={customer.totalOrders}
                      completedOrders={customer.completedOrders}
                    />
                  </TableCell>
                  <TableCell>
                    <ProductList products={customer.orderedProducts} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {/* {customer.tags.map((tag, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="text-xs"
                        >
                          {tag}
                        </Badge>
                      ))} */}
                      N/A
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-gray-600 max-w-[150px] truncate">
                      {customer.notes}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-gray-600 max-w-[200px] truncate">
                      {customer.address}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-gray-600">
                      {customer.email}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div>
              Showing {startItem} to {endItem} of {totalItems} customers
            </div>
            {selectedCustomers.length > 0 && (
              <div className="flex items-center gap-2">
                <Badge variant="default">
                  {selectedCustomers.length} selected
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedCustomers([])}
                >
                  Clear selection
                </Button>
              </div>
            )}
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
                const pageNum = currentPage <= 3 ? i + 1 : currentPage - 2 + i;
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
  );
}
