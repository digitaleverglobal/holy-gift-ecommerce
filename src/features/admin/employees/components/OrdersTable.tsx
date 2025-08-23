"use client";

import React, { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft,
  Copy,
  Check,
  Package,
  Truck,
  Clock,
  AlertCircle,
  ArrowUpDown,
  Eye,
} from "lucide-react";
import { AdminOrder } from "../types/employeesActivity";

type OrdersTableProps = {
  orders: AdminOrder[];
  totalOrders: number;
};

export default function OrdersTable({ orders, totalOrders }: OrdersTableProps) {
  const [copiedField, setCopiedField] = useState<string>("");

  // helpers
  const copyToClipboard = async (text: string, fieldId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldId);
      setTimeout(() => setCopiedField(""), 1500);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(amount);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const getStatusConfig = (status: string) => {
    const configs = {
      pending: { label: "Pending", variant: "secondary" as const, icon: Clock },
      processing: {
        label: "Processing",
        variant: "default" as const,
        icon: Package,
      },
      shipped: { label: "Shipped", variant: "default" as const, icon: Truck },
      delivered: {
        label: "Delivered",
        variant: "default" as const,
        icon: Check,
      },
      cancelled: {
        label: "Cancelled",
        variant: "destructive" as const,
        icon: AlertCircle,
      },
      refunded: {
        label: "Refunded",
        variant: "secondary" as const,
        icon: ArrowLeft,
      },
    };
    return configs[status as keyof typeof configs] || configs.pending;
  };

  const getPaymentConfig = (status: string) => {
    const configs = {
      paid: {
        label: "Paid",
        variant: "default" as const,
        color: "text-green-600",
      },
      partial: {
        label: "Partial",
        variant: "secondary" as const,
        color: "text-yellow-600",
      },
      unpaid: {
        label: "Unpaid",
        variant: "destructive" as const,
        color: "text-red-600",
      },
    };
    return configs[status as keyof typeof configs] || configs.unpaid;
  };

  // columns moved here
  const columns: ColumnDef<AdminOrder>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Status
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const order = row.original;
        const config = getStatusConfig(order.status);
        const Icon = config.icon;
        return (
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4" />
            <Badge variant={config.variant} className="text-xs">
              {config.label}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "orderId",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Order ID & Items
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const order = row.original;
        return (
          <div className="min-w-0">
            <p className="font-medium text-sm">{order.orderId}</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex -space-x-1">
                {order.items.slice(0, 3).map((item, index) => (
                  <img
                    key={item.id}
                    src={item.image}
                    alt={item.name}
                    className="h-6 w-6 rounded-full border-2 border-background object-cover"
                    style={{ zIndex: 3 - index }}
                  />
                ))}
                {order.items.length > 3 && (
                  <div className="h-6 w-6 rounded-full bg-muted border-2 border-background flex items-center justify-center">
                    <span className="text-xs font-medium">
                      +{order.items.length - 3}
                    </span>
                  </div>
                )}
              </div>
              <span className="text-xs text-muted-foreground">
                {order.items.length} item{order.items.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "orderDate",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Date
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-sm">{formatDate(row.original.orderDate)}</span>
      ),
    },
    {
      accessorKey: "shippingName",
      header: "Shipping Info",
      cell: ({ row }) => {
        const order = row.original;
        const nameId = `name-${order.id}`;
        const addressId = `address-${order.id}`;
        const mobileId = `mobile-${order.id}`;
        return (
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium truncate">
                {order.shippingName}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 hover:bg-accent"
                onClick={() => copyToClipboard(order.shippingName, nameId)}
              >
                {copiedField === nameId ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground truncate max-w-[150px]">
                {order.shippingAddress}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 hover:bg-accent"
                onClick={() =>
                  copyToClipboard(order.shippingAddress, addressId)
                }
              >
                {copiedField === addressId ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {order.shippingMobile}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 hover:bg-accent"
                onClick={() => copyToClipboard(order.shippingMobile, mobileId)}
              >
                {copiedField === mobileId ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "orderTotal",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Financial Details
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const order = row.original;
        const paymentConfig = getPaymentConfig(order.paymentStatus);
        return (
          <div className="text-right space-y-1">
            <div className="text-sm font-medium">
              Total: {formatCurrency(order.orderTotal)}
            </div>
            <div className="text-xs text-muted-foreground">
              Less: {formatCurrency(order.discount)}
            </div>
            <div className="text-xs">
              <span className="text-green-600">
                Paid: {formatCurrency(order.paid)}
              </span>
            </div>
            {order.due > 0 && (
              <div className="text-xs">
                <span className={paymentConfig.color}>
                  Due: {formatCurrency(order.due)}
                </span>
              </div>
            )}
            <Badge variant={paymentConfig.variant} className="text-xs">
              {paymentConfig.label}
            </Badge>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: () => (
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Order Management Activity</CardTitle>
        <CardDescription>
          {orders.length} of {totalOrders} orders
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          columns={columns}
          data={orders}
          searchKey="orderId"
          searchPlaceholder="Search orders..."
        />
      </CardContent>
    </Card>
  );
}
