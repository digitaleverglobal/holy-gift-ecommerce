"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductDetailReport } from "../types/products-report.types";
import {
  Package,
  TrendingUp,
  DollarSign,
  BarChart3,
  ShoppingCart,
  Settings,
} from "lucide-react";

interface ProductDetailReportPageProps {
  reportData: ProductDetailReport;
}

export function ProductDetailReportPage({
  reportData,
}: ProductDetailReportPageProps) {
  const { product, sales_report, summary, purchase_report, adjustment_report } =
    reportData;

  const formatCurrency = (amount: number) => {
    return `৳${amount.toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const getStockBadge = (stock: number) => {
    if (stock < 0) {
      return (
        <Badge variant="destructive" className="text-lg px-4 py-1">
          {stock} {product.product_unit}
        </Badge>
      );
    } else if (stock === 0) {
      return (
        <Badge variant="secondary" className="text-lg px-4 py-1">
          {stock} {product.product_unit}
        </Badge>
      );
    } else if (stock <= 10) {
      return (
        <Badge
          variant="default"
          className="bg-yellow-100 text-yellow-800 text-lg px-4 py-1"
        >
          {stock} {product.product_unit}
        </Badge>
      );
    } else {
      return (
        <Badge
          variant="default"
          className="bg-green-100 text-green-800 text-lg px-4 py-1"
        >
          {stock} {product.product_unit}
        </Badge>
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Product Header */}
      <Card className="bg-gradient-to-br from-blue-50 to-white">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">{product.title}</h1>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>SKU: {product.SKU}</span>
                <span>•</span>
                <span>Unit: {product.product_unit}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600 mb-1">Available Stock</div>
              {getStockBadge(product.available_stock)}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Purchase Price
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(product.unit_price)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sale Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(product.sale_price)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Value</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-blue-600">
              {formatCurrency(product.available_stock_value)}
            </div>
            <p className="text-xs text-gray-500">Purchase Price</p>
            <div className="text-xl font-bold text-green-600 mt-1">
              {formatCurrency(product.available_stock_sale_value)}
            </div>
            <p className="text-xs text-gray-500">Sale Price</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Return/Damage
            </CardTitle>
            <Package className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {summary.pending_return_damage}
            </div>
            <p className="text-xs text-gray-500">{product.product_unit}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profit/Loss</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                summary.profit_loss >= 0 ? "text-green-600" : "text-red-600"
              }`}
            >
              {formatCurrency(summary.profit_loss)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Purchase Report */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Purchase Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-orange-50 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">
                Total Purchased Quantity
              </div>
              <div className="text-3xl font-bold text-orange-700">
                {purchase_report.total_purchased_quantity}{" "}
                {product.product_unit}
              </div>
            </div>
            <div className="p-4 bg-orange-50 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">
                Total Purchase Amount
              </div>
              <div className="text-3xl font-bold text-orange-700">
                {formatCurrency(purchase_report.total_purchase_amount)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stock Adjustment Report */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Stock Adjustment Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 bg-green-50 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Stock Added</div>
              <div className="text-3xl font-bold text-green-700">
                +{adjustment_report.stock_added} {product.product_unit}
              </div>
            </div>
            <div className="p-4 bg-red-50 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Stock Subtracted</div>
              <div className="text-3xl font-bold text-red-700">
                -{adjustment_report.stock_subtracted} {product.product_unit}
              </div>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Net Adjustment</div>
              <div
                className={`text-3xl font-bold ${
                  adjustment_report.net_adjustment >= 0
                    ? "text-green-700"
                    : "text-red-700"
                }`}
              >
                {adjustment_report.net_adjustment > 0 && "+"}
                {adjustment_report.net_adjustment} {product.product_unit}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sales Report */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Report</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Pending</TableCell>
                <TableCell className="text-right">
                  {sales_report.pending.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.pending.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Confirmed</TableCell>
                <TableCell className="text-right">
                  {sales_report.confirmed.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.confirmed.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Processing</TableCell>
                <TableCell className="text-right">
                  {sales_report.processing.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.processing.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Hold</TableCell>
                <TableCell className="text-right">
                  {sales_report.hold.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.hold.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>In Courier</TableCell>
                <TableCell className="text-right">
                  {sales_report.in_courier.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.in_courier.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Pending Return</TableCell>
                <TableCell className="text-right">
                  {sales_report.pending_return.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.pending_return.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Delivered</TableCell>
                <TableCell className="text-right">
                  {sales_report.delivered.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.delivered.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Completed</TableCell>
                <TableCell className="text-right">
                  {sales_report.completed.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.completed.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Returned</TableCell>
                <TableCell className="text-right">
                  {sales_report.returned.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.returned.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Canceled</TableCell>
                <TableCell className="text-right">
                  {sales_report.cancelled.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.cancelled.amount)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Damage</TableCell>
                <TableCell className="text-right">
                  {sales_report.damaged.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.damaged.amount)}
                </TableCell>
              </TableRow>
              <TableRow className="font-bold bg-gray-50">
                <TableCell>Total</TableCell>
                <TableCell className="text-right">
                  {sales_report.total.quantity} {product.product_unit}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(sales_report.total.amount)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Summary */}
      <Card className="bg-gradient-to-br from-green-50 to-white">
        <CardHeader>
          <CardTitle>Summary</CardTitle>
          <p className="text-sm text-gray-600">
            NB: Date filter will not apply to this section!
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-sm text-gray-600">Available Stock</div>
              <div className="text-2xl font-bold">
                {product.available_stock} {product.product_unit}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">
                Average Purchase Price
              </div>
              <div className="text-2xl font-bold">
                {formatCurrency(product.unit_price)}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Available Stock Value</div>
              <div className="text-2xl font-bold text-blue-600">
                {formatCurrency(product.available_stock_value)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
