"use client";

import React, { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import { menuData } from "@/data/menuData";

import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { ColumnDef } from "@tanstack/react-table";
import {
  ArrowLeft,
  Copy,
  Check,
  Calendar as CalendarIcon,
  Package,
  Truck,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Clock,
  Users,
  CreditCard,
  AlertCircle,
  Filter,
  Download,
  ArrowUpDown,
  Eye,
  MoreHorizontal,
} from "lucide-react";
import {
  format,
  subDays,
  subWeeks,
  subMonths,
  isAfter,
  isBefore,
} from "date-fns";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { adminsData } from "../data/employeesData";
import {
  adminOrdersData,
  calculateAdminSummary,
} from "../data/employeesActivityData";
import { AdminOrder } from "../types/employeesActivity";

export default function EmployeesActivityPage({
  adminId,
}: {
  adminId: string;
}) {
  // Find admin data
  const admin = adminsData.find((a) => a.id === adminId);

  // State management
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({
    from: undefined,
    to: undefined,
  });
  const [quickFilter, setQuickFilter] = useState<string>("all");
  const [copiedField, setCopiedField] = useState<string>("");

  // Copy to clipboard function
  const copyToClipboard = async (text: string, fieldId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldId);
      setTimeout(() => setCopiedField(""), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  // Quick date filters
  const applyQuickFilter = (filter: string) => {
    const now = new Date();
    setQuickFilter(filter);

    switch (filter) {
      case "week":
        setDateRange({ from: subWeeks(now, 1), to: now });
        break;
      case "month":
        setDateRange({ from: subMonths(now, 1), to: now });
        break;
      case "all":
      default:
        setDateRange({ from: undefined, to: undefined });
        break;
    }
  };

  // Filter orders based on criteria
  const filteredOrders = useMemo(() => {
    let filtered = adminOrdersData.filter((order) => {
      // Status filter
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      // Payment filter
      const matchesPayment =
        paymentFilter === "all" || order.paymentStatus === paymentFilter;

      // Date range filter
      const orderDate = new Date(order.orderDate);
      const matchesDateRange =
        (!dateRange.from || isAfter(orderDate, dateRange.from)) &&
        (!dateRange.to || isBefore(orderDate, dateRange.to));

      return matchesStatus && matchesPayment && matchesDateRange;
    });

    return filtered;
  }, [statusFilter, paymentFilter, dateRange]);

  // Calculate summary for filtered data
  const summary = calculateAdminSummary(filteredOrders);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "MMM dd, yyyy HH:mm");
  };

  // Get status configuration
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

  // Get payment status configuration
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

  // Define columns for DataTable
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
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Status
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const order = row.original;
        const config = getStatusConfig(order.status);
        const IconComponent = config.icon;

        return (
          <div className="flex items-center gap-2">
            <IconComponent className="h-4 w-4" />
            <Badge variant={config.variant} className="text-xs">
              {config.label}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "orderId",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Order ID & Items
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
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
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Date
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const order = row.original;
        return <span className="text-sm">{formatDate(order.orderDate)}</span>;
      },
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
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Financial Details
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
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
      cell: ({ row }) => {
        const order = row.original;
        return (
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Eye className="h-4 w-4" />
          </Button>
        );
      },
    },
  ];

  if (!admin) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Admin not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link href="/admins">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={admin.avatar} alt={admin.name} />
            <AvatarFallback>
              {admin.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {admin.name} - Activity Log
            </h1>
            <p className="text-muted-foreground">
              Order management and performance overview
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalOrders}</div>
            <p className="text-xs text-muted-foreground">Orders managed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(summary.totalRevenue)}
            </div>
            <p className="text-xs text-muted-foreground">Revenue generated</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Order</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(summary.averageOrderValue)}
            </div>
            <p className="text-xs text-muted-foreground">Per order value</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Outstanding Due
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(summary.totalDue)}
            </div>
            <p className="text-xs text-muted-foreground">Pending payments</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters & Actions</CardTitle>
          <CardDescription>
            Filter orders and perform bulk actions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Quick Date Filters */}
            <div className="space-y-2">
              <Label>Quick Filters</Label>
              <div className="flex gap-2">
                <Button
                  variant={quickFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("all")}
                >
                  All Time
                </Button>
                <Button
                  variant={quickFilter === "week" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("week")}
                >
                  Last Week
                </Button>
                <Button
                  variant={quickFilter === "month" ? "default" : "outline"}
                  size="sm"
                  onClick={() => applyQuickFilter("month")}
                >
                  Last Month
                </Button>
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <Label>Order Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Payment Filter */}
            <div className="space-y-2">
              <Label>Payment Status</Label>
              <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by payment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Payments</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Export Button */}
            <div className="space-y-2">
              <Label>Actions</Label>
              <Button variant="outline" className="w-full">
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* DataTable */}
      <Card>
        <CardHeader>
          <CardTitle>Order Management Activity</CardTitle>
          <CardDescription>
            {filteredOrders.length} of {adminOrdersData.length} orders
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={filteredOrders}
            searchKey="orderId"
            searchPlaceholder="Search orders..."
          />
        </CardContent>
      </Card>

      {/* Summary Section */}
      <Card>
        <CardHeader>
          <CardTitle>Financial Summary</CardTitle>
          <CardDescription>Summary of all filtered orders</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Product Total</p>
              <p className="text-lg font-bold">
                {formatCurrency(summary.totalRevenue)}
              </p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Shipping Total</p>
              <p className="text-lg font-bold">
                {formatCurrency(summary.totalShipping)}
              </p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Discount</p>
              <p className="text-lg font-bold text-red-600">
                -{formatCurrency(summary.totalDiscount)}
              </p>
            </div>
            <div className="text-center p-4 rounded-lg bg-primary/10">
              <p className="text-sm text-muted-foreground">Grand Total</p>
              <p className="text-lg font-bold text-primary">
                {formatCurrency(summary.grandTotal)}
              </p>
            </div>
            <div className="text-center p-4 rounded-lg bg-green-50 dark:bg-green-950">
              <p className="text-sm text-muted-foreground">Paid</p>
              <p className="text-lg font-bold text-green-600">
                {formatCurrency(summary.totalPaid)}
              </p>
            </div>
            <div className="text-center p-4 rounded-lg bg-red-50 dark:bg-red-950">
              <p className="text-sm text-muted-foreground">Due</p>
              <p className="text-lg font-bold text-red-600">
                {formatCurrency(summary.totalDue)}
              </p>
            </div>
            <div className="text-center p-4 rounded-lg bg-blue-50 dark:bg-blue-950">
              <p className="text-sm text-muted-foreground">Avg Order</p>
              <p className="text-lg font-bold text-blue-600">
                {formatCurrency(summary.averageOrderValue)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
