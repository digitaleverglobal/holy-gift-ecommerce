"use client";

import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Download,
  Upload,
  Trash2,
  RotateCcw,
  AlertCircle,
  ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

interface OrderRow {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  productTitle: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  orderDate?: string;
  district?: string;
  thana?: string;
  isRemoved: boolean;
}

export function ImportOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      toast.error("Please select a valid Excel file (.xlsx or .xls)");
      return;
    }

    setIsLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Skip header row and process data
        const rows = jsonData.slice(1) as any[][];
        const processedOrders: OrderRow[] = rows
          .filter((row) => row.length > 0 && row[0]) // Filter out empty rows
          .map((row, index) => ({
            id: `order-${index}`,
            customerName: row[0] || "",
            customerPhone: row[1] || "",
            customerEmail: row[2] || "",
            shippingAddress: row[3] || "",
            productTitle: row[4] || "",
            quantity: row[5] ? parseInt(row[5]) : 1,
            unitPrice: row[6] ? parseFloat(row[6]) : 0,
            totalAmount: row[7] ? parseFloat(row[7]) : 0,
            orderStatus: row[8] || "pending",
            paymentMethod: row[9] || "cod",
            paymentStatus: row[10] || "unpaid",
            orderDate: row[11] || "",
            district: row[12] || "",
            thana: row[13] || "",
            isRemoved: false,
          }));

        setOrders(processedOrders);
        toast.success(`Successfully loaded ${processedOrders.length} orders`);
      } catch (error) {
        console.error("Error parsing Excel file:", error);
        toast.error("Failed to parse Excel file. Please check the format.");
      } finally {
        setIsLoading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const downloadExample = () => {
    const exampleData = [
      [
        "Customer Name*",
        "Customer Phone*",
        "Customer Email",
        "Shipping Address*",
        "Product Title*",
        "Quantity*",
        "Unit Price*",
        "Total Amount*",
        "Order Status",
        "Payment Method",
        "Payment Status",
        "Order Date",
        "District",
        "Thana",
      ],
      [
        "John Doe",
        "+8801712345678",
        "john@example.com",
        "123 Main St, Dhaka",
        "White T-Shirt",
        2,
        500,
        1000,
        "pending",
        "cod",
        "unpaid",
        "2024-01-15",
        "Dhaka",
        "Dhanmondi",
      ],
      [
        "Jane Smith",
        "+8801798765432",
        "jane@example.com",
        "456 Oak Ave, Chittagong",
        "Blue Jeans",
        1,
        1200,
        1200,
        "confirmed",
        "bkash",
        "paid",
        "2024-01-16",
        "Chittagong",
        "Panchlaish",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(exampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Orders");
    XLSX.writeFile(wb, "order_import_example.xlsx");
    toast.success("Example file downloaded!");
  };

  const removeRow = (id: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === id ? { ...order, isRemoved: true } : order
      )
    );
  };

  const undoRemove = (id: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === id ? { ...order, isRemoved: false } : order
      )
    );
  };

  const handleUpload = () => {
    const validOrders = orders.filter((order) => !order.isRemoved);
    console.log("Uploading orders:", validOrders);
    toast.success(`Ready to upload ${validOrders.length} orders`);
  };

  const activeOrders = orders.filter((order) => !order.isRemoved);
  const removedOrders = orders.filter((order) => order.isRemoved);

  const getStatusBadgeVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return "default";
      case "pending":
        return "secondary";
      case "cancelled":
        return "destructive";
      case "delivered":
        return "default";
      default:
        return "secondary";
    }
  };

  const getPaymentStatusBadgeVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case "paid":
        return "default";
      case "unpaid":
        return "destructive";
      case "partial":
        return "secondary";
      default:
        return "secondary";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          Import Orders
        </CardTitle>
        <p className="text-sm text-gray-600">
          Upload an Excel file to import order data. Required fields: Customer
          Name, Phone, Address, Product Title, Quantity, Unit Price, Total
          Amount
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              disabled={isLoading}
            />
          </div>
          <Button
            variant="outline"
            onClick={downloadExample}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download Example
          </Button>
        </div>

        {orders.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Badge variant="default">Total: {orders.length}</Badge>
                <Badge variant="secondary">Active: {activeOrders.length}</Badge>
                {removedOrders.length > 0 && (
                  <Badge variant="destructive">
                    Removed: {removedOrders.length}
                  </Badge>
                )}
              </div>
              <Button
                onClick={handleUpload}
                disabled={activeOrders.length === 0}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Upload ({activeOrders.length})
              </Button>
            </div>

            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="w-24">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow
                      key={order.id}
                      className={order.isRemoved ? "opacity-50 bg-red-50" : ""}
                    >
                      <TableCell className="font-medium">
                        <div className="max-w-32 truncate">
                          {order.customerName}
                          {!order.customerName && (
                            <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-32 truncate">
                          {order.customerPhone}
                          {!order.customerPhone && (
                            <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-48 truncate text-sm">
                          {order.shippingAddress}
                          {!order.shippingAddress && (
                            <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-32 truncate">
                          {order.productTitle}
                          {!order.productTitle && (
                            <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {order.quantity}
                        {!order.quantity && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell>
                        ৳{order.unitPrice}
                        {!order.unitPrice && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        ৳{order.totalAmount}
                        {!order.totalAmount && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={getStatusBadgeVariant(order.orderStatus)}
                        >
                          {order.orderStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="text-sm">{order.paymentMethod}</div>
                          <Badge
                            variant={getPaymentStatusBadgeVariant(
                              order.paymentStatus
                            )}
                            className="text-xs"
                          >
                            {order.paymentStatus}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {order.orderDate}
                      </TableCell>
                      <TableCell>
                        {order.isRemoved ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => undoRemove(order.id)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRow(order.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-blue-800">Instructions:</p>
                  <ul className="list-disc list-inside mt-1 space-y-1 text-blue-700">
                    <li>Fields marked with * are required</li>
                    <li>Phone numbers should be in format: +8801XXXXXXXXX</li>
                    <li>
                      Order Status: pending, confirmed, cancelled, delivered
                    </li>
                    <li>Payment Method: cod, bkash, nagad, sslcommerz</li>
                    <li>Payment Status: paid, unpaid, partial</li>
                    <li>Date format: YYYY-MM-DD</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
