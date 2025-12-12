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
  Loader2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface OrderRow {
  id: string;
  invoice_id: string;
  date: string;
  customer_mobile: string;
  customer_name: string;
  customer_address: string;
  sku: string;
  products: string;
  quantities: string;
  prices: string;
  shipping_charge: string;
  discount?: string;
  status: string;
  source?: string;
  payment_method?: string;
  packing_note?: string;
  delivery_note?: string;
  staff_note?: string;
  district?: string;
  thana?: string;
  isRemoved: boolean;
  errors?: Array<{ field: string; message: string }>;
}

export function ImportOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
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
        const workbook = XLSX.read(data, { type: "array", cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Skip header row and process data
        const rows = jsonData.slice(1) as any[][];
        const processedOrders: OrderRow[] = rows
          .filter((row) => row.length > 0 && row[0]) // Filter out empty rows
          .map((row, index) => ({
            id: `order-${Date.now()}-${index}`,
            invoice_id: row[0]?.toString() || "",
            date: row[1] ? formatExcelDate(row[1]) : "",
            customer_mobile: row[2]?.toString() || "",
            customer_name: row[3]?.toString() || "",
            customer_address: row[4]?.toString() || "",
            sku: row[5]?.toString() || "",
            products: row[6]?.toString() || "",
            quantities: row[7]?.toString() || "",
            prices: row[8]?.toString() || "",
            shipping_charge: row[9]?.toString() || "0",
            discount: row[10]?.toString() || "0",
            status: row[11]?.toString() || "pending",
            source: row[12]?.toString() || "",
            payment_method: row[13]?.toString() || "",
            packing_note: row[14]?.toString() || "",
            delivery_note: row[15]?.toString() || "",
            staff_note: row[16]?.toString() || "",
            district: row[17]?.toString() || "",
            thana: row[18]?.toString() || "",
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

  // Helper function to format Excel date
  const formatExcelDate = (value: any): string => {
    if (value instanceof Date) {
      return value.toLocaleDateString("en-GB"); // DD/MM/YYYY format
    }

    // If it's a string, return as is
    if (typeof value === "string") {
      return value;
    }

    // If it's an Excel serial number
    if (typeof value === "number") {
      const date = new Date((value - 25569) * 86400 * 1000);
      return date.toLocaleDateString("en-GB");
    }

    return value?.toString() || "";
  };

  const downloadExample = () => {
    const exampleData = [
      [
        "Invoice ID*",
        "Date*",
        "Customer Mobile Number*",
        "Customer Name*",
        "Customer Address*",
        "SKU*",
        "Products*",
        "Quantities*",
        "Prices*",
        "Shipping Charge*",
        "Discount",
        "Status*",
        "Source",
        "Payment Method",
        "Packing Note",
        "Delivery Note",
        "Staff Note",
        "District",
        "Thana",
      ],
      [
        "HG-809983",
        "1/12/2024",
        "01500000000",
        "MD Setu",
        "Uttara, Dhaka",
        "SKU-BASE-62430",
        "Test Product",
        "1",
        "100",
        "100",
        "",
        "Pending",
        "",
        "bkash",
        "",
        "",
        "",
        "Dhaka",
        "Uttara",
      ],
      [
        "HG-809984",
        "15/12/2024",
        "01511111111",
        "Monir",
        "Bonani, Dhaka",
        "SKU-87806",
        "Test Another Product",
        "3",
        "250",
        "0",
        "",
        "Confirmed",
        "Wordpress",
        "cod",
        "",
        "",
        "",
        "Dhaka",
        "Banani",
      ],
      [
        "HG-809985",
        "25/1/2025",
        "01522222222",
        "Fahmida",
        "Badda, Dhaka",
        "SKU-99383|SKU-99385",
        "Test Product|Test Product Variable",
        "1|3",
        "266|100",
        "60",
        "",
        "Completed",
        "Landing Page",
        "sslcommerz",
        "",
        "",
        "",
        "Dhaka",
        "Badda",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(exampleData);

    // Set column widths
    ws["!cols"] = [
      { wch: 15 }, // Invoice ID
      { wch: 12 }, // Date
      { wch: 18 }, // Mobile
      { wch: 15 }, // Name
      { wch: 25 }, // Address
      { wch: 20 }, // SKU
      { wch: 30 }, // Products
      { wch: 12 }, // Quantities
      { wch: 12 }, // Prices
      { wch: 15 }, // Shipping
      { wch: 10 }, // Discount
      { wch: 12 }, // Status
      { wch: 15 }, // Source
      { wch: 15 }, // Payment
      { wch: 20 }, // Packing Note
      { wch: 20 }, // Delivery Note
      { wch: 20 }, // Staff Note
      { wch: 12 }, // District
      { wch: 12 }, // Thana
    ];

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

  const clearAll = () => {
    setOrders([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    toast.success("All orders cleared");
  };

  const handleUpload = async () => {
    const validOrders = orders.filter((order) => !order.isRemoved);

    if (validOrders.length === 0) {
      toast.error("No orders to upload");
      return;
    }

    setIsUploading(true);

    try {
      const response = await fetch("/api/admin/import/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orders: validOrders }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to import orders");
      }

      // Handle partial success
      if (result.failed > 0) {
        toast.warning(
          `Imported ${result.imported} orders. ${result.failed} orders failed.`,
          { duration: 5000 }
        );

        // Update orders with errors
        const errorMap = new Map(
          result.errors.map((err: any) => [err.row - 2, err.errors])
        );

        setOrders((prev) =>
          prev.map((order, index) => {
            const errors = errorMap.get(index);
            return errors
              ? {
                  ...order,
                  errors: errors as Array<{ field: string; message: string }>,
                  isRemoved: false,
                }
              : order;
          })
        );

        // Remove successfully imported orders
        setOrders((prev) =>
          prev.filter((order) => {
            const index = validOrders.findIndex((o) => o.id === order.id);
            return errorMap.has(index) || order.isRemoved;
          })
        );
      } else {
        toast.success(`Successfully imported ${result.imported} orders!`);
        setOrders([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to upload orders");
    } finally {
      setIsUploading(false);
    }
  };

  const activeOrders = orders.filter((order) => !order.isRemoved);
  const removedOrders = orders.filter((order) => order.isRemoved);

  const getStatusBadgeVariant = (status: string) => {
    const normalized = status.toLowerCase().replace(/\s+/g, "_");
    switch (normalized) {
      case "confirmed":
      case "completed":
      case "delivered":
        return "default";
      case "pending":
      case "processing":
        return "secondary";
      case "cancelled":
      case "returned":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Import Orders from Excel</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Upload an Excel file to import multiple orders at once
            </p>
          </div>
          <Button
            variant="outline"
            className="bg-gradient-to-bl from-blue-100 to-purple-50"
            onClick={downloadExample}
          >
            <Download className=" h-4 w-4" />
            Download Example
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* File Upload Section */}
        <div className="flex items-center gap-4">
          <Input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileUpload}
            disabled={isLoading || isUploading}
            className="flex-1"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading || isUploading}
            variant="secondary"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Choose File
              </>
            )}
          </Button>
        </div>

        {/* Instructions */}
        <Alert className="bg-gradient-to-br from-yellow-50 to-white">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Import Instructions</AlertTitle>
          <AlertDescription className="text-sm space-y-1 mt-2">
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>Multiple Products:</strong> Use pipe-separated SKUs
                (e.g., SKU-123|SKU-456)
              </li>
              <li>
                <strong>Quantities & Prices:</strong> Use pipe-separated values
                for multiple products (e.g., 1|3 and 100|200)
              </li>
              <li>
                <strong>Date Format:</strong> Use DD/MM/YYYY format (e.g.,
                15/12/2024)
              </li>
              <li>
                <strong>Phone Number:</strong> 10 or 11 digits (will be
                automatically formatted to +880 format)
              </li>
              <li>
                <strong>Status:</strong> Use: Pending, Confirmed, Processing,
                Delivered, Completed, etc.
              </li>
            </ul>
          </AlertDescription>
        </Alert>

        {/* Active Orders Table */}
        {activeOrders.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                Orders to Import ({activeOrders.length})
              </h3>
              <div className="flex gap-2">
                <Button
                  onClick={clearAll}
                  disabled={isUploading}
                  variant="outline"
                  className="bg-red-600 text-white"
                >
                  <XCircle className=" h-4 w-4" />
                  Clear All
                </Button>
                <Button
                  onClick={handleUpload}
                  disabled={isUploading || activeOrders.length === 0}
                  className="min-w-[120px] bg-emerald-600 text-white"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className=" h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className=" h-4 w-4" />
                      Upload Orders
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeOrders.map((order) => (
                    <TableRow
                      key={order.id}
                      className={order.errors ? "bg-destructive/10" : ""}
                    >
                      <TableCell className="font-medium">
                        {order.invoice_id}
                        {order.errors && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <AlertCircle className="ml-2 h-4 w-4 text-destructive inline" />
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs">
                                <div className="space-y-1">
                                  {order.errors.map((err, idx) => (
                                    <div key={idx} className="text-xs">
                                      <strong>{err.field}:</strong>{" "}
                                      {err.message}
                                    </div>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </TableCell>
                      <TableCell>{order.date}</TableCell>
                      <TableCell>{order.customer_name}</TableCell>
                      <TableCell>{order.customer_mobile}</TableCell>
                      <TableCell>
                        <span className="text-xs">{order.sku}</span>
                      </TableCell>
                      <TableCell>{order.quantities}</TableCell>
                      <TableCell>৳{order.prices}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(order.status)}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeRow(order.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Removed Orders Section */}
        {removedOrders.length > 0 && (
          <div className="space-y-4 mt-6">
            <h3 className="text-lg font-semibold text-muted-foreground">
              Removed Orders ({removedOrders.length})
            </h3>
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {removedOrders.map((order) => (
                    <TableRow key={order.id} className="opacity-50">
                      <TableCell className="font-medium">
                        {order.invoice_id}
                      </TableCell>
                      <TableCell>{order.customer_name}</TableCell>
                      <TableCell>{order.customer_mobile}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{order.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => undoRemove(order.id)}
                        >
                          <RotateCcw className="h-4 w-4 text-blue-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Empty State */}
        {orders.length === 0 && !isLoading && (
          <div className="text-center py-12 text-muted-foreground">
            <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No orders loaded. Upload an Excel file to get started.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
