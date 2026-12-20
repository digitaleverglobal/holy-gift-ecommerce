"use client";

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
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Eye, Loader2 } from "lucide-react";
import Pagination from "@/components/Shared/Pagination";
import { steadfastTrackingUrl } from "@/lib/delivery/steadfastTracking";

interface OrderHistoryItem {
  _id: string;
  order_status: string;
  invoice_id: string;
  shipping_address: string;
  grand_total: number;
  discount_amount: number;
  coupon_discount_amount?: number;
  paid_amount: number;
  due_amount: number;
  customer?: {
    _id: string;
    name: string;
    phone: string;
  };
  assigned_to?: {
    _id: string;
    name: string;
  };
  steadfast_status?: string;
  steadfast_tracking_code?: string;
  steadfast_tracking_link?: string;
  courier?: string;
  items?: {
    _id?: string;
    quantity: number;
    unit_price?: number;
    product_variant_id?: {
      SKU?: string;
      special_price?: number;
      regular_price?: number;
      stock?: number;
      product_id?: {
        title?: string;
      };
    };
  }[];
  createdAt: string;
}

const ORDER_STATUS_MAP: Record<string, string> = {
  pending: "Pending",
  not_responding: "Not Responding",
  confirmed: "Confirmed",
  processing: "Processing",
  in_courier: "In Courier",
  delivered: "Delivered",
  completed: "Completed",
  cancelled: "Cancelled",
  returned: "Returned",
  partially_returned: "Partially Returned",
  pending_return: "Pending Return",
  hold: "Hold",
  damaged: "Damaged",
  hand_delivery: "Hand Delivery",
  hand_delivery_completed: "Hand Delivery Completed",
  other: "Other",
  in_complete: "Incomplete",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  not_responding: "bg-gray-100 text-gray-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  in_courier: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
  returned: "bg-orange-100 text-orange-800",
  partially_returned: "bg-amber-100 text-amber-800",
  pending_return: "bg-rose-100 text-rose-800",
  hold: "bg-slate-100 text-slate-800",
  damaged: "bg-red-200 text-red-900",
  hand_delivery: "bg-teal-100 text-teal-800",
  hand_delivery_completed: "bg-cyan-100 text-cyan-800",
  other: "bg-gray-100 text-gray-600",
  in_complete: "bg-gray-100 text-gray-600",
};

interface OrderHistoryTableProps {
  phone: string;
}

export default function OrderHistoryTable({ phone }: OrderHistoryTableProps) {
  const [data, setData] = useState<OrderHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const [jumpPage, setJumpPage] = useState("");
  const [statusSummary, setStatusSummary] = useState<Record<string, number>>(
    {},
  );

  const limitOptions = [10, 25, 50, 100];

  const fetchOrders = useCallback(async () => {
    if (!phone) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/order-history?phone=${encodeURIComponent(phone)}&page=${page}&limit=${limit}`,
      );
      const json = await res.json();
      if (json.success) {
        setData(json.data.data || []);
        setTotal(json.data.total || 0);
        if (json.data.statusSummary) {
          setStatusSummary(json.data.statusSummary);
        }
      }
    } catch {
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [phone, page, limit]);

  useEffect(() => {
    setPage(1);
  }, [phone, limit]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const totalPages = Math.ceil(total / limit);

  const columns: ColumnDef<OrderHistoryItem>[] = [
    {
      accessorKey: "order_status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.order_status;
        const colorClass = STATUS_COLORS[status] || "bg-gray-100 text-gray-600";
        return (
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${colorClass}`}
          >
            {ORDER_STATUS_MAP[status] ?? status}
          </span>
        );
      },
    },
    {
      accessorKey: "invoice_id",
      header: "Invoice",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1 min-w-[200px] max-w-[300px]">
          <Link
            href={`/admin/order-management/${row.original._id}`}
            className="text-primary hover:underline font-medium"
            target="_blank"
          >
            {row.original.invoice_id}
          </Link>
          <div className="flex-1">
            {row.original.items?.map((item, index) => {
              const variant = item.product_variant_id;
              const product = variant?.product_id;
              return (
                <div key={index} className="text-xs text-gray-600 text-wrap">
                  {item.quantity} x {product?.title || "Product"}{" "}
                  {variant?.SKU ? `(${variant.SKU})` : ""} —{" "}
                  {variant?.special_price ?? variant?.regular_price ?? 0}Tk
                </div>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "nameAndNumber",
      header: "Name & Number",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <span className="font-medium text-sm">
            {row.original.customer?.name || "N/A"}
          </span>
          <span className="text-xs text-gray-600">
            {row.original.customer?.phone || "N/A"}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "shipping_address",
      header: "Address",
      cell: ({ row }) => (
        <div className="max-w-[250px] text-sm text-wrap">
          {row.original.shipping_address || "N/A"}
        </div>
      ),
    },
    {
      accessorKey: "summary",
      header: "Summary",
      cell: ({ row }) => {
        const discountAmount = row.original.discount_amount || 0;
        const couponDiscount = row.original.coupon_discount_amount || 0;
        const totalDiscount = discountAmount + couponDiscount;
        return (
          <div className="flex flex-col gap-1 text-sm">
            <span className="text-blue-600">
              Total: {row.original.grand_total}
            </span>
            {totalDiscount > 0 && (
              <span className="text-orange-500">Less: {totalDiscount}</span>
            )}
            <span className="text-green-600">
              Paid: {row.original.paid_amount}
            </span>
            <span className="text-red-600">Due: {row.original.due_amount}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "employee",
      header: "Employee",
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.assigned_to?.name || "N/A"}
        </span>
      ),
    },
    {
      accessorKey: "courier_status",
      header: "Courier Status",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1 text-xs">
          {row.original.steadfast_status && (
            <span
              className={`px-2 py-1 rounded font-medium w-fit ${
                row.original.steadfast_status === "delivered"
                  ? "bg-green-100 text-green-800"
                  : row.original.steadfast_status === "in_review"
                    ? "bg-yellow-100 text-yellow-800"
                    : row.original.steadfast_status === "cancelled"
                      ? "bg-red-100 text-red-800"
                      : "bg-blue-100 text-blue-800"
              }`}
            >
              {row.original.steadfast_status}
            </span>
          )}
          {row.original.steadfast_tracking_code && (
            steadfastTrackingUrl(row.original) ? (
              <Link
                href={steadfastTrackingUrl(row.original)!}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 hover:underline font-mono bg-blue-50 px-1 py-0.5 rounded w-fit"
              >
                {row.original.steadfast_tracking_code}
              </Link>
            ) : (
              <span
                className="font-mono bg-gray-100 text-gray-700 px-1 py-0.5 rounded w-fit"
                title="Steadfast did not return a tracking link for this parcel."
              >
                {row.original.steadfast_tracking_code}
              </span>
            )
          )}
          {!row.original.steadfast_status &&
            !row.original.steadfast_tracking_code && (
              <span className="text-gray-400">N/A</span>
            )}
        </div>
      ),
    },
    {
      id: "actions",
      header: "View",
      cell: ({ row }) => (
        <Link
          href={`/admin/order-management/${row.original._id}`}
          target="_blank"
          className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-gray-100 transition-colors"
        >
          <Eye className="h-4 w-4 text-gray-600" />
        </Link>
      ),
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: totalPages,
  });

  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-8">
        <div className="flex items-center justify-center gap-2 text-gray-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Loading order history...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-medium text-gray-900">
              Order History
            </h2>
            <p className="text-sm text-gray-600">
              {total} order{total !== 1 ? "s" : ""} found for this number
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="oh-limit" className="text-sm font-medium">
              Show
            </label>
            <select
              id="oh-limit"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="border rounded px-2 py-1 text-sm"
            >
              {limitOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <label htmlFor="oh-limit" className="text-sm font-medium">
              entries
            </label>
          </div>
        </div>
      </div>

      {Object.keys(statusSummary).length > 0 && (
        <div className="px-4 py-3 border-b border-gray-200">
          <div className="flex flex-wrap gap-2">
            {Object.entries(statusSummary)
              .sort(([, a], [, b]) => b - a)
              .map(([status, count]) => (
                <span
                  key={status}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                    STATUS_COLORS[status] || "bg-gray-100 text-gray-600"
                  }`}
                >
                  {ORDER_STATUS_MAP[status] ?? status}
                  <span className="font-bold">({count})</span>
                </span>
              ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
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
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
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
                  No orders found for this number.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="px-4 py-3 border-t border-gray-200">
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="flex-1 w-full">
            <Pagination
              pagination={{
                page,
                limit,
                total,
                totalPages,
              }}
              currentPage={page}
              updateQuery={(key, value) => {
                if (key === "page") {
                  setPage(Number(value));
                }
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium whitespace-nowrap">
              Jump to page:
            </label>
            <input
              type="number"
              min={1}
              max={totalPages || 1}
              value={jumpPage}
              onChange={(e) => setJumpPage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const p = Number(jumpPage);
                  if (p >= 1 && p <= totalPages) {
                    setPage(p);
                    setJumpPage("");
                  }
                }
              }}
              className="border rounded px-2 py-1 w-16 text-sm"
              placeholder="#"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
