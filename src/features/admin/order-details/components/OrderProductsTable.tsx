"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Minus, Plus, Edit, Trash2, Package } from "lucide-react";
import Image from "next/image";
import type { IOrderProduct } from "../types/order-details";

interface OrderProductsTableProps {
  products: IOrderProduct[];
  onProductUpdate: (productId: string, updates: Partial<IOrderProduct>) => void;
}

export function OrderProductsTable({
  products,
  onProductUpdate,
}: OrderProductsTableProps) {
  const [editingProduct, setEditingProduct] = useState<string | null>(null);

  const handleQuantityChange = (productId: string, newQuantity: number) => {
    if (newQuantity < 1) return;

    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const totalBeforeDiscount = product.unitPrice * newQuantity;
    const newSubtotal = totalBeforeDiscount - product.discount;

    onProductUpdate(productId, {
      quantity: newQuantity,
      subtotal: newSubtotal,
    });
  };

  const handlePriceChange = (productId: string, newPrice: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const totalBeforeDiscount = newPrice * product.quantity;
    const newSubtotal = totalBeforeDiscount - product.discount;

    onProductUpdate(productId, {
      unitPrice: newPrice,
      subtotal: newSubtotal,
    });
  };

  const handleDiscountChange = (productId: string, newDiscount: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const subtotal = product.unitPrice * product.quantity;
    const discountPercentage =
      subtotal > 0 ? (newDiscount / subtotal) * 100 : 0;
    const newSubtotal = subtotal - newDiscount;

    onProductUpdate(productId, {
      discount: newDiscount,
      discountPercentage: discountPercentage,
      subtotal: newSubtotal,
    });
  };

  const formatCurrency = (amount: number) => {
    return `৳${amount.toFixed(2)}`;
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Package className="h-5 w-5" />
          Order Products
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Image</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Variant</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-center">Quantity</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id} className="hover:bg-gray-50">
                  <TableCell>
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-gray-200">
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                  </TableCell>

                  <TableCell className="font-medium">
                    <div className="max-w-xs">
                      <p className="font-medium text-gray-900 truncate">
                        {product.name}
                      </p>
                      <p className="text-sm text-gray-600">ID: {product.id}</p>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant="secondary" className="text-xs">
                      {product.variant}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right">
                    {editingProduct === product.id ? (
                      <Input
                        type="number"
                        value={product.unitPrice}
                        onChange={(e) =>
                          handlePriceChange(
                            product.id,
                            parseFloat(e.target.value) || 0
                          )
                        }
                        className="w-20 text-right"
                        step="0.01"
                      />
                    ) : (
                      <span className="font-medium">
                        {formatCurrency(product.unitPrice)}
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() =>
                          handleQuantityChange(product.id, product.quantity - 1)
                        }
                        disabled={product.quantity <= 1}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>

                      {editingProduct === product.id ? (
                        <Input
                          type="number"
                          value={product.quantity}
                          onChange={(e) =>
                            handleQuantityChange(
                              product.id,
                              parseInt(e.target.value) || 1
                            )
                          }
                          className="w-16 text-center"
                          min="1"
                        />
                      ) : (
                        <span className="w-12 text-center font-medium">
                          {product.quantity}
                        </span>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() =>
                          handleQuantityChange(product.id, product.quantity + 1)
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>

                  <TableCell className="text-right">
                    {editingProduct === product.id ? (
                      <div className="space-y-1">
                        <Input
                          type="number"
                          value={product.discount}
                          onChange={(e) =>
                            handleDiscountChange(
                              product.id,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-20 text-right"
                          step="0.01"
                        />
                        <p className="text-xs text-gray-500">
                          {(product.discountPercentage || 0).toFixed(1)}%
                        </p>
                      </div>
                    ) : (
                      <div>
                        <span className="font-medium text-red-600">
                          -{formatCurrency(product.discount)}
                        </span>
                        {(product.discountPercentage || 0) > 0 && (
                          <p className="text-xs text-gray-500">
                            {(product.discountPercentage || 0).toFixed(1)}%
                          </p>
                        )}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(product.subtotal)}
                    </span>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                          setEditingProduct(
                            editingProduct === product.id ? null : product.id
                          );
                        }}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => {
                          // Handle product removal
                          console.log("Remove product:", product.id);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Add Product Button */}
        {/* <div className="mt-4 flex justify-end">
          <Button variant="outline" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div> */}
      </CardContent>
    </Card>
  );
}
