"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2 } from "lucide-react";
import { SelectedProduct } from "../types/profitLoss";

interface ProductTableProps {
  selectedProducts: SelectedProduct[];
  onUpdateProduct: (
    productId: string,
    updates: Partial<SelectedProduct>
  ) => void;
  onRemoveProduct: (productId: string) => void;
}

export function ProductTable({
  selectedProducts,
  onUpdateProduct,
  onRemoveProduct,
}: ProductTableProps) {
  const handleInputChange = (
    productId: string,
    field: keyof SelectedProduct,
    value: string
  ) => {
    const numericValue = parseFloat(value) || 0;

    let updates: Partial<SelectedProduct> = {};

    if (field === "costPrice") {
      updates.costPrice = numericValue;
      const product = selectedProducts.find((p) => p._id === productId);
      console.log("Updating product:", product);
      if (product) {
        updates.totalRevenue = product.special_price * product.unitsSold;
        updates.totalCost = numericValue * product.unitsSold;
        updates.profit = updates.totalRevenue - updates.totalCost;
      }
    } else if (field === "unitsSold") {
      updates.unitsSold = numericValue;
      const product = selectedProducts.find((p) => p._id === productId);
      if (product) {
        updates.totalRevenue = product.special_price * numericValue;
        updates.totalCost = product.costPrice * numericValue;
        updates.profit = updates.totalRevenue - updates.totalCost;
      }
    }

    onUpdateProduct(productId, updates);
  };

  if (selectedProducts.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            No product variants selected yet. Add variants to start calculating.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Selected Product Variants</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Cost Price</TableHead>
                <TableHead>Selling Price</TableHead>
                <TableHead>Units Sold</TableHead>
                <TableHead>Total Revenue</TableHead>
                <TableHead>Total Cost</TableHead>
                <TableHead>Profit/Loss</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {selectedProducts.map((product) => (
                <TableRow key={product._id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span className="max-w-48 truncate">
                        {product.title || product.product_id?.title}
                      </span>
                      {/* {product.variant_type === "variant" && (
                        <span className="text-xs text-muted-foreground">
                          (Variant)
                        </span>
                      )} */}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {product.SKU}
                  </TableCell>
                  {/* <TableCell>${product.costPrice.toFixed(2)}</TableCell> */}
                  <TableCell>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={product?.costPrice || ""}
                      onChange={(e) =>
                        handleInputChange(
                          product._id,
                          "costPrice",
                          e.target.value
                        )
                      }
                      placeholder="0.00"
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>{product.special_price.toFixed(2)}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      value={product?.unitsSold || ""}
                      onChange={(e) =>
                        handleInputChange(
                          product._id,
                          "unitsSold",
                          e.target.value
                        )
                      }
                      placeholder="0"
                      className="w-20"
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    ৳{product.totalRevenue.toFixed(2)}
                  </TableCell>
                  <TableCell>৳{product.totalCost.toFixed(2)}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "font-medium",
                        product.profit >= 0 ? "text-green-600" : "text-red-600"
                      )}
                    >
                      ৳{product.profit.toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveProduct(product._id)}
                      className="text-red-600 hover:text-red-800 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}
