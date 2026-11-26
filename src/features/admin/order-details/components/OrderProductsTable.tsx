"use client";

import React, { useState } from "react";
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
import {
  Minus,
  Plus,
  Edit,
  Trash2,
  Package,
  RotateCcw,
  CalendarClock,
} from "lucide-react";
import Image from "next/image";
import type { IOrderProduct } from "../types/order-details";
import { formatCurrency } from "../utils/orderDetailsUtil";
import { AddProductModal } from "./AddProductModal";
import { ReturnQuantityModal } from "./ReturnQuantityModal";
import { FollowUpModal } from "./FollowUpModal";
import { returnOrderItem } from "../server/returnOrderItem";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { IProductVariantForModal } from "../types/product-variant";
import { addFollowups } from "../server/addFollowups";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

interface OrderProductsTableProps {
  products: IOrderProduct[];
  orderId: string;
  onProductUpdate: (productId: string, updates: Partial<IOrderProduct>) => void;
  onProductAdd?: (variant: IProductVariantForModal, quantity: number) => void;
  onProductRemove?: (productId: string) => void;
}

export function OrderProductsTable({
  products,
  orderId,
  onProductUpdate,
  onProductAdd,
  onProductRemove,
}: OrderProductsTableProps) {
  const router = useRouter();
  const can = useCan();
  const canAdd = can(PERMISSIONS.ORDER.PRODUCT_ADD);
  const canEdit = can(PERMISSIONS.ORDER.PRODUCT_EDIT);
  const canRemove = can(PERMISSIONS.ORDER.DELETE_PRODUCT);
  const canReturn = can(PERMISSIONS.ORDER.PRODUCT_RETURN);
  const canFollowUp = can(PERMISSIONS.ORDER.PRODUCT_FOLLOWUP);
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [selectedProductForReturn, setSelectedProductForReturn] =
    useState<IOrderProduct | null>(null);
  const [selectedProductForFollowUp, setSelectedProductForFollowUp] =
    useState<IOrderProduct | null>(null);
  const [isProcessingReturn, setIsProcessingReturn] = useState(false);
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

  // Handle adding a new product
  const handleAddProduct = (
    variant: IProductVariantForModal,
    quantity: number
  ) => {
    if (onProductAdd) {
      onProductAdd(variant, quantity);
    }
    setShowAddModal(false);
  };

  // Handle product removal
  const handleRemoveProduct = (productId: string) => {
    if (onProductRemove) {
      onProductRemove(productId);
    }
  };

  // Handle return modal open
  const handleReturnProduct = (product: IOrderProduct) => {
    setSelectedProductForReturn(product);
    setShowReturnModal(true);
  };

  // Handle return confirmation
  const handleConfirmReturn = async (quantity: number, reason: string) => {
    if (!selectedProductForReturn) return;

    setIsProcessingReturn(true);
    try {
      const result = await returnOrderItem({
        orderId,
        orderItemId: selectedProductForReturn.id,
        returnQuantity: quantity,
        returnReason: reason,
      });

      if (result.success) {
        toast.success(result.message || "Product returned successfully");
        setShowReturnModal(false);
        setSelectedProductForReturn(null);
        router.refresh(); // Refresh to show updated data
      } else {
        toast.error(result.error || "Failed to process return");
      }
    } catch (error) {
      console.error("Return processing error:", error);
      toast.error("Failed to process return");
    } finally {
      setIsProcessingReturn(false);
    }
  };

  // Calculate effective quantities for display
  const getEffectiveQuantity = (product: IOrderProduct) => {
    return product.quantity - (product.returnQuantity || 0);
  };

  // Check if product has returns
  const hasReturns = (product: IOrderProduct) => {
    return (product.returnQuantity || 0) > 0;
  };

  // Handle follow-up modal open
  const handleFollowUpProduct = (product: IOrderProduct) => {
    setSelectedProductForFollowUp(product);
    setShowFollowUpModal(true);
  };

  // Handle follow-up submission
  const handleFollowUpSubmit = async (data: {
    orderId: string;
    productId: string;
    productName: string;
    scheduleDate: string;
    note: string;
    addToStaffNote: boolean;
  }) => {
    try {
      const result = await addFollowups(data);

      if (result.success) {
        toast.success(result.message || "Follow-up scheduled successfully");
        setShowFollowUpModal(false);
        setSelectedProductForFollowUp(null);
        router.refresh(); // Refresh to show updated data
      } else {
        toast.error(result.error || "Failed to schedule follow-up");
      }
    } catch (error) {
      console.error("Follow-up scheduling error:", error);
      toast.error("Failed to schedule follow-up");
    }
  };
  console.log("Products in table:", products);
  console.log("Sample product attributes:", products[0]?.attributes);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Products
          </div>
          {/* Add Product Button */}
          {canAdd && (
            <div className="mt-4 flex justify-end">
              <Button
                variant="default"
                className="flex items-center gap-2"
                onClick={() => setShowAddModal(true)}
              >
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </div>
          )}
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
                <TableHead>Attributes</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-center">Quantity</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <React.Fragment key={product.id}>
                  {/* Main Product Row */}
                  <TableRow
                    className={`hover:bg-gray-50 ${
                      product.returnStatus === "completed" ? "opacity-60" : ""
                    }`}
                  >
                    <TableCell>
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-gray-200">
                        <Image
                          src={getFullUrl(product.image)}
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
                        {hasReturns(product) && (
                          <div className="flex items-center gap-1 mt-1">
                            <Badge
                              variant="outline"
                              className="text-xs text-orange-600 border-orange-300"
                            >
                              {product.returnStatus === "completed"
                                ? "Fully Returned"
                                : product.returnStatus === "requested"
                                ? "Return Requested"
                                : "Partially Returned"}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {product.variant}
                      </Badge>
                    </TableCell>

                    <TableCell className="max-w-[150px] break-words whitespace-normal">
                      {product.attributes && product.attributes.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {product.attributes.map((attr, index) => (
                            <div
                              key={index}
                              className="text-xs text-gray-600 break-words"
                            >
                              {/* <span className="font-medium">
                                {attr.attribute_name}:
                              </span>{" "} */}
                              <span>{attr.item_name}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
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
                      <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center justify-center gap-1">
                          {canEdit && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() =>
                                handleQuantityChange(
                                  product.id,
                                  getEffectiveQuantity(product) - 1
                                )
                              }
                              disabled={getEffectiveQuantity(product) <= 1}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                          )}

                          {editingProduct === product.id ? (
                            <Input
                              type="number"
                              value={getEffectiveQuantity(product)}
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
                              {getEffectiveQuantity(product)}
                            </span>
                          )}

                          {canEdit && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() =>
                                handleQuantityChange(
                                  product.id,
                                  getEffectiveQuantity(product) + 1
                                )
                              }
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                        {hasReturns(product) && (
                          <span className="text-xs text-gray-500">
                            (Original: {product.quantity})
                          </span>
                        )}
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
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              setEditingProduct(
                                editingProduct === product.id ? null : product.id
                              );
                            }}
                            title="Edit Product"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                        )}

                        {canFollowUp && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-teal-600 hover:text-teal-700 hover:bg-teal-50"
                            onClick={() => handleFollowUpProduct(product)}
                            title="Schedule Follow-Up"
                          >
                            <CalendarClock className="h-3 w-3" />
                          </Button>
                        )}

                        {canReturn && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                            onClick={() => handleReturnProduct(product)}
                            disabled={getEffectiveQuantity(product) <= 0}
                            title="Return Product"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </Button>
                        )}

                        {canRemove && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleRemoveProduct(product.id)}
                            title="Remove Product"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>

                  {/* Returned Items Row - Show if there are returns */}
                  {hasReturns(product) && (
                    <TableRow className="bg-gradient-to-r from-orange-50 to-orange-100 border-l-4 border-orange-500 shadow-sm">
                      <TableCell>
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden border-2 border-orange-300 opacity-70">
                          <Image
                            src={getFullUrl(product.image)}
                            alt={product.name}
                            fill
                            className="object-cover grayscale"
                            sizes="48px"
                          />
                          <div className="absolute inset-0 bg-orange-200/30" />
                        </div>
                      </TableCell>

                      <TableCell className="font-medium">
                        <div className="max-w-xs">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="flex items-center gap-1 px-2 py-1 bg-orange-200 rounded-full">
                              <RotateCcw className="h-3 w-3 text-orange-700" />
                              <span className="text-xs font-semibold text-orange-700">
                                RETURNED
                              </span>
                            </div>
                          </div>
                          <p className="font-medium text-orange-800 truncate">
                            {product.name}
                          </p>
                          {product.returnReason && (
                            <p className="text-xs text-orange-600 mt-1 bg-orange-100 px-2 py-1 rounded">
                              <strong>Reason:</strong> {product.returnReason}
                            </p>
                          )}
                          {product.returnDate && (
                            <p className="text-xs text-gray-600 mt-1">
                              <strong>Returned on:</strong>{" "}
                              {new Date(
                                product.returnDate
                              ).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className="text-xs text-orange-600 border-orange-300"
                        >
                          Returned
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <span className="font-medium text-orange-600">
                          {formatCurrency(product.unitPrice)}
                        </span>
                      </TableCell>

                      <TableCell className="text-center">
                        <span className="font-medium text-orange-600">
                          -{product.returnQuantity || 0}
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <span className="font-medium text-orange-600">
                          -
                          {formatCurrency(
                            (product.discount || 0) *
                              ((product.returnQuantity || 0) / product.quantity)
                          )}
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <span className="font-semibold text-orange-600">
                          -
                          {formatCurrency(
                            (product.returnQuantity || 0) * product.unitPrice
                          )}
                        </span>
                      </TableCell>

                      <TableCell className="text-center">
                        <span className="text-xs text-orange-600">
                          Returned Item
                        </span>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {/* Add Product Modal */}
      <AddProductModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddProduct={handleAddProduct}
      />

      {/* Return Quantity Modal */}
      <ReturnQuantityModal
        key={selectedProductForReturn?.id || "no-product"}
        isOpen={showReturnModal}
        onClose={() => {
          setShowReturnModal(false);
          setSelectedProductForReturn(null);
        }}
        product={selectedProductForReturn}
        onConfirmReturn={handleConfirmReturn}
        isLoading={isProcessingReturn}
      />

      {/* Follow-Up Modal */}
      <FollowUpModal
        isOpen={showFollowUpModal}
        onClose={() => {
          setShowFollowUpModal(false);
          setSelectedProductForFollowUp(null);
        }}
        productName={selectedProductForFollowUp?.name || ""}
        productId={selectedProductForFollowUp?.id || ""}
        orderId={orderId}
        onSubmit={handleFollowUpSubmit}
      />
    </Card>
  );
}
