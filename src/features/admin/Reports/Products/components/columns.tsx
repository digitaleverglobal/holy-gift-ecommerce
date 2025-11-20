"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Eye, Info, ArrowUpDown } from "lucide-react";
import { ProductReportItem } from "../types/products-report.types";

const formatCurrency = (amount: number) => {
  return `৳${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const getStockBadge = (stock: number) => {
  if (stock < 0) {
    return (
      <Badge variant="destructive" className="font-mono">
        {stock}
      </Badge>
    );
  } else if (stock === 0) {
    return (
      <Badge variant="secondary" className="font-mono">
        {stock}
      </Badge>
    );
  } else if (stock <= 10) {
    return (
      <Badge
        variant="default"
        className="bg-yellow-100 text-yellow-800 font-mono"
      >
        {stock}
      </Badge>
    );
  } else {
    return (
      <Badge
        variant="default"
        className="bg-green-100 text-green-800 font-mono"
      >
        {stock}
      </Badge>
    );
  }
};

export const createColumns = (
  onViewDetails: (variantId: string) => void
): ColumnDef<ProductReportItem>[] => [
  {
    id: "serial",
    header: "SL",
    cell: ({ row }) => <div className="font-medium">{row.index + 1}</div>,
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "product_title",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Product Name
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Product title and unit type</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.original.product_title}</div>
        <div className="text-xs text-gray-500">{row.original.product_unit}</div>
        <div className="text-xs text-gray-500">{row.original.SKU}</div>
      </div>
    ),
  },
  {
    accessorKey: "available_stock",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Available Stock
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Current stock quantity in warehouse</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div className="text-center">
        {getStockBadge(row.original.available_stock)}
      </div>
    ),
  },
  {
    accessorKey: "available_stock_value",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Stock Value (Purchase)
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Stock × Purchase Price (Unit Price)</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono">
        {formatCurrency(row.original.available_stock_value)}
      </div>
    ),
  },
  {
    accessorKey: "available_stock_sale_value",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Stock Value (Sale)
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Stock × Sale Price (Selling Price)</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono text-green-700">
        {formatCurrency(row.original.available_stock_sale_value)}
      </div>
    ),
  },
  {
    accessorKey: "total_purchased_quantity",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Purchased Qty
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Total quantity purchased from suppliers</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div className="text-center">
        <Badge variant="outline" className="font-mono">
          {row.original.total_purchased_quantity}
        </Badge>
      </div>
    ),
  },
  {
    accessorKey: "total_purchase_amount",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Purchase Amount
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Total amount spent on purchases</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono text-orange-700">
        {formatCurrency(row.original.total_purchase_amount)}
      </div>
    ),
  },
  {
    accessorKey: "adjustment_quantity",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Adjustment
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Net stock adjustments (increase - decrease)</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => {
      const adjustment = row.original.adjustment_quantity;
      return (
        <div className="text-center">
          <Badge
            variant={
              adjustment > 0
                ? "default"
                : adjustment < 0
                ? "destructive"
                : "secondary"
            }
            className="font-mono"
          >
            {adjustment > 0 && "+"}
            {adjustment}
          </Badge>
        </div>
      );
    },
  },
  {
    accessorKey: "pending_return_damage",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Pending Return/Damage
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Orders with pending return or damaged status</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => {
      const pendingReturnDamage = row.original.pending_return_damage;
      return (
        <div className="text-center">
          <Badge
            variant={pendingReturnDamage > 0 ? "destructive" : "secondary"}
            className="font-mono"
          >
            {pendingReturnDamage}
          </Badge>
        </div>
      );
    },
  },
  {
    accessorKey: "total_sold_quantity",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Total Sold Qty
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Total quantity sold (excluding cancelled/returned)</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div className="text-center">
        <Badge variant="outline" className="font-mono">
          {row.original.total_sold_quantity}
        </Badge>
      </div>
    ),
  },
  {
    accessorKey: "total_sold_amount",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent"
          >
            Total Sold Amount
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Total revenue from sales</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => (
      <div className="text-right font-mono text-purple-700">
        {formatCurrency(row.original.total_sold_amount)}
      </div>
    ),
  },
  {
    id: "actions",
    header: () => <div className="text-center">Actions</div>,
    cell: ({ row }) => (
      <div className="text-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onViewDetails(row.original._id)}
        >
          <Eye className="h-4 w-4" />
        </Button>
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
];
