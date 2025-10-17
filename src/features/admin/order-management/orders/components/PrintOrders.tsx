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
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { Printer } from "lucide-react";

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

const limitOptions = [2, 5, 10, 25, 50, 100];

// Bengali font loader utility - loads from public folder
const loadBengaliFont = async (doc: jsPDF): Promise<boolean> => {
  try {
    // Fetch the font from public folder
    const fontUrl = "/BalooDa2-VariableFont_wght.ttf";

    const response = await fetch(fontUrl);
    if (!response.ok) throw new Error("Font fetch failed");

    const fontArrayBuffer = await response.arrayBuffer();
    const fontBytes = new Uint8Array(fontArrayBuffer);

    // Convert to base64
    let binary = "";
    for (let i = 0; i < fontBytes.byteLength; i++) {
      binary += String.fromCharCode(fontBytes[i]);
    }
    const fontBase64 = btoa(binary);

    // Add font to jsPDF
    doc.addFileToVFS("BalooDa2.ttf", fontBase64);
    doc.addFont("BalooDa2.ttf", "BalooDa2", "normal");

    return true;
  } catch (error) {
    console.error("Failed to load Bengali font:", error);
    return false;
  }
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

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const columns: ColumnDef<OrderData>[] = [
    {
      accessorKey: "serialNo",
      header: "S.No.",
      cell: ({ row }) => {
        const serialNo = (pagination.currentPage - 1) * limit + row.index + 1;
        return <span>{serialNo}</span>;
      },
    },
    {
      accessorKey: "title",
      header: "Name",
    },
    {
      accessorKey: "images",
      header: "Images",
      cell: ({ row }) => {
        return (
          <Image
            src={row.original?.images[0]}
            alt={row?.original?.title}
            width={70}
            height={70}
            className="object-cover rounded"
          />
        );
      },
    },
    {
      accessorKey: "available_quantity",
      header: "Available Quantity",
    },
    {
      accessorKey: "order_quantity",
      header: "Order Quantity",
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => {
        return <span>${row.original.amount.toFixed(2)}</span>;
      },
    },
    {
      accessorKey: "discount",
      header: "Discount",
      cell: ({ row }) => {
        return <span>${row.original.discount.toFixed(2)}</span>;
      },
    },
    {
      accessorKey: "after_discount",
      header: "After Discount",
      cell: ({ row }) => {
        return <span>${row.original.after_discount.toFixed(2)}</span>;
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

  // Handle Print Function with Bengali Support
  const handlePrint = async () => {
    setIsLoading(true);
    try {
      // PDF margin constants
      const PDF_MARGIN_X = 7;
      const PDF_MARGIN_Y = 7;

      const doc = new jsPDF();

      // Load Bengali font
      toast.info("Loading Bengali font...");
      const fontLoaded = await loadBengaliFont(doc);

      if (fontLoaded) {
        doc.setFont("BalooDa2");
        toast.success("Bengali font loaded successfully!");
      } else {
        toast.warning(
          "Using default font. Bengali characters may not display correctly."
        );
        doc.setFont("helvetica");
      }

      // Add title
      doc.setFontSize(18);
      doc.setTextColor(40, 40, 40);
      doc.text("Print Orders", PDF_MARGIN_X, 20);

      // Add date range and total orders
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(
        `Date range: ${fromDate.split("T")[0]} to ${toDate.split("T")[0]}`,
        PDF_MARGIN_X,
        28
      );
      doc.text(`Total orders: ${pagination.totalItems}`, PDF_MARGIN_X, 34);

      if (debouncedSearch) {
        doc.text(`Filtered by: "${debouncedSearch}"`, PDF_MARGIN_X, 40);
      }

      // Prepare table data
      const tableData = ordersData.map((order, index) => {
        const serialNo = (pagination.currentPage - 1) * limit + index + 1;
        return [
          serialNo.toString(),
          order.title,
          order.available_quantity.toString(),
          order.order_quantity.toString(),
          `$${order.amount.toFixed(2)}`,
          `$${order.discount.toFixed(2)}`,
          `$${order.after_discount.toFixed(2)}`,
        ];
      });

      // Generate table with Bengali font support
      autoTable(doc, {
        head: [
          [
            "S.No.",
            "Name",
            "Available Quantity",
            "Order Quantity",
            "Amount",
            "Discount",
            "After Discount",
          ],
        ],
        body: tableData,
        startY: debouncedSearch ? 45 : 40,
        theme: "striped",
        headStyles: {
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42],
          fontStyle: "bold",
          fontSize: 10,
          halign: "left",
          lineWidth: 0.5,
          lineColor: [226, 232, 240],
          font: fontLoaded ? "BalooDa2" : "helvetica",
        },
        bodyStyles: {
          textColor: [51, 65, 85],
          fontSize: 9,
          cellPadding: 4,
          font: fontLoaded ? "BalooDa2" : "helvetica",
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        styles: {
          lineWidth: 0.5,
          lineColor: [226, 232, 240],
          cellPadding: 3,
          font: fontLoaded ? "BalooDa2" : "helvetica",
        },
        columnStyles: {
          0: { cellWidth: 15, halign: "center" },
          1: { cellWidth: 50 },
          2: { cellWidth: 30, halign: "center" },
          3: { cellWidth: 25, halign: "center" },
          4: { cellWidth: 25, halign: "right" },
          5: { cellWidth: 25, halign: "right" },
          6: { cellWidth: 25, halign: "right" },
        },
        margin: {
          top: PDF_MARGIN_Y,
          right: PDF_MARGIN_X,
          bottom: PDF_MARGIN_Y,
          left: PDF_MARGIN_X,
        },
      });

      // Add footer with page numbers
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
          `Page ${i} of ${pageCount}`,
          doc.internal.pageSize.getWidth() / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        );
      }

      // Save the PDF
      const fileName = `orders_${fromDate.split("T")[0]}_to_${
        toDate.split("T")[0]
      }_page_${pagination.currentPage}.pdf`;
      doc.save(fileName);

      toast.success("PDF generated successfully!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsLoading(false);
    }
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
          "Amount ($)": order.amount,
          "Discount ($)": order.discount,
          "After Discount ($)": order.after_discount,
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
        { wch: 12 }, // Amount ($)
        { wch: 12 }, // Discount ($)
        { wch: 15 }, // After Discount ($)
      ];
      ws["!cols"] = colWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, "Orders");

      // Generate Excel file
      const fileName = `orders_${fromDate.split("T")[0]}_to_${toDate.split("T")[0]}_page_${pagination.currentPage}.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast.success("Excel file downloaded successfully!");
    } catch (error) {
      console.error("Error generating Excel file:", error);
      toast.error("Failed to generate Excel file");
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
              "Amount ($)": order.amount,
              "Discount ($)": order.discount,
              "After Discount ($)": order.after_discount,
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
          { wch: 12 }, // Amount ($)
          { wch: 12 }, // Discount ($)
          { wch: 15 }, // After Discount ($)
        ];
        ws["!cols"] = colWidths;

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, "Orders");

        // Generate Excel file
        const fileName = `orders_${fromDate.split("T")[0]}_to_${toDate.split("T")[0]}_all_data.xlsx`;
        XLSX.writeFile(wb, fileName);

        toast.success("All orders exported to Excel successfully!");
      }
    } catch (error) {
      console.error("Error exporting all data:", error);
      toast.error("Failed to export all data");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button onClick={() => setIsOpen(true)}>
            {" "}
            <Printer className="h-4 w-4" /> Print
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-7xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Print Orders</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Date range: {fromDate.split("T")[0]} to {toDate.split("T")[0]}
            </p>
            <p className="text-sm text-muted-foreground">
              Total orders: {pagination.totalItems}
            </p>
          </DialogHeader>
          <div className="p-4 border-b">
            <div className="relative">
              <Input
                type="text"
                placeholder="Search orders by title..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10"
                disabled={isFetching}
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg
                  className="h-4 w-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>
          </div>
          <div className="max-h-[calc(90vh-16rem)] overflow-y-auto p-4">
            {isFetching ? (
              <div className="flex items-center justify-center h-32">
                <p>Loading orders data...</p>
              </div>
            ) : ordersData.length === 0 ? (
              <div className="flex items-center justify-center h-32">
                <p>
                  {debouncedSearch
                    ? `No orders found for "${debouncedSearch}"`
                    : "No orders found for the selected date range"}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <label htmlFor="limit" className="text-sm font-medium">
                      Show
                    </label>
                    <select
                      id="limit"
                      value={limit}
                      onChange={(e) =>
                        handleLimitChange(Number(e.target.value))
                      }
                      className="border rounded px-2 py-1"
                      disabled={isFetching}
                    >
                      {limitOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <label htmlFor="limit" className="text-sm font-medium">
                      entries
                    </label>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Showing {(pagination.currentPage - 1) * limit + 1} to{" "}
                    {Math.min(
                      pagination.currentPage * limit,
                      pagination.totalItems
                    )}{" "}
                    of {pagination.totalItems} entries
                    {debouncedSearch && (
                      <span className="ml-2">
                        (filtered by "{debouncedSearch}")
                      </span>
                    )}
                  </div>
                </div>
                <div className="overflow-hidden rounded-md border mb-4">
                  <Table>
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                          {headerGroup.headers.map((header) => {
                            return (
                              <TableHead key={header.id}>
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
                        table.getRowModel().rows.map((row) => (
                          <TableRow
                            key={row.id}
                            data-state={row.getIsSelected() && "selected"}
                          >
                            {row.getVisibleCells().map((cell) => (
                              <TableCell key={cell.id}>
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
                            className="h-24 text-center"
                          >
                            No results.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(1)}
                      disabled={!pagination.hasPrevPage || isFetching}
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
                    >
                      Next
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.totalPages)}
                      disabled={!pagination.hasNextPage || isFetching}
                    >
                      Last
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
          <DialogFooter className="flex gap-2">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isFetching || isLoading || isExporting}
              >
                Cancel
              </Button>
            </DialogClose>
            <div className="flex gap-2">
              <Button
                onClick={handlePrint}
                disabled={isFetching || isLoading || ordersData.length === 0}
              >
                {isLoading ? "Generating..." : "Print PDF"}
              </Button>
              <Button
                onClick={handleExcelDownload}
                disabled={isFetching || isExporting || ordersData.length === 0}
                variant="secondary"
              >
                {isExporting ? "Exporting..." : "Export Current"}
              </Button>
              <Button
                onClick={handleExportAll}
                disabled={isFetching || isExporting || ordersData.length === 0}
                variant="outline"
              >
                {isExporting ? "Exporting..." : "Export All"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrintOrders;
