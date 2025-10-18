"use client";
import { Button } from "@/components/ui/button";
import React, { useState, useEffect, useCallback } from "react";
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
import api from "@/lib/api";
import { AxiosError } from "axios";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Printer, Search, FileDown, Calendar, Package } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface OrderData {
  _id: string;
  title: string;
  regular_price: number;
  special_price?: number;
  images: string[];
  available_quantity: number;
  order_quantity: number;
  amount: number;
  discount: number;
  after_discount: number;
}

interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

const limitOptions = [10, 25, 50, 100];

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
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [ordersData, setOrdersData] = useState<OrderData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [limit, setLimit] = useState(10);
  const [isFetching, setIsFetching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const searchParams = useSearchParams();

  // Debounce search input - increased delay for smoother typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 800);
    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const columns: ColumnDef<OrderData>[] = [
    {
      accessorKey: "serialNo",
      header: "S.No.",
      size: 60,
      cell: ({ row }) => {
        const serialNo = (pagination.currentPage - 1) * limit + row.index + 1;
        return <div className="text-center font-medium">{serialNo}</div>;
      },
    },
    {
      accessorKey: "title",
      header: "Product Name",
      size: 300,
      cell: ({ row }) => (
        <div
          className="max-w-[250px] truncate font-medium"
          title={row.original.title}
        >
          {row.original.title}
        </div>
      ),
    },
    {
      accessorKey: "images",
      header: "Image",
      size: 80,
      cell: ({ row }) => {
        return (
          <div className="flex justify-start">
            <Image
              src={row.original?.images[0] || "/placeholder-image.png"}
              alt={row?.original?.title}
              width={50}
              height={50}
              className="object-cover rounded-md border"
              onError={(e) => {
                e.currentTarget.src = "/placeholder-image.png";
              }}
            />
          </div>
        );
      },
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
      header: "Ordered",
      size: 100,
      cell: ({ row }) => (
        <div className="text-center font-medium text-blue-600">
          {row.original.order_quantity}
        </div>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      size: 100,
      cell: ({ row }) => {
        return (
          <div className="text-start font-medium">
            ৳{row.original.amount.toFixed(2)}
          </div>
        );
      },
    },
    {
      accessorKey: "discount",
      header: "Discount",
      size: 100,
      cell: ({ row }) => {
        return (
          <div className="text-start font-medium text-green-600">
            ৳{row.original.discount.toFixed(2)}
          </div>
        );
      },
    },
    {
      accessorKey: "after_discount",
      header: "Final Amount",
      size: 120,
      cell: ({ row }) => {
        return (
          <div className="text-start font-medium text-gray-900">
            ৳{row.original.after_discount.toFixed(2)}
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: ordersData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  // Set date range from query params or default to today
  useEffect(() => {
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0
    );
    const todayEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59
    );
    const defaultFrom =
      from || todayStart.toISOString().split("T")[0] + "T00:00:00Z";
    const defaultTo = to || todayEnd.toISOString();
    setFromDate(defaultFrom);
    setToDate(defaultTo);
  }, [searchParams]);

  // Fetch orders data with pagination and search
  const fetchOrdersData = useCallback(
    async (page: number = 1) => {
      setIsFetching(true);
      try {
        const params = new URLSearchParams({
          from: fromDate,
          to: toDate,
          limit: limit.toString(),
          page: page.toString(),
        });
        if (debouncedSearch.trim()) {
          params.append("search", debouncedSearch.trim());
        }
        const response = await api.get(`/order/print?${params.toString()}`);
        if (response?.data) {
          const { data, pagination: paginationData } = response.data.data;
          setOrdersData(data);
          setPagination(paginationData);
        }
      } catch (error) {
        console.error("Error fetching orders:", error);
        if (error instanceof AxiosError) {
          toast.error(error.message);
        }
        setOrdersData([]);
        setPagination({
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
          itemsPerPage: limit,
          hasNextPage: false,
          hasPrevPage: false,
        });
      } finally {
        setIsFetching(false);
      }
    },
    [fromDate, toDate, limit, debouncedSearch]
  );

  useEffect(() => {
    if (isOpen) {
      fetchOrdersData(1);
    } else {
      setOrdersData([]);
      setSearchQuery("");
      setDebouncedSearch("");
    }
  }, [isOpen, fromDate, toDate, limit, debouncedSearch, fetchOrdersData]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      fetchOrdersData(page);
    }
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    const currentPage = pagination.currentPage;
    const totalPages = pagination.totalPages;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };

  // Handle Print Function - A4 optimized format
  const handlePrint = () => {
    if (ordersData.length === 0) {
      toast.error("No data available to print");
      return;
    }

    setIsLoading(true);

    // Create print window
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Popup blocked! Please allow popups for this site.");
      setIsLoading(false);
      return;
    }

    // Calculate totals for summary
    const totalAmount = ordersData.reduce(
      (sum, order) => sum + order.amount,
      0
    );
    const totalDiscount = ordersData.reduce(
      (sum, order) => sum + order.discount,
      0
    );
    const totalAfterDiscount = ordersData.reduce(
      (sum, order) => sum + order.after_discount,
      0
    );
    const totalOrderQuantity = ordersData.reduce(
      (sum, order) => sum + order.order_quantity,
      0
    );

    // Generate the HTML content optimized for A4 printing
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Orders Report - ${fromDate.split("T")[0]} to ${
      toDate.split("T")[0]
    }</title>
          <meta charset="utf-8">
          <style>
            @media print {
              @page {
                size: A4;
                margin: 15mm;
              }
              body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                font-size: 11px;
                line-height: 1.3;
                color: #333;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              .no-print {
                display: none !important;
              }
            }
            
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              font-size: 11px;
              line-height: 1.3;
              color: #333;
              max-width: 100%;
              margin: 0;
              padding: 0;
              background: white;
            }
            
            .print-container {
              max-width: 210mm;
              margin: 0 auto;
              padding: 10mm;
            }
            
            .print-header {
              text-align: center;
              margin-bottom: 20px;
              border-bottom: 3px solid #2563eb;
              padding-bottom: 15px;
            }
            
            .print-header h1 {
              margin: 0 0 8px 0;
              font-size: 24px;
              color: #1e293b;
              font-weight: 700;
            }
            
            .print-header .subtitle {
              margin: 0 0 5px 0;
              color: #64748b;
              font-size: 14px;
              font-weight: 500;
            }
            
            .print-header .date-range {
              margin: 0;
              color: #2563eb;
              font-size: 13px;
              font-weight: 600;
            }
            
            .print-info {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
              gap: 15px;
              margin-bottom: 20px;
              padding: 15px;
              background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
              border-radius: 8px;
              border: 1px solid #e2e8f0;
            }
            
            .info-card {
              text-align: center;
              padding: 10px;
              background: white;
              border-radius: 6px;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            }
            
            .info-card .label {
              display: block;
              font-size: 10px;
              color: #64748b;
              text-transform: uppercase;
              font-weight: 600;
              margin-bottom: 4px;
              letter-spacing: 0.5px;
            }
            
            .info-card .value {
              font-size: 14px;
              font-weight: 700;
              color: #1e293b;
            }
            
            .search-info {
              margin-bottom: 15px;
              padding: 10px 15px;
              background: #fef3c7;
              border: 1px solid #f59e0b;
              border-radius: 6px;
              font-size: 12px;
            }
            
            .print-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 20px;
              font-size: 10px;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
              border-radius: 8px;
              overflow: hidden;
            }
            
            .print-table th {
              background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
              color: white;
              border: none;
              padding: 8px 6px;
              text-align: left;
              font-weight: 600;
              font-size: 9px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            
            .print-table td {
              border-bottom: 1px solid #e2e8f0;
              padding: 6px;
              vertical-align: middle;
              background: white;
            }
            
            .print-table tbody tr:nth-child(even) {
              background: #f8fafc;
            }
            
            .print-table tbody tr:hover {
              background: #e2e8f0;
            }
            
            .print-table tbody tr:nth-child(10n) {
              page-break-after: always;
            }
            
            .print-table tbody tr:nth-child(10n+1) {
              page-break-before: always;
            }
            
            .print-table img {
              max-width: 40px;
              height: 40px;
              border-radius: 4px;
              object-fit: cover;
              border: 1px solid #e2e8f0;
            }
            
            .summary-section {
              margin-top: 20px;
              padding: 15px;
              background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
              border-radius: 8px;
              border: 1px solid #0ea5e9;
            }
            
            .summary-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
              gap: 10px;
            }
            
            .summary-item {
              text-align: center;
              padding: 8px;
              background: white;
              border-radius: 4px;
              border: 1px solid #bae6fd;
            }
            
            .summary-item .label {
              display: block;
              font-size: 9px;
              color: #0369a1;
              text-transform: uppercase;
              font-weight: 600;
              margin-bottom: 2px;
            }
            
            .summary-item .value {
              font-size: 12px;
              font-weight: 700;
              color: #1e293b;
            }
            
            .print-footer {
              margin-top: 25px;
              text-align: center;
              font-size: 9px;
              color: #64748b;
              border-top: 2px solid #e2e8f0;
              padding-top: 12px;
            }
            
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .text-blue { color: #2563eb; }
            .text-green { color: #16a34a; }
            .text-gray { color: #64748b; }
            .font-semibold { font-weight: 600; }
            .font-bold { font-weight: 700; }
            
            .no-data {
              text-align: center;
              padding: 40px;
              color: #64748b;
              font-style: italic;
              font-size: 12px;
            }
            
            /* Ensure consistent column widths */
            .col-sno { width: 40px; }
            .col-name { width: 180px; }
            .col-image { width: 50px; }
            .col-available { width: 60px; }
            .col-ordered { width: 60px; }
            .col-amount { width: 70px; }
            .col-discount { width: 70px; }
            .col-final { width: 80px; }
          </style>
        </head>
        <body>
          <div class="print-container">
            <div class="print-header">
              <h1>Orders Report</h1>
              <p class="subtitle">HolyGift E-commerce Platform</p>
              <p class="date-range">📅 ${fromDate.split("T")[0]} to ${
      toDate.split("T")[0]
    }</p>
            </div>

            ${
              debouncedSearch
                ? `
              <div class="search-info">
                <strong>🔍 Search Filter Applied:</strong> "${debouncedSearch}"
              </div>
            `
                : ""
            }

            <table class="print-table">
              <thead>
                <tr>
                  <th class="col-sno">S.No.</th>
                  <th class="col-name">Product Name</th>
                  <th class="col-image">Image</th>
                  <th class="col-available">Available</th>
                  <th class="col-ordered">Ordered</th>
                  <th class="col-amount">Amount</th>
                  <th class="col-discount">Discount</th>
                  <th class="col-final">Final Amount</th>
                </tr>
              </thead>
              <tbody>
                ${
                  ordersData.length > 0
                    ? ordersData
                        .map((order, index) => {
                          const serialNo =
                            (pagination.currentPage - 1) * limit + index + 1;
                          return `
                      <tr>
                        <td class="text-center font-semibold">${serialNo}</td>
                        <td class="font-semibold" style="max-width: 180px; word-wrap: break-word;">${
                          order.title
                        }</td>
                        <td class="text-center">
                          ${
                            order.images[0]
                              ? `<img src="${order.images[0]}" alt="${order.title}" onerror="this.style.display='none'; this.parentNode.innerHTML='📷';">`
                              : "📷"
                          }
                        </td>
                        <td class="text-center">${order.available_quantity}</td>
                        <td class="text-center font-bold text-blue">${
                          order.order_quantity
                        }</td>
                        <td class="text-right font-semibold">৳${order.amount.toFixed(
                          2
                        )}</td>
                        <td class="text-right font-semibold text-green">৳${order.discount.toFixed(
                          2
                        )}</td>
                        <td class="text-right font-bold">৳${order.after_discount.toFixed(
                          2
                        )}</td>
                      </tr>
                    `;
                        })
                        .join("")
                    : `<tr><td colspan="8" class="no-data">No orders found for the selected criteria</td></tr>`
                }
              </tbody>
            </table>

            ${
              ordersData.length > 0
                ? `
              <div class="summary-section">
                <h3 style="margin: 0 0 10px 0; text-align: center; color: #0369a1; font-size: 14px;">📊 Summary</h3>
                <div class="summary-grid">
                  <div class="summary-item">
                    <span class="label">Total Quantity</span>
                    <div class="value">${totalOrderQuantity}</div>
                  </div>
                  <div class="summary-item">
                    <span class="label">Total Amount</span>
                    <div class="value">৳${totalAmount.toFixed(2)}</div>
                  </div>
                  <div class="summary-item">
                    <span class="label">Total Discount</span>
                    <div class="value">৳${totalDiscount.toFixed(2)}</div>
                  </div>
                  <div class="summary-item">
                    <span class="label">Final Total</span>
                    <div class="value">৳${totalAfterDiscount.toFixed(2)}</div>
                  </div>
                </div>
              </div>
            `
                : ""
            }

            <div class="print-footer">
              <p><strong>Generated from HolyGift Order Management System</strong></p>
              <p>Page ${pagination.currentPage} of ${
      pagination.totalPages
    } | Showing ${ordersData.length} of ${
      pagination.totalItems
    } total records</p>
              <p>Printed on ${new Date().toLocaleString()} | Report ID: ${Date.now()}</p>
            </div>
          </div>

          <script>
            // Auto-print when loaded
            window.onload = function() {
              setTimeout(function() {
                window.print();
                setTimeout(function() {
                  window.close();
                }, 1000);
              }, 500);
            };
            
            // Handle print events
            window.onbeforeprint = function() {
              document.body.style.visibility = 'visible';
            };
            
            window.onafterprint = function() {
              window.close();
            };
          </script>
        </body>
      </html>
    `;

    // Write content to print window
    printWindow.document.write(printContent);
    printWindow.document.close();

    // Handle print completion
    printWindow.onafterprint = () => {
      printWindow.close();
      setIsLoading(false);
      toast.success("✅ Print completed successfully!");
    };

    // Fallback in case onafterprint doesn't fire
    setTimeout(() => {
      setIsLoading(false);
    }, 5000);
  };
  // Handle Excel Download
  const handleExcelDownload = async () => {
    setIsExporting(true);
    try {
      // Prepare data for Excel
      const excelData = ordersData.map((order, index) => {
        const serialNo = (pagination.currentPage - 1) * limit + index + 1;
        return {
          "S.No.": serialNo,
          "Product Name": order.title,
          "Available Quantity": order.available_quantity,
          "Order Quantity": order.order_quantity,
          "Amount (৳)": order.amount,
          "Discount (৳)": order.discount,
          "Final Amount (৳)": order.after_discount,
        };
      });

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelData);

      // Set column widths
      const colWidths = [
        { wch: 8 }, // S.No.
        { wch: 40 }, // Product Name
        { wch: 18 }, // Available Quantity
        { wch: 15 }, // Order Quantity
        { wch: 15 }, // Amount (৳)
        { wch: 15 }, // Discount (৳)
        { wch: 18 }, // Final Amount (৳)
      ];
      ws["!cols"] = colWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, "Orders");

      // Generate Excel file
      const fileName = `orders_${fromDate.split("T")[0]}_to_${
        toDate.split("T")[0]
      }_page_${pagination.currentPage}.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast.success("✅ Excel file downloaded successfully!");
    } catch (error) {
      console.error("Error generating Excel file:", error);
      toast.error("❌ Failed to generate Excel file");
    } finally {
      setIsExporting(false);
    }
  };

  // Handle Export All Data (if you want to export all pages, not just current page)
  const handleExportAll = async () => {
    setIsExporting(true);
    try {
      // Fetch all data without pagination
      const params = new URLSearchParams({
        from: fromDate,
        to: toDate,
        limit: "10000", // Large number to get all data
        page: "1",
      });
      if (debouncedSearch.trim()) {
        params.append("search", debouncedSearch.trim());
      }

      const response = await api.get(`/order/print?${params.toString()}`);
      if (response?.data) {
        const { data: allOrdersData } = response.data.data;

        // Prepare data for Excel
        const excelData = allOrdersData.map(
          (order: OrderData, index: number) => {
            return {
              "S.No.": index + 1,
              "Product Name": order.title,
              "Available Quantity": order.available_quantity,
              "Order Quantity": order.order_quantity,
              "Amount (৳)": order.amount,
              "Discount (৳)": order.discount,
              "Final Amount (৳)": order.after_discount,
            };
          }
        );

        // Create workbook and worksheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelData);

        // Set column widths
        const colWidths = [
          { wch: 8 }, // S.No.
          { wch: 40 }, // Product Name
          { wch: 18 }, // Available Quantity
          { wch: 15 }, // Order Quantity
          { wch: 15 }, // Amount (৳)
          { wch: 15 }, // Discount (৳)
          { wch: 18 }, // Final Amount (৳)
        ];
        ws["!cols"] = colWidths;

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, "Orders");

        // Generate Excel file
        const fileName = `orders_${fromDate.split("T")[0]}_to_${
          toDate.split("T")[0]
        }_all_data.xlsx`;
        XLSX.writeFile(wb, fileName);

        toast.success("✅ All orders exported to Excel successfully!");
      }
    } catch (error) {
      console.error("Error exporting all data:", error);
      toast.error("❌ Failed to export all data");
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
            Print Orders
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[95vw] lg:max-w-7xl h-[90vh] flex flex-col p-0 gap-0">
          {/* Header Section */}
          <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
            <DialogTitle className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-600" />
              Print Orders Report
            </DialogTitle>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-3">
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium">
                    {fromDate.split("T")[0]} to {toDate.split("T")[0]}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Package className="h-4 w-4" />
                  <span className="font-medium">
                    {pagination.totalItems} total orders
                  </span>
                </div>
              </div>
              {debouncedSearch && (
                <div className="flex items-center gap-1 text-sm text-orange-600 bg-orange-50 px-2 py-1 rounded-md">
                  <Search className="h-3 w-3" />
                  <span>Filtered: "{debouncedSearch}"</span>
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
                placeholder="Search orders by product name..."
                value={searchQuery}
                onChange={handleSearchChange}
                className=" bg-white sm:focus-visible:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none pl-8"
                disabled={isFetching}
              />
              {isFetching && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                </div>
              )}
            </div>
          </div>

          {/* Content Section */}
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {isFetching ? (
                <TableSkeleton />
              ) : ordersData.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <Package className="h-16 w-16 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Orders Found
                  </h3>
                  <p className="text-gray-500 max-w-sm">
                    {debouncedSearch
                      ? `No orders found matching "${debouncedSearch}" for the selected date range.`
                      : "No orders found for the selected date range. Try adjusting your filters."}
                  </p>
                </div>
              ) : (
                <>
                  {/* Controls Bar */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="limit"
                        className="text-sm font-medium text-gray-700"
                      >
                        Show
                      </label>
                      <select
                        id="limit"
                        value={limit}
                        onChange={(e) =>
                          handleLimitChange(Number(e.target.value))
                        }
                        className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={isFetching}
                      >
                        {limitOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      <span className="text-sm text-gray-700">entries</span>
                    </div>
                    <div className="text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-md border">
                      Showing{" "}
                      <span className="font-medium text-gray-900">
                        {(pagination.currentPage - 1) * limit + 1}
                      </span>{" "}
                      to{" "}
                      <span className="font-medium text-gray-900">
                        {Math.min(
                          pagination.currentPage * limit,
                          pagination.totalItems
                        )}
                      </span>{" "}
                      of{" "}
                      <span className="font-medium text-gray-900">
                        {pagination.totalItems}
                      </span>{" "}
                      entries
                    </div>
                  </div>

                  {/* Table */}
                  <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                    <Table>
                      <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                          <TableRow
                            key={headerGroup.id}
                            className="bg-gray-50 border-b"
                          >
                            {headerGroup.headers.map((header) => {
                              return (
                                <TableHead
                                  key={header.id}
                                  className="font-semibold text-gray-900 text-xs uppercase tracking-wider"
                                >
                                  {header.isPlaceholder
                                    ? null
                                    : flexRender(
                                        header.column.columnDef.header,
                                        header.getContext()
                                      )}
                                </TableHead>
                              );
                            })}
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
                              data-state={row.getIsSelected() && "selected"}
                            >
                              {row.getVisibleCells().map((cell) => (
                                <TableCell
                                  key={cell.id}
                                  className="py-3 text-sm"
                                >
                                  {flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext()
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
                    </Table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between mt-6">
                    <div className="text-sm text-gray-600">
                      Page{" "}
                      <span className="font-medium text-gray-900">
                        {pagination.currentPage}
                      </span>{" "}
                      of{" "}
                      <span className="font-medium text-gray-900">
                        {pagination.totalPages}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(1)}
                        disabled={!pagination.hasPrevPage || isFetching}
                        className="text-xs"
                      >
                        First
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handlePageChange(pagination.currentPage - 1)
                        }
                        disabled={!pagination.hasPrevPage || isFetching}
                        className="text-xs"
                      >
                        Previous
                      </Button>
                      {getPageNumbers().map((page) => (
                        <Button
                          key={page}
                          variant={
                            pagination.currentPage === page
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          onClick={() => handlePageChange(page)}
                          disabled={isFetching}
                          className="text-xs min-w-[32px]"
                        >
                          {page}
                        </Button>
                      ))}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handlePageChange(pagination.currentPage + 1)
                        }
                        disabled={!pagination.hasNextPage || isFetching}
                        className="text-xs"
                      >
                        Next
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(pagination.totalPages)}
                        disabled={!pagination.hasNextPage || isFetching}
                        className="text-xs"
                      >
                        Last
                      </Button>
                    </div>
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
                <Button
                  onClick={handlePrint}
                  disabled={isFetching || isLoading || ordersData.length === 0}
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
                    isFetching || isExporting || ordersData.length === 0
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
                      Export Page
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleExportAll}
                  disabled={
                    isFetching || isExporting || ordersData.length === 0
                  }
                  variant="outline"
                  className="flex-1 sm:flex-none"
                >
                  {isExporting ? (
                    "Exporting..."
                  ) : (
                    <>
                      <FileDown className="h-4 w-4 mr-2" />
                      Export All
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrintOrders;
