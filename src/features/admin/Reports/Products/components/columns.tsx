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
    header: () => <div className="text-left w-8">SL</div>,
    cell: ({ row }) => <div className="font-medium w-8">{row.index + 1}</div>,
    enableSorting: false,
    enableHiding: false,
    size: 50,
  },
  {
    accessorKey: "product_title",
    accessorFn: (row) => {
      let variantInfo = "";
      if (row.variant_type !== "base") {
        if (row.variant_name) {
          variantInfo = ` - ${row.variant_name}`;
        } else if (
          row.variant_attributes &&
          row.variant_attributes.length > 0
        ) {
          variantInfo = ` - ${row.variant_attributes.join(", ")}`;
        }
      }
      return `${row.product_title}${variantInfo} ${row.SKU} ${row.product_unit}`;
    },
    id: "product_info",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Product Name
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-gray-400" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Product title, variant (if applicable), SKU and unit type</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    ),
    cell: ({ row }) => {
      // Priority: variant_name > variant_attributes joined
      let variantText = "";

      if (row.original.variant_type !== "base") {
        if (row.original.variant_name) {
          variantText = row.original.variant_name;
        } else if (
          row.original.variant_attributes &&
          row.original.variant_attributes.length > 0
        ) {
          variantText = row.original.variant_attributes.join(", ");
        }
      }

      const displayTitle = variantText
        ? `${row.original.product_title} - ${variantText}`
        : row.original.product_title;

      return (
        <div className="min-w-[180px] max-w-[250px]">
          <div
            className="font-medium line-clamp-2 text-wrap truncate"
            title={displayTitle}
          >
            {displayTitle}
          </div>
          <div className="text-xs text-gray-500">{row.original.SKU}</div>
          <div className="text-xs text-gray-500">
            {row.original.product_unit}
          </div>
        </div>
      );
    },
    filterFn: (row, id, value) => {
      const searchValue = value.toLowerCase();
      const productTitle = row.original.product_title?.toLowerCase() || "";
      const sku = row.original.SKU?.toLowerCase() || "";
      const unit = row.original.product_unit?.toLowerCase() || "";
      const variantName = row.original.variant_name?.toLowerCase() || "";
      const variantAttrs =
        row.original.variant_attributes?.join(", ").toLowerCase() || "";
      return (
        productTitle.includes(searchValue) ||
        sku.includes(searchValue) ||
        unit.includes(searchValue) ||
        variantName.includes(searchValue) ||
        variantAttrs.includes(searchValue)
      );
    },
    size: 200,
  },
  {
    accessorKey: "available_stock",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Stock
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
    cell: ({ row }) => <div>{getStockBadge(row.original.available_stock)}</div>,
    size: 80,
  },
  {
    accessorKey: "available_stock_value",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Stock Val (Pur)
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
      <div className="font-mono text-sm">
        {formatCurrency(row.original.available_stock_value)}
      </div>
    ),
    size: 130,
  },
  {
    accessorKey: "available_stock_sale_value",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Stock Val (Sale)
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
      <div className="font-mono text-green-700 text-sm">
        {formatCurrency(row.original.available_stock_sale_value)}
      </div>
    ),
    size: 130,
  },
  {
    accessorKey: "total_purchased_quantity",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Pur Qty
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
      <div>
        <Badge variant="outline" className="font-mono text-xs">
          {row.original.total_purchased_quantity}
        </Badge>
      </div>
    ),
    size: 80,
  },
  {
    accessorKey: "total_purchase_amount",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Pur Amt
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
      <div className="font-mono text-orange-700 text-sm">
        {formatCurrency(row.original.total_purchase_amount)}
      </div>
    ),
    size: 110,
  },
  {
    accessorKey: "adjustment_quantity",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Adjust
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
        <div>
          <Badge
            variant={
              adjustment > 0
                ? "default"
                : adjustment < 0
                ? "destructive"
                : "secondary"
            }
            className="font-mono text-xs"
          >
            {adjustment > 0 && "+"}
            {adjustment}
          </Badge>
        </div>
      );
    },
    size: 80,
  },
  {
    accessorKey: "pending_return_damage",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Pending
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
        <div>
          <Badge
            variant={pendingReturnDamage > 0 ? "destructive" : "secondary"}
            className="font-mono text-xs"
          >
            {pendingReturnDamage}
          </Badge>
        </div>
      );
    },
    size: 80,
  },
  {
    accessorKey: "total_sold_quantity",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Sold Qty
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
      <div>
        <Badge variant="outline" className="font-mono text-xs">
          {row.original.total_sold_quantity}
        </Badge>
      </div>
    ),
    size: 80,
  },
  {
    accessorKey: "total_sold_amount",
    header: ({ column }) => (
      <TooltipProvider>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium hover:bg-transparent -ml-4"
          >
            Sold Amt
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
      <div className="font-mono text-purple-700 text-sm">
        {formatCurrency(row.original.total_sold_amount)}
      </div>
    ),
    size: 110,
  },
  {
    id: "actions",
    header: () => <div className="w-16">Actions</div>,
    cell: ({ row }) => (
      <div className="w-16">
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
    size: 70,
  },
];
