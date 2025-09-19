"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, Search, Loader2, Package, Plus, Minus } from "lucide-react";
import { toast } from "sonner";
import {
  getOrderById,
  processReturn,
  ReturnOrderData,
} from "../lib/api/orderService";

interface ReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReturnModal({ isOpen, onClose }: ReturnModalProps) {
  const [orderId, setOrderId] = useState("");
  const [order, setOrder] = useState<any>(null);
  const [returnItems, setReturnItems] = useState<{
    [itemId: string]: {
      return_quantity: number;
      return_reason: string;
    };
  }>({});
  const [note, setNote] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(price / 100);
  };

  // Search order by ID
  const handleOrderSearch = async () => {
    if (!orderId.trim()) {
      toast.error("Please enter an order ID");
      return;
    }

    setIsSearching(true);
    try {
      const response = await getOrderById(orderId.trim());
      if (response.success && response.data.order) {
        setOrder(response.data.order);
        // Initialize return items state
        const initialReturnItems: any = {};
        response.data.order.items.forEach((item: any) => {
          const itemId = item._id?.toString() || item._id;
          initialReturnItems[itemId] = {
            return_quantity: 0,
            return_reason: "",
          };
        });
        setReturnItems(initialReturnItems);
        toast.success("Order found!");
      }
    } catch (error: any) {
      console.error("Error searching order:", error);
      toast.error(error.message || "Failed to find order");
      setOrder(null);
      setReturnItems({});
    } finally {
      setIsSearching(false);
    }
  };

  // Update return quantity for an item
  const updateReturnQuantity = (itemId: string, quantity: number) => {
    const id = itemId.toString();
    setReturnItems((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        return_quantity: Math.max(0, quantity),
      },
    }));
  };

  // Update return reason for an item
  const updateReturnReason = (itemId: string, reason: string) => {
    const id = itemId.toString();
    setReturnItems((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        return_reason: reason,
      },
    }));
  };

  // Calculate totals
  const getReturnedItems = () => {
    if (!order) return [];

    return order.items.filter((item: any) => {
      const itemId = item._id?.toString() || item._id;
      const returnData = returnItems[itemId];
      return returnData && returnData.return_quantity > 0;
    });
  };

  const calculateTotals = () => {
    const returnedItems = getReturnedItems();

    const returnedTotal = returnedItems.reduce((total: number, item: any) => {
      const itemId = item._id?.toString() || item._id;
      const returnQuantity = returnItems[itemId]?.return_quantity || 0;
      return total + item.unit_price * returnQuantity;
    }, 0);

    return {
      productTotal: order?.grand_total || 0,
      returnedTotal,
      payableReceivable: returnedTotal,
    };
  };

  const totals = calculateTotals();

  // Handle return submission
  const handleReturnSubmit = async () => {
    if (!order) {
      toast.error("No order selected");
      return;
    }

    const returnedItems = getReturnedItems();
    if (returnedItems.length === 0) {
      toast.error("Please select items to return");
      return;
    }

    // Validate return quantities
    for (const item of returnedItems) {
      const itemId = item._id?.toString() || item._id;
      const returnQuantity = returnItems[itemId]?.return_quantity || 0;
      const availableQuantity = item.quantity - (item.return_quantity || 0);

      if (returnQuantity > availableQuantity) {
        toast.error(
          `Cannot return ${returnQuantity} of ${
            item.product_variant_id?.product_id?.title || "item"
          }. Available: ${availableQuantity}`
        );
        return;
      }
    }

    setIsProcessing(true);
    try {
      const returnData: ReturnOrderData = {
        order_id: order._id as string,
        items: returnedItems.map((item: any) => {
          const itemId = item._id?.toString() || item._id;
          return {
            order_item_id: itemId,
            return_quantity: returnItems[itemId].return_quantity,
            return_reason: returnItems[itemId].return_reason || undefined,
          };
        }),
        note: note.trim() || undefined,
      };

      const response = await processReturn(returnData);

      if (response.success) {
        toast.success("Return processed successfully!");
        onClose();
        resetForm();
      }
    } catch (error: any) {
      console.error("Error processing return:", error);
      toast.error(error.message || "Failed to process return");
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setOrderId("");
    setOrder(null);
    setReturnItems({});
    setNote("");
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            <RotateCcw className="h-5 w-5" />
            Return/Exchange Entry
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Search */}
          <Card>
            <CardContent className="p-4">
              <div className="space-y-4">
                <Label htmlFor="order-id" className="text-sm font-medium">
                  Scan Order ID
                </Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="order-id"
                      placeholder="Enter or scan order ID"
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      className="pl-10"
                      disabled={isSearching || isProcessing}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleOrderSearch();
                        }
                      }}
                    />
                  </div>
                  <Button
                    onClick={handleOrderSearch}
                    disabled={isSearching || isProcessing || !orderId.trim()}
                  >
                    {isSearching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    Search
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Information */}
          {order && (
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900 mb-3">
                  Customer Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Mobile Number:</span>
                    <p className="font-medium">
                      {order.customer?.phone || "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Name:</span>
                    <p className="font-medium">
                      {order.customer?.name || "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">District:</span>
                    <p className="font-medium">{order.district || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Address:</span>
                    <p className="font-medium">
                      {order.shipping_address || "N/A"}
                    </p>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-gray-600">Note:</span>
                    <p className="font-medium">
                      {order.customer_note || "N/A"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Order Items */}
          {order && (
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900 mb-3">Order Items</h3>

                {order.items.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    No order items!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-600 border-b pb-2">
                      <div className="col-span-3">Name</div>
                      <div className="col-span-1">Image</div>
                      <div className="col-span-1">Variant</div>
                      <div className="col-span-1">Unit Price</div>
                      <div className="col-span-1">Quantity</div>
                      <div className="col-span-2">Return Quantity</div>
                      <div className="col-span-1">Discount</div>
                      <div className="col-span-2">Subtotal</div>
                    </div>

                    {/* Items */}
                    {order.items.map((item: any) => {
                      const itemId = item._id?.toString() || item._id;
                      const availableQuantity =
                        item.quantity - (item.return_quantity || 0);
                      const returnQuantity =
                        returnItems[itemId]?.return_quantity || 0;

                      return (
                        <div
                          key={itemId}
                          className="grid grid-cols-12 gap-2 items-center border-b pb-3"
                        >
                          <div className="col-span-3">
                            <p className="text-sm font-medium line-clamp-2">
                              {item.product_variant_id?.product_id?.title ||
                                "Product"}
                            </p>
                          </div>

                          <div className="col-span-1">
                            <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center">
                              <Package className="h-4 w-4 text-gray-400" />
                            </div>
                          </div>

                          <div className="col-span-1">
                            <Badge variant="outline" className="text-xs">
                              {item.product_variant_id?.varient_type || "Base"}
                            </Badge>
                          </div>

                          <div className="col-span-1 text-sm">
                            {formatPrice(item.unit_price)}
                          </div>

                          <div className="col-span-1 text-sm text-center">
                            {item.quantity}
                          </div>

                          <div className="col-span-2">
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 w-6 p-0"
                                onClick={() =>
                                  updateReturnQuantity(
                                    itemId,
                                    returnQuantity - 1
                                  )
                                }
                                disabled={returnQuantity <= 0 || isProcessing}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>

                              <Input
                                type="number"
                                min="0"
                                max={availableQuantity}
                                value={returnQuantity}
                                onChange={(e) =>
                                  updateReturnQuantity(
                                    itemId,
                                    parseInt(e.target.value) || 0
                                  )
                                }
                                className="h-6 w-12 text-xs text-center px-1"
                                disabled={isProcessing}
                              />

                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 w-6 p-0"
                                onClick={() =>
                                  updateReturnQuantity(
                                    itemId,
                                    returnQuantity + 1
                                  )
                                }
                                disabled={
                                  returnQuantity >= availableQuantity ||
                                  isProcessing
                                }
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              Available: {availableQuantity}
                            </p>
                          </div>

                          <div className="col-span-1 text-sm">
                            {item.discount_amount
                              ? formatPrice(item.discount_amount)
                              : "0"}
                          </div>

                          <div className="col-span-2 text-sm font-medium">
                            {formatPrice(item.grand_total)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Returned Items Summary */}
          {order && getReturnedItems().length > 0 && (
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900 mb-3">
                  Returned Items
                </h3>

                <div className="space-y-3">
                  {getReturnedItems().map((item: any) => {
                    const itemId = item._id?.toString() || item._id;
                    const returnQuantity =
                      returnItems[itemId]?.return_quantity || 0;
                    const returnSubtotal = item.unit_price * returnQuantity;

                    return (
                      <div
                        key={itemId}
                        className="flex justify-between items-center border-b pb-2"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {item.product_variant_id?.product_id?.title ||
                              "Product"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {returnQuantity} Pcs/Unit
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {formatPrice(item.unit_price)}
                          </p>
                          <p className="text-sm font-semibold">
                            {formatPrice(returnSubtotal)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Return reason inputs */}
                <div className="mt-4 space-y-3">
                  {getReturnedItems().map((item: any) => {
                    const itemId = item._id?.toString() || item._id;
                    return (
                      <div key={`reason-${itemId}`} className="space-y-1">
                        <Label className="text-xs text-gray-600">
                          Return reason for{" "}
                          {item.product_variant_id?.product_id?.title || "item"}
                          :
                        </Label>
                        <Textarea
                          placeholder="Reason for return..."
                          value={returnItems[itemId]?.return_reason || ""}
                          onChange={(e) =>
                            updateReturnReason(itemId, e.target.value)
                          }
                          className="min-h-[60px] text-sm"
                          disabled={isProcessing}
                        />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Totals */}
          {order && (
            <Card>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Product Total</span>
                    <span className="font-medium">
                      {formatPrice(totals.productTotal)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>Returned Total</span>
                    <span className="font-medium text-red-600">
                      {formatPrice(totals.returnedTotal)}
                    </span>
                  </div>

                  <div className="flex justify-between text-lg font-semibold border-t pt-2">
                    <span>Payable/Receivable after Return</span>
                    <span className="text-teal-600">
                      {formatPrice(totals.payableReceivable)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>Cash Return to Customer:</span>
                    <span className="font-medium text-green-600">0.00 Tk</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* General Note */}
          {order && (
            <Card>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <Label htmlFor="return-note" className="text-sm font-medium">
                    Return Note
                  </Label>
                  <Textarea
                    id="return-note"
                    placeholder="Enter any additional notes about this return..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    disabled={isProcessing}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isProcessing}
            >
              Cancel
            </Button>
            {order && (
              <Button
                onClick={handleReturnSubmit}
                className="flex-1 bg-red-600 hover:bg-red-700"
                disabled={isProcessing || getReturnedItems().length === 0}
              >
                {isProcessing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="mr-2 h-4 w-4" />
                )}
                {isProcessing ? "Processing..." : "Process Return"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
