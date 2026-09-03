"use client";

import { useState, useEffect } from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
  SortingState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  MoreHorizontal,
  Package,
  Phone,
  MapPin,
  Truck,
  Calendar,
  User,
  DollarSign,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { OrderStatusBadge } from "./OrderStatusTabs";
import type { OrderTableData } from "../types/order-management";
import { format } from "date-fns";
import { copyToClipboard } from "@/utils/copyUtils";
import { CrossSellBadge } from "@/components/Shared/CrossSellBadge";
import { BumpOrderBadge } from "@/components/Shared/BumpOrderBadge";

interface OrderDataTableProps {
  data: OrderTableData[];
  loading?: boolean;
  onCourierTrackingClick: (orderId: string) => void;
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  onPageChange: (page: number) => void;
}

export function OrderDataTable({
  data,
  loading = false,
  onCourierTrackingClick,
  pagination,
  onPageChange,
}: OrderDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);

  // Debug: Log first few orders to see bump order data
  useEffect(() => {
    if (data && data.length > 0) {
      console.log("🔍 Frontend: First 3 orders in OrderDataTable:", data.slice(0, 3).map(order => ({
        invoice_id: order.invoice_id,
        is_bump_order: order.is_bump_order,
        parent_order_id: order.parent_order_id,
        parent_order_id_type: typeof order.parent_order_id,
        parent_order: order.parent_order,
      })));
    }
  }, [data]);

  // Format currency
  const formatCurrency = (amount: number) => {
    return `৳${amount.toLocaleString()}`;
  };

  // Format date
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "MMM dd, yyyy");
  };

  // Format datetime
  const formatDateTime = (dateString: string) => {
    return format(new Date(dateString), "MMM dd, yyyy hh:mm a");
  };

  const columns: ColumnDef<OrderTableData>[] = [
    // Select column
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
          className="translate-y-[2px]"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          className="translate-y-[2px]"
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
    },

    // Order Status column
    {
      accessorKey: "status",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 px-2 lg:px-3"
        >
          Status
          {column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => <OrderStatusBadge status={row.getValue("status")} />,
      size: 120,
    },

    // Channel provenance is independent from the central operational status.
    {
      id: "channel",
      header: "Channel",
      cell: ({ row }) => {
        const order = row.original;
        const isWoo = order.source_channel === "woocommerce";
        const isShopify = order.source_channel === "shopify";
        const channelLabel = isWoo
          ? "WooCommerce"
          : isShopify
            ? "Shopify"
            : order.source_channel || "Internal";

        return (
          <div className="min-w-[150px] space-y-1">
            <Badge variant={isWoo || isShopify ? "default" : "secondary"} className="text-xs">
              {channelLabel}
            </Badge>
            {order.source_store_name_snapshot && (
              <div className="text-xs font-medium">{order.source_store_name_snapshot}</div>
            )}
            {order.external_order_number && (
              <div className="text-xs text-muted-foreground">
                External #{order.external_order_number}
              </div>
            )}
            {order.woo_status && (
              <div className="text-xs text-muted-foreground">
                Woo status: {order.woo_status}
              </div>
            )}
            {order.shopify_status && (
              <div className="text-xs text-muted-foreground">
                Shopify: {order.shopify_status} · {order.shopify_financial_status || "unknown payment"} · {order.shopify_fulfillment_status || "unfulfilled"}
              </div>
            )}
            {order.sync_status === "needs_review" && (
              <Badge variant="destructive" className="text-xs">Needs review</Badge>
            )}
          </div>
        );
      },
      size: 180,
    },

    // Notes column
    {
      accessorKey: "notes",
      header: "Notes",
      cell: ({ row }) => {
        const order = row.original;
        const notes = order.notes || "";

        return (
          <div className="max-w-[200px]">
            {notes ? (
              <div
                className="text-sm text-muted-foreground truncate"
                title={notes}
              >
                {notes}
              </div>
            ) : (
              <div className="text-xs text-gray-400">No notes</div>
            )}
          </div>
        );
      },
      size: 200,
    },

    // Invoice ID → shows invoice ID, list of products with price, plus View Stock button
    {
      accessorKey: "invoice_id",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 px-2 lg:px-3"
        >
          Invoice & Products
          {column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => {
        const order = row.original;

        return (
          <div className="space-y-2 min-w-[250px]">
            {/* Invoice ID */}
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs">
                {order.invoice_id || `#${order._id.slice(-6)}`}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => copyToClipboard(order.invoice_id || order._id)}
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>

            {/* Products List */}
            <div className="space-y-1">
              {order.items.map((item, index) => (
                <div key={item._id} className="text-xs text-muted-foreground">
                  {item.product_variant_id?.product_id?.name ||
                    item.product_title_snapshot ||
                    "Unknown Product"}
                  {item.product_variant_id?.color &&
                    ` - ${item.product_variant_id.color}`}
                  {item.product_variant_id?.size &&
                    ` (${item.product_variant_id.size})`}
                  <span className="font-medium text-foreground ml-1">
                    ({formatCurrency(item.unit_price)})
                  </span>
                  <span className="text-muted-foreground ml-1">
                    × {item.quantity}
                  </span>
                </div>
              ))}
            </div>

            {/* View Stock Button */}
            <Button variant="outline" size="sm" className="h-7 text-xs">
              <Package className="h-3 w-3 mr-1" />
              View Stock
            </Button>
          </div>
        );
      },
      size: 280,
    },

    // Customer → name, mobile (with copy-to-clipboard), and order source
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => {
        const order = row.original;

        return (
          <div className="space-y-2 min-w-[200px]">
            {/* Customer Name */}
            <div className="font-medium text-sm">
              {order.customer.name}
              {order.customer.is_snapshot && (
                <span className="ml-1 text-xs font-normal text-muted-foreground">(guest)</span>
              )}
            </div>

            {/* Mobile with copy */}
            <div className="flex items-center gap-2">
              <Phone className="h-3 w-3 text-muted-foreground" />
              <span className="text-sm font-mono">
                {order.customer.phone || "No phone"}
              </span>
              {order.customer.phone && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => copyToClipboard(order.customer.phone)}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              )}
            </div>

            {/* Order Source */}
            {order.order_source && (
              <Badge variant="secondary" className="text-xs">
                {order.order_source.name}
              </Badge>
            )}

            {/* Cross-Sell Badge */}
            <CrossSellBadge
              hasAdditionalProducts={order.has_additional_products}
              saleType={order.sale_type}
              additionalProductsAmount={order.additional_products_amount}
            />

            {/* Bump Order Badge */}
            <BumpOrderBadge
              isBumpOrder={order.is_bump_order}
              parentOrderId={order.parent_order_id}
              parentOrderInvoiceId={order.parent_order?.invoice_id}
            />
          </div>
        );
      },
      size: 220,
    },

    // Date → created date + updated date
    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 px-2 lg:px-3"
        >
          <Calendar className="h-4 w-4 mr-1" />
          Date
          {column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => {
        const order = row.original;

        return (
          <div className="space-y-1 text-sm">
            <div className="font-medium">
              Created: {formatDate(order.createdAt)}
            </div>
            <div className="text-muted-foreground text-xs">
              Updated: {formatDate(order.updatedAt)}
            </div>
          </div>
        );
      },
      size: 140,
    },

    // Address → full address with copy-to-clipboard
    {
      accessorKey: "address",
      header: "Address",
      cell: ({ row }) => {
        const order = row.original;
        const fullAddress = order.address;

        return (
          <div className="space-y-1 min-w-[200px]">
            <div className="flex items-start gap-2">
              <MapPin className="h-3 w-3 text-muted-foreground mt-1 flex-shrink-0" />
              <div className="text-sm">
                <div className="line-clamp-2" title={fullAddress}>
                  {order.address}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 flex-shrink-0"
                onClick={() => copyToClipboard(fullAddress)}
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          </div>
        );
      },
      size: 220,
    },

    // Courier → steadfast invoice number + eye icon → clicking opens modal
    {
      accessorKey: "courier",
      header: "Courier",
      cell: ({ row }) => {
        const order = row.original;

        return (
          <div className="space-y-2 min-w-[180px]">
            {/* Courier Name */}
            {order.courier && (
              <div className="flex items-center gap-2">
                <Truck className="h-3 w-3 text-muted-foreground" />
                <Badge variant="outline" className="text-xs capitalize">
                  {order.courier}
                </Badge>
              </div>
            )}

            {/* Courier Invoice & Tracking */}
            {(order.courier_inv_id || order.steadfast_consignment_id) && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono">
                  {order.courier_inv_id ||
                    `SF-${order.steadfast_consignment_id}`}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => onCourierTrackingClick(order._id)}
                >
                  <Eye className="h-3 w-3" />
                </Button>
              </div>
            )}

            {/* Courier Status */}
            {order.courier_status && (
              <Badge variant="secondary" className="text-xs">
                {order.courier_status}
              </Badge>
            )}

            {/* Submitted Date */}
            {order.courier_submitted_at && (
              <div className="text-xs text-muted-foreground">
                Submitted: {formatDate(order.courier_submitted_at)}
              </div>
            )}
          </div>
        );
      },
      size: 200,
    },

    // Total → total amount, less amount, paid amount, due amount
    {
      accessorKey: "grand_total",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8 px-2 lg:px-3"
        >
          <DollarSign className="h-4 w-4 mr-1" />
          Total
          {column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => {
        const order = row.original;

        return (
          <div className="space-y-1 text-sm min-w-[120px]">
            <div className="font-medium">
              Total: {formatCurrency(order.grand_total)}
            </div>
            <div className="text-xs text-muted-foreground">
              Discount: {formatCurrency(order.discount_amount)}
            </div>
            <div className="text-xs text-green-600">
              Paid: {formatCurrency(order.paid_amount)}
            </div>
            <div className="text-xs text-red-600">
              Due: {formatCurrency(order.due_amount)}
            </div>
          </div>
        );
      },
      size: 140,
    },

    // Assigned → employee name
    {
      accessorKey: "assigned_to",
      header: "Assigned",
      cell: ({ row }) => {
        const order = row.original;

        return (
          <div className="flex items-center gap-2 min-w-[120px]">
            {order.assigned_to ? (
              <>
                <User className="h-3 w-3 text-muted-foreground" />
                <div className="text-sm">
                  <div className="font-medium">{order.assigned_to.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {order.assigned_to.email}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-xs text-gray-400">Not assigned</div>
            )}
          </div>
        );
      },
      size: 140,
    },

    // Actions column
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const order = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  // Navigate to order details
                  window.open(`/admin/orders/${order._id}`, "_blank");
                }}
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => copyToClipboard(order.invoice_id || order._id)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy ID
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => copyToClipboard(order.customer.phone)}
              >
                <Phone className="mr-2 h-4 w-4" />
                Copy Phone
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
      size: 60,
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    enableRowSelection: true,
  });

  if (loading) {
    return (
      <div className="rounded-md border">
        <div className="p-8 text-center text-muted-foreground">
          Loading orders...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="rounded-md border">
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
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="hover:bg-muted/50"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-3">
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
                  className="h-24 text-center text-muted-foreground"
                >
                  No orders found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing {(pagination.currentPage - 1) * pagination.itemsPerPage + 1}{" "}
          to{" "}
          {Math.min(
            pagination.currentPage * pagination.itemsPerPage,
            pagination.totalItems
          )}{" "}
          of {pagination.totalItems} orders
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(pagination.currentPage - 1)}
            disabled={!pagination.hasPrevPage}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>

          <div className="flex items-center space-x-1">
            {/* Show page numbers */}
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
              .filter((page) => {
                const current = pagination.currentPage;
                return (
                  page === 1 ||
                  page === pagination.totalPages ||
                  (page >= current - 1 && page <= current + 1)
                );
              })
              .map((page) => (
                <Button
                  key={page}
                  variant={
                    page === pagination.currentPage ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() => onPageChange(page)}
                  className="w-8 h-8 p-0"
                >
                  {page}
                </Button>
              ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(pagination.currentPage + 1)}
            disabled={!pagination.hasNextPage}
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
