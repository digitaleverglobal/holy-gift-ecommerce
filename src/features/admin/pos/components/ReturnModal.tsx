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
import {
  RotateCcw,
  Search,
  Loader2,
  Package,
  Plus,
  Minus,
  ShoppingBag,
  User,
  MapPin,
  Phone,
  FileText,
  Calculator,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import {
  getOrderById,
  processReturn,
  ReturnOrderData,
} from "../lib/api/orderService";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getFullUrl } from "@/lib/uploadToCloud";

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
  const [orderTypeError, setOrderTypeError] = useState<string | null>(null);
  const router = useRouter();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(price);
  };

  // Search order by ID
  const handleOrderSearch = async () => {
    if (!orderId.trim()) {
      toast.error("Please enter an order ID");
      return;
    }

    // Clear previous errors
    setOrderTypeError(null);

    setIsSearching(true);
    try {
      const response = await getOrderById(orderId.trim());
      if (response.success && response.data.order) {
        const foundOrder = response.data.order;

        // Check if order type is POS
        if (foundOrder.order_type !== "pos") {
          setOrderTypeError(
            `This is a ${foundOrder.order_type.toUpperCase()} order. Only POS orders can be returned through this interface.`
          );
          setOrder(null);
          setReturnItems({});
          return;
        }

        setOrder(foundOrder);
        // Initialize return items state
        const initialReturnItems: any = {};
        foundOrder.items.forEach((item: any) => {
          const itemId = item._id?.toString() || item._id;
          initialReturnItems[itemId] = {
            return_quantity: 0,
            return_reason: "",
          };
        });
        setReturnItems(initialReturnItems);
        setOrderTypeError(null);
        toast.success("POS order found successfully!");
      }
    } catch (error: any) {
      console.error("Error searching order:", error);
      setOrderTypeError(null);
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
    if (!order) {
      return {
        originalTotal: 0,
        returnedTotal: 0,
        returnedBreakdown: [],
        payableReceivable: 0,
        remainingTotal: 0,
        customerDue: 0,
      };
    }

    const returnedItems = getReturnedItems();

    // Calculate order level discount per item
    const orderLevelDiscountPerItem =
      (order.discount_amount || 0) / (order.items?.length || 1);

    let returnedTotal = 0;
    const returnedBreakdown: any[] = [];

    returnedItems.forEach((item: any) => {
      const itemId = item._id?.toString() || item._id;
      const returnQuantity = returnItems[itemId]?.return_quantity || 0;

      // Calculate actual selling price (unit price - proportional discounts)
      const itemDiscount = item.discount_amount || 0;
      const itemOrderDiscount = orderLevelDiscountPerItem;
      const totalItemDiscount = itemDiscount + itemOrderDiscount;
      const actualSellingPrice =
        item.unit_price - totalItemDiscount / item.quantity;

      // Return amount should be based on actual paid amount, not unit price
      const returnAmount = actualSellingPrice * returnQuantity;
      returnedTotal += returnAmount;

      returnedBreakdown.push({
        productName:
          item.product_variant_id?.product_id?.title || "Unknown Product",
        returnQuantity,
        originalUnitPrice: item.unit_price,
        discountPerUnit: totalItemDiscount / item.quantity,
        actualSellingPrice,
        returnAmount,
      });
    });

    const originalTotal = order.grand_total || 0;
    const remainingTotal = originalTotal - returnedTotal;
    const customerDue = Math.max(0, (order.due_amount || 0) - returnedTotal);

    return {
      originalTotal,
      returnedTotal,
      returnedBreakdown,
      payableReceivable: returnedTotal,
      remainingTotal,
      customerDue,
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
        router.refresh();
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
    setOrderTypeError(null);
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);
  console.log(order);
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="min-w-4/5 max-h-[95vh] overflow-y-auto">
        <DialogHeader className="">
          <DialogTitle className="text-2xl font-bold flex items-center gap-3 text-gray-800">
            <div className="p-2 bg-red-50 rounded-lg">
              <RotateCcw className="h-6 w-6 text-red-600" />
            </div>
            Return & Exchange Management
          </DialogTitle>
          {/* <p className="text-gray-600 text-sm mt-2">
            Search for an order and process returns or exchanges efficiently
          </p> */}
        </DialogHeader>

        <div className="space-y-4">
          {/* Order Search */}
          <Card className="border-2 border-dashed border-gray-200 hover:border-blue-300 transition-colors py-0">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Search className="h-5 w-5 text-emerald-600" />
                  <Label
                    htmlFor="order-id"
                    className="text-base font-semibold text-gray-700"
                  >
                    Search Order
                  </Label>
                </div>
                <p className="text-sm text-gray-500 -mt-2">
                  Enter the order invoice number to find the order for return
                  processing
                </p>
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      id="order-id"
                      placeholder="HG-102457"
                      value={orderId}
                      onChange={(e) => {
                        setOrderId(e.target.value);
                        // Clear error when user starts typing
                        if (orderTypeError) {
                          setOrderTypeError(null);
                        }
                      }}
                      className={`pl-12 h-12 text-base border ${
                        orderTypeError
                          ? "border-red-300 focus:border-red-500"
                          : ""
                      }`}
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
                    className="h-12 px-6 bg-emerald-600 hover:bg-emerald-700"
                    size="lg"
                  >
                    {isSearching ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Search className="h-5 w-5 " />
                        Find Order
                      </>
                    )}
                  </Button>
                </div>

                {/* Order Type Error */}
                {orderTypeError && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mt-3">
                    <div className="p-1 bg-red-100 rounded-full">
                      <svg
                        className="h-4 w-4 text-red-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-red-800">
                        Order Type Not Supported
                      </p>
                      <p className="text-sm text-red-600 mt-1">
                        {orderTypeError}
                      </p>
                      <p className="text-xs text-red-500 mt-2">
                        💡 <strong>Tip:</strong> Use the main Orders section to
                        process returns for online orders.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Order Items */}
          {order && (
            <Card className="border-l-4 border-l-green-500 py-0">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-green-50 rounded-lg">
                    <ShoppingBag className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      Order Items
                    </h3>
                    <p className="text-sm text-gray-600">
                      Select items to return from this order
                    </p>
                  </div>
                  <div className="ml-auto">
                    <Badge className="bg-green-100 text-green-800 px-3 py-1">
                      {order.items.length} Items
                    </Badge>
                  </div>
                </div>

                {order.items.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                    <p className="text-gray-500 text-lg font-medium">
                      No order items found!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Enhanced Header */}
                    <div className="grid grid-cols-12 gap-3 text-sm font-medium text-gray-700 bg-gray-50 rounded-lg p-4 border">
                      <div className="col-span-3">Product Details</div>
                      <div className="col-span-1 text-center">Image</div>
                      <div className="col-span-1 text-center">Variant</div>
                      <div className="col-span-1 text-center">Unit Price</div>
                      <div className="col-span-1 text-center">Ordered</div>
                      <div className="col-span-2 text-center">Return Qty</div>
                      <div className="col-span-1 text-center">Discount</div>
                      <div className="col-span-2 text-center">Total</div>
                    </div>

                    {/* Enhanced Item Rows */}
                    {order.items.map((item: any) => {
                      const itemId = item._id?.toString() || item._id;
                      const availableQuantity =
                        item.quantity - (item.return_quantity || 0);
                      const returnQuantity =
                        returnItems[itemId]?.return_quantity || 0;

                      return (
                        <div
                          key={itemId}
                          className={`grid grid-cols-12 gap-3 items-center p-4 rounded-lg border transition-all hover:shadow-md ${
                            returnQuantity > 0
                              ? "bg-red-50 border-red-200 shadow-sm"
                              : "bg-white border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="col-span-3">
                            <div className="flex items-start gap-2">
                              {returnQuantity > 0 && (
                                <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                              )}
                              <div>
                                <p className="text-sm font-medium text-gray-900 line-clamp-2">
                                  {item.product_variant_id?.product_id?.title ||
                                    "Product"}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  SKU: {item.product_variant_id?.SKU || "N/A"}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="col-span-1 flex justify-center">
                            <div className="w-12 h-12 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center shadow-sm">
                              {/* <Package className="h-6 w-6 text-gray-500" /> */}
                              <Image
                                src={
                                  getFullUrl(
                                    item.product_variant_id?.product_id
                                      ?.images[0]
                                  ) || "/placeholder.svg"
                                }
                                alt={"P. Image"}
                                width={48}
                                height={48}
                                className="object-cover"
                              />
                            </div>
                          </div>

                          <div className="col-span-1 text-center">
                            <Badge
                              variant="secondary"
                              className="text-xs font-medium"
                            >
                              {item.product_variant_id?.variant_type || "Base"}
                            </Badge>
                          </div>

                          <div className="col-span-1 text-center">
                            <span className="text-sm font-semibold text-gray-800">
                              {formatPrice(item.unit_price)}
                            </span>
                          </div>

                          <div className="col-span-1 text-center">
                            <span className="text-sm font-medium bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              {item.quantity}
                            </span>
                          </div>

                          <div className="col-span-2">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 w-8 p-0 border-red-200 hover:bg-red-50 hover:border-red-300"
                                onClick={() =>
                                  updateReturnQuantity(
                                    itemId,
                                    returnQuantity - 1
                                  )
                                }
                                disabled={returnQuantity <= 0 || isProcessing}
                              >
                                <Minus className="h-4 w-4 text-red-600" />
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
                                className="h-8 w-16 text-sm text-center font-semibold border-2 focus:border-red-300"
                                disabled={isProcessing}
                              />

                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 w-8 p-0 border-red-200 hover:bg-red-50 hover:border-red-300"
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
                                <Plus className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                            <p className="text-xs text-gray-600 mt-1 text-center">
                              <span className="font-medium">Available:</span>{" "}
                              {availableQuantity}
                            </p>
                          </div>

                          <div className="col-span-1 text-center">
                            <span className="text-sm font-medium text-green-600">
                              {item.discount_amount
                                ? formatPrice(item.discount_amount)
                                : "৳0.00"}
                            </span>
                          </div>

                          <div className="col-span-2 text-center">
                            <div className="font-medium text-md text-gray-900">
                              {formatPrice(item.grand_total)}
                            </div>
                            {returnQuantity > 0 && (
                              <div className="text-xs text-red-600 font-medium mt-1">
                                Return:{" "}
                                {formatPrice(item.unit_price * returnQuantity)}
                              </div>
                            )}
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
            <Card className="border-l-4 border-l-red-500 bg-red-50/30 py-0">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <RotateCcw className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      Items Being Returned
                    </h3>
                    <p className="text-sm text-gray-600">
                      {getReturnedItems().length} item(s) selected for return
                    </p>
                  </div>
                </div>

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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer Information */}
            {order && (
              <Card className="border-l-4 border-l-blue-500 py-0">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <User className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">
                        Customer Details
                      </h3>
                      <p className="text-sm text-gray-600">
                        Order customer information
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <div>
                        <span className="text-xs text-gray-600 uppercase tracking-wide font-medium">
                          Mobile Number
                        </span>
                        <p className="font-medium text-gray-900">
                          {order.customer?.phone || "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <User className="h-4 w-4 text-gray-500" />
                      <div>
                        <span className="text-xs text-gray-600 uppercase tracking-wide font-medium">
                          Customer Name
                        </span>
                        <p className="font-medium text-gray-900">
                          {order.customer?.name || "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <MapPin className="h-4 w-4 text-gray-500" />
                      <div>
                        <span className="text-xs text-gray-600 uppercase tracking-wide font-medium">
                          District
                        </span>
                        <p className="font-medium text-gray-900">
                          {order.district || "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <MapPin className="h-4 w-4 text-gray-500 mt-1" />
                      <div>
                        <span className="text-xs text-gray-600 uppercase tracking-wide font-medium">
                          Address
                        </span>
                        <p className="font-medium text-gray-900">
                          {order.shipping_address || "N/A"}
                        </p>
                      </div>
                    </div>
                    {order.customer_note && (
                      <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                        <FileText className="h-4 w-4 text-gray-500 mt-1" />
                        <div>
                          <span className="text-xs text-gray-600 uppercase tracking-wide font-medium">
                            Customer Note
                          </span>
                          <p className="font-semibold text-gray-900">
                            {order.customer_note}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Enhanced Totals */}
            {order && (
              <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-50/30 to-blue-50/30 py-0">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Calculator className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">
                        Financial Summary
                      </h3>
                      <p className="text-sm text-gray-600">
                        Return calculation breakdown with discount distribution
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Original Order Summary */}
                    <div className="bg-white rounded-lg border p-4">
                      <h4 className="font-medium text-gray-800 mb-2">
                        Original Order
                      </h4>
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>Total Amount:</span>
                          <span className="font-medium">
                            {formatPrice(totals.originalTotal)}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Paid Amount:</span>
                          <span className="font-medium text-green-600">
                            {formatPrice(order.paid_amount || 0)}
                          </span>
                        </div>
                        {(order.due_amount || 0) > 0 && (
                          <div className="flex justify-between text-sm">
                            <span>Previous Due:</span>
                            <span className="font-medium text-red-600">
                              {formatPrice(order.due_amount || 0)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Return Items Breakdown */}
                    {totals.returnedBreakdown.length > 0 && (
                      <div className="bg-red-50 rounded-lg border border-red-200 p-4">
                        <h4 className="font-medium text-red-800 mb-3">
                          Items Being Returned
                        </h4>
                        <div className="space-y-2">
                          {totals.returnedBreakdown.map(
                            (item: any, index: number) => (
                              <div
                                key={index}
                                className="text-xs bg-white p-2 rounded border"
                              >
                                <div className="font-medium text-gray-800 mb-1">
                                  {item.productName}
                                </div>
                                <div className="flex justify-between">
                                  <span>
                                    Original Price:{" "}
                                    {formatPrice(item.originalUnitPrice)} ×{" "}
                                    {item.returnQuantity}
                                  </span>
                                  <span>
                                    {formatPrice(
                                      item.originalUnitPrice *
                                        item.returnQuantity
                                    )}
                                  </span>
                                </div>
                                {item.discountPerUnit > 0 && (
                                  <div className="flex justify-between text-orange-600">
                                    <span>
                                      Applied Discount:{" "}
                                      {formatPrice(item.discountPerUnit)} ×{" "}
                                      {item.returnQuantity}
                                    </span>
                                    <span>
                                      -
                                      {formatPrice(
                                        item.discountPerUnit *
                                          item.returnQuantity
                                      )}
                                    </span>
                                  </div>
                                )}
                                <div className="flex justify-between font-medium border-t pt-1">
                                  <span>
                                    Actual Return:{" "}
                                    {formatPrice(item.actualSellingPrice)} ×{" "}
                                    {item.returnQuantity}
                                  </span>
                                  <span className="text-red-700">
                                    {formatPrice(item.returnAmount)}
                                  </span>
                                </div>
                              </div>
                            )
                          )}
                        </div>
                        <div className="border-t pt-2 mt-2">
                          <div className="flex justify-between font-medium">
                            <span>Total Return Amount:</span>
                            <span className="text-red-700">
                              {formatPrice(totals.returnedTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Final Calculations */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center px-3 py-2  rounded-lg border border-blue-200">
                        <span className="font-medium text-blue-800">
                          Remaining Order Value
                        </span>
                        <span className="font-medium text-blue-800">
                          {formatPrice(totals.remainingTotal)}
                        </span>
                      </div>

                      <div className="flex justify-between items-center px-4 py-2 rounded-lg border-2 border-green-300">
                        <div>
                          <span className="font-medium text-green-800">
                            Cash Refund to Customer
                          </span>
                          <p className="text-sm text-green-600">
                            Amount to be returned
                          </p>
                        </div>
                        <span className="font-medium text-lg text-green-700">
                          {formatPrice(totals.payableReceivable)}
                        </span>
                      </div>

                      {totals.customerDue > 0 && (
                        <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                          <div>
                            <span className="font-medium text-yellow-700">
                              Remaining Customer Due
                            </span>
                            <p className="text-xs text-yellow-600">
                              After return adjustment
                            </p>
                          </div>
                          <span className="font-medium text-yellow-700">
                            {formatPrice(totals.customerDue)}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between items-center px-3 py-2  rounded-lg border">
                        <div>
                          <span className="font-medium text-gray-700">
                            Return Status
                          </span>
                          <p className="text-xs text-gray-600">
                            Processing required
                          </p>
                        </div>
                        <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-medium">
                          Pending
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Enhanced General Note */}
          {order && (
            <Card className="border-l-4 border-l-yellow-500 py-0">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-yellow-50 rounded-lg">
                    <FileText className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <Label
                      htmlFor="return-note"
                      className="text-lg font-bold text-gray-900"
                    >
                      Return Notes
                    </Label>
                    <p className="text-sm text-gray-600">
                      Add any additional information about this return
                    </p>
                  </div>
                </div>
                <Textarea
                  id="return-note"
                  placeholder="Enter detailed notes about the return reason, condition of items, customer requests, etc..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={isProcessing}
                  className="min-h-[100px] border-2 focus:border-yellow-300 bg-yellow-50/30"
                />
              </CardContent>
            </Card>
          )}

          {/* Enhanced Action Buttons */}
          <div className="flex justify-end gap-4 pt-4 border-t bg-gray-50 -mx-6 -mb-6 px-6 py-6 rounded-b-lg">
            <Button
              variant="outline"
              onClick={onClose}
              className="  text-base border-2 hover:bg-gray-100 w-fit"
              disabled={isProcessing}
            >
              <ArrowLeft className=" h-5 w-5" />
              Cancel
            </Button>
            {order && (
              <Button
                onClick={handleReturnSubmit}
                className=" text-base w-fit bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-lg"
                disabled={isProcessing || getReturnedItems().length === 0}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className=" h-5 w-5 animate-spin" />
                    Processing Return...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className=" h-5 w-5" />
                    Process Return ({getReturnedItems().length} items)
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
