"use client";
import { Button } from "@/components/ui/button";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Printer, Search, FileDown, Calendar, Package } from "lucide-react";

const formatDateFriendly = (dateStr: string): string => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr.split("T")[0];
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};
import { Skeleton } from "@/components/ui/skeleton";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getFullUrl } from "@/lib/uploadToCloud";
import {
  filterOrderItemRows,
  sumOrderItemRows,
  viewRow,
  productCostOf,
  type CrossSellMode,
  type OrderItemRow,
} from "../utils/orderItemTotals";

interface OrderItemTotals {
  orderCount: number;
  crossOrderCount: number;
  nonCrossOrderCount: number;
}

const money = (value: number) => `৳${(value || 0).toFixed(2)}`;

// Skeleton component for loading state
const TableSkeleton = () => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-4 w-16" />
        </div>
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="border rounded-lg">
        <div className="border-b bg-gray-50/50">
          <div className="flex">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex-1 p-3">
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="divide-y">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex">
              <div className="w-16 p-3 text-center">
                <Skeleton className="h-4 w-8 mx-auto" />
              </div>
              <div className="flex-1 p-3">
                <Skeleton className="h-4 w-3/4" />
              </div>
              <div className="w-20 p-3 text-center">
                <Skeleton className="h-12 w-12 mx-auto rounded" />
              </div>
              <div className="w-24 p-3 text-center">
                <Skeleton className="h-4 w-12 mx-auto" />
              </div>
              <div className="w-24 p-3 text-center">
                <Skeleton className="h-4 w-12 mx-auto" />
              </div>
              <div className="w-24 p-3 text-center">
                <Skeleton className="h-4 w-16 mx-auto" />
              </div>
              <div className="w-24 p-3 text-center">
                <Skeleton className="h-4 w-16 mx-auto" />
              </div>
              <div className="w-28 p-3 text-center">
                <Skeleton className="h-4 w-20 mx-auto" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <div className="flex gap-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-16" />
          ))}
        </div>
      </div>
    </div>
  );
};

const PrintOrders = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [rows, setRows] = useState<OrderItemRow[]>([]);
  const [totals, setTotals] = useState<OrderItemTotals>({
    orderCount: 0,
    crossOrderCount: 0,
    nonCrossOrderCount: 0,
  });
  const [truncated, setTruncated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [crossSellMode, setCrossSellMode] = useState<CrossSellMode>("all");
  // Product cost column is off by default and only shown when ticked
  const [showCostColumn, setShowCostColumn] = useState(false);
  const searchParams = useSearchParams();

  // The dialog reports on exactly the orders the table is showing, so the whole
  // active filter query string is forwarded as-is and the server picks the keys
  // it knows (see orderFilterPipeline.ts).
  const filterQuery = searchParams?.toString() || "";
  const fromDate = searchParams?.get("from") || "";
  const toDate = searchParams?.get("to") || "";

  const fetchOrderItems = useCallback(async () => {
    setIsFetching(true);
    try {
      const res = await fetch(
        `/api/admin/order-management/order-items?${filterQuery}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        },
      );
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(
          json?.error?.message || json?.message || "Failed to fetch order items",
        );
      }

      setRows(json?.data?.rows || []);
      setTotals(
        json?.data?.totals || {
          orderCount: 0,
          crossOrderCount: 0,
          nonCrossOrderCount: 0,
        },
      );
      setTruncated(Boolean(json?.data?.truncated));

      if (json?.data?.truncated) {
        toast.warning(
          `Showing the top ${json?.data?.rowLimit} variants by quantity — narrow the filters to see the rest.`,
        );
      }
    } catch (error: unknown) {
      console.error("Error fetching order items:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to fetch order items",
      );
      setRows([]);
      setTotals({ orderCount: 0, crossOrderCount: 0, nonCrossOrderCount: 0 });
      setTruncated(false);
    } finally {
      setIsFetching(false);
    }
  }, [filterQuery]);

  useEffect(() => {
    if (isOpen) {
      fetchOrderItems();
    } else {
      setRows([]);
      setSearchQuery("");
      setCrossSellMode("all");
      setShowCostColumn(false);
    }
  }, [isOpen, fetchOrderItems]);

  // Product search runs on the already-loaded rows — no refetch, and the totals
  // below always describe exactly what is on screen.
  const visibleRows = useMemo(
    () => filterOrderItemRows(rows, crossSellMode, searchQuery),
    [rows, searchQuery, crossSellMode],
  );

  const columnTotals = useMemo(
    () => sumOrderItemRows(visibleRows, crossSellMode),
    [visibleRows, crossSellMode],
  );

  // Distinct orders for the active mode — an order can contain several variants,
  // so this cannot be summed from the rows and comes from the server instead.
  const orderTotal =
    crossSellMode === "only"
      ? totals.crossOrderCount
      : crossSellMode === "exclude"
        ? totals.nonCrossOrderCount
        : totals.orderCount;

  // The server sends unit cost only to viewers with purchase-cost permission
  const showProductCost =
    showCostColumn && rows.some((row) => row.unit_price !== undefined);

  const productCostColumn: ColumnDef<OrderItemRow> = {
    id: "product_cost",
    header: "Product Cost",
    size: 120,
    cell: ({ row }) => (
      <div className="text-start font-medium text-amber-700">
        {money(productCostOf(row.original, crossSellMode))}
      </div>
    ),
  };

  const columns: ColumnDef<OrderItemRow>[] = [
    {
      accessorKey: "serialNo",
      header: "S.No.",
      size: 60,
      cell: ({ row }) => (
        <div className="text-center font-medium">{row.index + 1}</div>
      ),
    },
    {
      accessorKey: "title",
      header: "Product Name",
      size: 250,
      cell: ({ row }) => (
        <div className="max-w-[220px]">
          <div className="truncate font-medium" title={row.original.title}>
            {row.original.title}
          </div>
          {row.original.attributes && (
            <div
              className="text-xs text-blue-600 truncate"
              title={row.original.attributes}
            >
              {row.original.attributes}
            </div>
          )}
          {row.original.sku && (
            <div
              className="text-xs text-gray-500 truncate"
              title={row.original.sku}
            >
              SKU: {row.original.sku}
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "image",
      header: "Image",
      size: 80,
      cell: ({ row }) => (
        <div className="flex justify-start">
          <Image
            src={getFullUrl(row.original.image || "") || "/placeholder-image.png"}
            alt={row.original.title}
            width={50}
            height={50}
            className="object-cover rounded-md border"
            onError={(e) => {
              e.currentTarget.src = "/placeholder-image.png";
            }}
          />
        </div>
      ),
    },
    {
      accessorKey: "available_quantity",
      header: "Available",
      size: 100,
      cell: ({ row }) => (
        <div className="text-center font-medium">
          {row.original.available_quantity}
        </div>
      ),
    },
    {
      accessorKey: "order_quantity",
      header: "Ordered Quantity",
      size: 100,
      cell: ({ row }) => (
        <div className="text-center font-medium text-blue-600">
          {viewRow(row.original, crossSellMode).quantity}
        </div>
      ),
    },
    {
      accessorKey: "order_count",
      header: "Orders",
      size: 90,
      cell: ({ row }) => (
        <div className="text-center font-medium">
          {viewRow(row.original, crossSellMode).orderCount}
        </div>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      size: 100,
      cell: ({ row }) => (
        <div className="text-start font-medium">
          {money(viewRow(row.original, crossSellMode).amount)}
        </div>
      ),
    },
    {
      accessorKey: "discount",
      header: "Discount",
      size: 100,
      cell: ({ row }) => (
        <div className="text-start font-medium text-green-600">
          {money(viewRow(row.original, crossSellMode).discount)}
        </div>
      ),
    },
    {
      accessorKey: "after_discount",
      header: "Final Amount",
      size: 120,
      cell: ({ row }) => (
        <div className="text-start font-medium text-gray-900">
          {money(viewRow(row.original, crossSellMode).afterDiscount)}
        </div>
      ),
    },
    ...(showProductCost ? [productCostColumn] : []),
  ];

  const table = useReactTable({
    data: visibleRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const modeLabel =
    crossSellMode === "only"
      ? "Only Cross Sell"
      : crossSellMode === "exclude"
        ? "Exclude Cross Sell"
        : "All Items";

  // Handle Print Function - A4 optimized format
  const handlePrint = () => {
    if (visibleRows.length === 0) {
      toast.error("No data available to print");
      return;
    }

    setIsLoading(true);

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Popup blocked! Please allow popups for this site.");
      setIsLoading(false);
      return;
    }

    const printRows = visibleRows.map((row) => ({
      row,
      view: viewRow(row, crossSellMode),
    }));

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Order Items Report${
            fromDate ? ` - ${formatDateFriendly(fromDate)} to ${formatDateFriendly(toDate)}` : ""
          }</title>
          <meta charset="utf-8">
          <style>
            @media print {
              @page { size: A4; margin: 15mm; }
              body { -webkit-print-color-adjust: exact; }
            }
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              font-size: 11px;
              line-height: 1.3;
              color: #333;
              margin: 0;
              padding: 0;
            }
            .report-header {
              text-align: center;
              border-bottom: 2px solid #0369a1;
              padding-bottom: 8px;
              margin-bottom: 12px;
            }
            .report-header h1 { margin: 0; font-size: 18px; color: #0369a1; }
            .report-meta { font-size: 10px; color: #555; margin-top: 4px; }
            table.print-table { width: 100%; border-collapse: collapse; }
            table.print-table th, table.print-table td {
              border: 1px solid #cbd5e1;
              padding: 4px 6px;
            }
            table.print-table th { background: #f1f5f9; font-size: 10px; text-align: left; }
            table.print-table tfoot td { background: #f8fafc; font-weight: bold; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .no-data { text-align: center; padding: 20px; color: #64748b; }
            .print-footer { margin-top: 12px; font-size: 9px; color: #64748b; text-align: center; }
            img { width: 34px; height: 34px; object-fit: cover; }
          </style>
        </head>
        <body>
          <div class="report-header">
            <h1>Order Items Report</h1>
            <div class="report-meta">
              ${fromDate ? `${formatDateFriendly(fromDate)} to ${formatDateFriendly(toDate)} &middot; ` : ""}
              ${modeLabel}
              ${searchQuery.trim() ? ` &middot; Search: "${searchQuery.trim()}"` : ""}
              &middot; ${orderTotal} orders
            </div>
          </div>

          <table class="print-table">
            <thead>
              <tr>
                <th class="col-sno">S.No.</th>
                <th class="col-name">Variant Name</th>
                <th class="col-image">Image</th>
                <th class="col-available">Available</th>
                <th class="col-ordered">Ordered Quantity</th>
                <th class="col-orders">Orders</th>
                <th class="col-amount">Amount</th>
                <th class="col-discount">Discount</th>
                <th class="col-final">Final Amount</th>
              </tr>
            </thead>
            <tbody>
              ${
                printRows.length > 0
                  ? printRows
                      .map(
                        ({ row, view }, index) => `
                    <tr>
                      <td class="text-center">${index + 1}</td>
                      <td style="max-width: 180px; word-wrap: break-word;">
                        ${row.title}
                        ${row.attributes ? `<br><span style="font-size: 9px; color: #2563eb;">${row.attributes}</span>` : ""}
                        ${row.sku ? `<br><span style="font-size: 9px; color: #64748b;">SKU: ${row.sku}</span>` : ""}
                      </td>
                      <td class="text-center">
                        ${
                          row.image
                            ? `<img src="${getFullUrl(row.image)}" alt="${row.title}" onerror="this.style.display='none'; this.parentNode.innerHTML='📷';">`
                            : "📷"
                        }
                      </td>
                      <td class="text-center">${row.available_quantity}</td>
                      <td class="text-center">${view.quantity}</td>
                      <td class="text-center">${view.orderCount}</td>
                      <td class="text-right">৳${view.amount.toFixed(2)}</td>
                      <td class="text-right">৳${view.discount.toFixed(2)}</td>
                      <td class="text-right">৳${view.afterDiscount.toFixed(2)}</td>
                    </tr>
                  `,
                      )
                      .join("")
                  : `<tr><td colspan="9" class="no-data">No order items found for the selected filters</td></tr>`
              }
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4" class="text-right">Total (${visibleRows.length} variants / ${columnTotals.itemCount} items)</td>
                <td class="text-center">${columnTotals.quantity}</td>
                <td class="text-center">${orderTotal}</td>
                <td class="text-right">৳${columnTotals.amount.toFixed(2)}</td>
                <td class="text-right">৳${columnTotals.discount.toFixed(2)}</td>
                <td class="text-right">৳${columnTotals.afterDiscount.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>

          <div class="print-footer">
            <p>Generated from Order Management System</p>
            <p>Printed on ${new Date().toLocaleString()} | Report ID: ${Date.now()}</p>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 500);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();

    printWindow.onafterprint = () => {
      setIsLoading(false);
    };

    setTimeout(() => {
      setIsLoading(false);
    }, 5000);
  };

  // Handle Excel Download
  const handleExcelDownload = async () => {
    setIsExporting(true);
    try {
      const excelData = visibleRows.map((row, index) => {
        const view = viewRow(row, crossSellMode);
        return {
          "S.No.": index + 1,
          "Product Name": row.title,
          Attributes: row.attributes || "",
          SKU: row.sku || "",
          "Available Quantity": row.available_quantity,
          "Order Quantity": view.quantity,
          Orders: view.orderCount,
          "Amount (৳)": view.amount,
          "Discount (৳)": view.discount,
          "Final Amount (৳)": view.afterDiscount,
        };
      });

      excelData.push({
        "S.No.": "" as any,
        "Product Name": `TOTAL (${modeLabel})`,
        Attributes: "",
        SKU: "",
        "Available Quantity": "" as any,
        "Order Quantity": columnTotals.quantity,
        Orders: orderTotal,
        "Amount (৳)": Number(columnTotals.amount.toFixed(2)),
        "Discount (৳)": Number(columnTotals.discount.toFixed(2)),
        "Final Amount (৳)": Number(columnTotals.afterDiscount.toFixed(2)),
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelData);

      ws["!cols"] = [
        { wch: 8 }, // S.No.
        { wch: 40 }, // Product Name
        { wch: 25 }, // Attributes
        { wch: 20 }, // SKU
        { wch: 18 }, // Available Quantity
        { wch: 15 }, // Order Quantity
        { wch: 10 }, // Orders
        { wch: 15 }, // Amount
        { wch: 15 }, // Discount
        { wch: 18 }, // Final Amount
      ];

      XLSX.utils.book_append_sheet(wb, ws, "Order Items");

      const fileName = `order-items-${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast.success("Excel file downloaded successfully!");
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      toast.error("Failed to export Excel file");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button
            onClick={() => setIsOpen(true)}
            className="bg-emerald-500  text-white shadow-sm"
          >
            <Printer className="h-4 w-4 " />
            Order Items
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[95vw] lg:max-w-7xl h-[90vh] flex flex-col p-0 gap-0">
          {/* Header Section */}
          <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
            <DialogTitle className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-600" />
              Order Items
            </DialogTitle>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-3">
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium">
                    {fromDate
                      ? `${formatDateFriendly(fromDate)} to ${formatDateFriendly(toDate)}`
                      : "All dates"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Package className="h-4 w-4" />
                  <span className="font-medium">
                    {visibleRows.length} variants
                  </span>
                </div>
                <span className="text-gray-500">
                  from {orderTotal} filtered order{orderTotal === 1 ? "" : "s"}
                </span>
              </div>
              {searchQuery.trim() && (
                <div className="flex items-center gap-1 text-sm text-orange-600 bg-orange-50 px-2 py-1 rounded-md">
                  <Search className="h-3 w-3" />
                  <span>Filtered: &quot;{searchQuery.trim()}&quot;</span>
                </div>
              )}
            </div>
          </DialogHeader>

          {/* Search Section */}
          <div className="px-6 py-4 border-b bg-gray-50/50">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by product name or SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className=" bg-white sm:focus-visible:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none pl-8"
                disabled={isFetching}
              />
              {isFetching && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Checkbox
                id="show-product-cost"
                checked={showCostColumn}
                onCheckedChange={(checked) => setShowCostColumn(checked === true)}
              />
              <Label
                htmlFor="show-product-cost"
                className="cursor-pointer text-sm font-normal"
              >
                Product Cost
              </Label>
            </div>
          </div>

          {/* Content Section */}
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {isFetching ? (
                <TableSkeleton />
              ) : rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <Package className="h-16 w-16 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Order Items Found
                  </h3>
                  <p className="text-gray-500 max-w-sm">
                    No order items found for the current filters. Try adjusting
                    the filters on the order list.
                  </p>
                </div>
              ) : (
                <>
                  {truncated && (
                    <div className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-md">
                      ⚠️ Only the top variants by quantity are shown. Narrow the
                      order filters for a complete breakdown.
                    </div>
                  )}

                  {/* Table */}
                  <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                    <Table>
                      <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                          <TableRow
                            key={headerGroup.id}
                            className="bg-gray-50 border-b"
                          >
                            {headerGroup.headers.map((header) => (
                              <TableHead
                                key={header.id}
                                className="font-semibold text-gray-900 text-xs uppercase tracking-wider"
                              >
                                {header.isPlaceholder
                                  ? null
                                  : flexRender(
                                      header.column.columnDef.header,
                                      header.getContext(),
                                    )}
                              </TableHead>
                            ))}
                          </TableRow>
                        ))}
                      </TableHeader>
                      <TableBody>
                        {table.getRowModel().rows?.length ? (
                          table.getRowModel().rows.map((row, index) => (
                            <TableRow
                              key={row.id}
                              className={`hover:bg-gray-50 transition-colors ${
                                index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                              }`}
                            >
                              {row.getVisibleCells().map((cell) => (
                                <TableCell
                                  key={cell.id}
                                  className="py-3 text-sm"
                                >
                                  {flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext(),
                                  )}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={columns.length}
                              className="h-24 text-center text-gray-500"
                            >
                              No results found.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                      {/* Totals for exactly the rows displayed above */}
                      <TableFooter className="bg-gray-100">
                        <TableRow className="font-semibold">
                          <TableCell colSpan={4} className="text-right text-sm">
                            Total — {visibleRows.length} variant
                            {visibleRows.length === 1 ? "" : "s"} /{" "}
                            {columnTotals.itemCount} item
                            {columnTotals.itemCount === 1 ? "" : "s"}
                          </TableCell>
                          <TableCell className="text-center text-blue-700">
                            {columnTotals.quantity}
                          </TableCell>
                          <TableCell
                            className="text-center"
                            title="Distinct orders in the current filter for this view"
                          >
                            {orderTotal}
                          </TableCell>
                          <TableCell className="text-start">
                            {money(columnTotals.amount)}
                          </TableCell>
                          <TableCell className="text-start text-green-700">
                            {money(columnTotals.discount)}
                          </TableCell>
                          <TableCell className="text-start">
                            {money(columnTotals.afterDiscount)}
                          </TableCell>
                          {showProductCost && (
                            <TableCell className="text-start text-amber-700">
                              {money(columnTotals.cost)}
                            </TableCell>
                          )}
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>

                  {/* Cross-sell mode — mutually exclusive by construction */}
                  <div className="mt-4 rounded-lg border bg-gray-50/70 px-4 py-3">
                    <RadioGroup
                      value={crossSellMode}
                      onValueChange={(value) =>
                        setCrossSellMode(value as CrossSellMode)
                      }
                      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
                    >
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="all" id="cross-sell-all" />
                        <Label
                          htmlFor="cross-sell-all"
                          className="cursor-pointer text-sm font-normal"
                        >
                          All Items
                        </Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem
                          value="exclude"
                          id="cross-sell-exclude"
                        />
                        <Label
                          htmlFor="cross-sell-exclude"
                          className="cursor-pointer text-sm font-normal"
                        >
                          Exclude Cross Sell
                        </Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="only" id="cross-sell-only" />
                        <Label
                          htmlFor="cross-sell-only"
                          className="cursor-pointer text-sm font-normal"
                        >
                          Only Cross Sell
                        </Label>
                      </div>
                    </RadioGroup>
                    <p className="mt-2 text-xs text-gray-500">
                      Cross-sell items are the products added to an order after
                      it was placed. Totals above follow this selection.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <DialogFooter className="px-6 py-4 border-t bg-gray-50/50 flex-shrink-0">
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isFetching || isLoading || isExporting}
                  className="order-2 sm:order-1 flex-1 sm:flex-none"
                >
                  Cancel
                </Button>
              </DialogClose>
              <div className="flex gap-2 order-1 sm:order-2 flex-1 sm:flex-none">
                <StrictUserPermissionsWrapper
                  permission={PERMISSIONS.ORDER.PRINT_SELECTED}
                >
                  <Button
                    onClick={handlePrint}
                    disabled={isFetching || isLoading || visibleRows.length === 0}
                    className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {isLoading ? (
                      <>
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Generating...
                      </>
                    ) : (
                      <>
                        <Printer className="h-4 w-4 " />
                        Print PDF
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleExcelDownload}
                    disabled={
                      isFetching || isExporting || visibleRows.length === 0
                    }
                    variant="secondary"
                    className="flex-1 sm:flex-none"
                  >
                    {isExporting ? (
                      <>
                        <div className="animate-spin h-4 w-4 border-2 border-gray-600 border-t-transparent rounded-full mr-2"></div>
                        Exporting...
                      </>
                    ) : (
                      <>
                        <FileDown className="h-4 w-4 mr-2" />
                        Export Excel
                      </>
                    )}
                  </Button>
                </StrictUserPermissionsWrapper>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrintOrders;
