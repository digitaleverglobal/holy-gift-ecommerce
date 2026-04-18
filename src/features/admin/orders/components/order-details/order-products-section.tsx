"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  DollarSign,
  RotateCcw,
  Paperclip,
  Truck,
  CheckCircle,
} from "lucide-react";
import { OrderDetails, OrderProduct } from "../../types/order_details";
import { orderStatuses } from "../../data/order-details";
import { FollowUpModal } from "./modal/follow-uo-modal";
import { PriceQtyModal } from "./modal/price-qty-modal";
import { ReturnQtyModal } from "./modal/return-qty-modal";

interface OrderProductsSectionProps {
  orderDetails: OrderDetails;
  onUpdate: (field: string, value: any) => void;
  onProductUpdate?: (productId: string, field: string, value: any) => void;
  onProductDelete?: (productId: string) => void;
  onSendToSteadfast?: () => Promise<void>;
  isSendingToSteadfast?: boolean;
  steadfastStatus?: {
    isSent: boolean;
    consignmentId?: number;
    trackingCode?: string;
    canSend: boolean;
  };
}

export function OrderProductsSection({
  orderDetails,
  onUpdate,
  onProductUpdate,
  onProductDelete,
  onSendToSteadfast,
  isSendingToSteadfast = false,
  steadfastStatus = { isSent: false, canSend: false },
}: OrderProductsSectionProps) {
  const [selectedProduct, setSelectedProduct] = useState<OrderProduct | null>(
    null
  );
  const [modalType, setModalType] = useState<
    "followup" | "priceqty" | "return" | null
  >(null);

  const handleFollowUp = (product: OrderProduct) => {
    setSelectedProduct(product);
    setModalType("followup");
  };

  const handlePriceQty = (product: OrderProduct) => {
    setSelectedProduct(product);
    setModalType("priceqty");
  };

  const handleReturn = (product: OrderProduct) => {
    setSelectedProduct(product);
    setModalType("return");
  };

  const closeModal = () => {
    setSelectedProduct(null);
    setModalType(null);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Order Products
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Products Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="font-semibold">Name</TableHead>
                  <TableHead className="font-semibold">Variant</TableHead>
                  <TableHead className="font-semibold">Unit Price</TableHead>
                  <TableHead className="font-semibold">Quantity</TableHead>
                  <TableHead className="font-semibold">Discount</TableHead>
                  <TableHead className="font-semibold">Sub Total</TableHead>
                  <TableHead className="font-semibold">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderDetails.products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-sm text-gray-500">1pcs/unit</div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleFollowUp(product)}
                            className="mt-1 h-6 text-xs"
                          >
                            <Calendar className="h-3 w-3 mr-1" />
                            Follow Date
                          </Button>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{product.variant}</Badge>
                    </TableCell>
                    <TableCell>৳{product.unitPrice}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">{product.quantity}</div>
                        <div className="text-xs text-gray-500">
                          Stock: {product.availableQuantity}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>৳{product.discount}</TableCell>
                    <TableCell className="font-medium">
                      ৳{product.subTotal}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePriceQty(product)}
                          className="text-xs"
                        >
                          <DollarSign className="h-3 w-3 mr-1" />
                          Price/Qty
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReturn(product)}
                          className="text-xs"
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />
                          Return
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Order Status and Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Order Status
                  </label>
                  <Select
                    value={orderDetails.status}
                    onValueChange={(value) => onUpdate("status", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {orderStatuses.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status.replace("_", " ").toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Payment Method
                  </label>
                  <div className="p-2 bg-gray-50 rounded-md text-sm">
                    {orderDetails.orderSummary.paymentMethod}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  File Attachment
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  <Paperclip className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Click to upload files</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Order Note / Delivery Note
                </label>
                <Textarea
                  value={orderDetails.orderSummary.orderNote}
                  onChange={(e) => onUpdate("orderNote", e.target.value)}
                  placeholder="Enter order or delivery notes..."
                  className="min-h-[80px]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Packing Note / Sales Note
                </label>
                <Textarea
                  value={orderDetails.orderSummary.packingNote}
                  onChange={(e) => onUpdate("packingNote", e.target.value)}
                  placeholder="Enter packing or sales notes..."
                  className="min-h-[80px]"
                />
              </div>
            </div>
          </div>
          {steadfastStatus.isSent ? (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <div className="font-medium text-green-800">
                  Sent to Steadfast
                </div>
                <div className="text-sm text-green-600">
                  Consignment ID: {steadfastStatus.consignmentId} | Tracking:{" "}
                  {steadfastStatus.trackingCode}
                </div>
              </div>
            </div>
          ) : (
            <Button
              variant={steadfastStatus.canSend ? "default" : "secondary"}
              disabled={
                !steadfastStatus.canSend ||
                isSendingToSteadfast ||
                !onSendToSteadfast
              }
              onClick={onSendToSteadfast}
              className="flex items-center gap-2"
            >
              <Truck className="h-4 w-4" />
              {isSendingToSteadfast
                ? "Sending to Steadfast..."
                : steadfastStatus.canSend
                ? "Send to Steadfast"
                : "Cannot Send (Order not confirmed)"}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      {modalType === "followup" && selectedProduct && (
        <FollowUpModal
          product={selectedProduct}
          onClose={closeModal}
          onSave={(data) => {
            // Handle follow-up save
            console.log("Follow-up data:", data);
            closeModal();
          }}
        />
      )}

      {modalType === "priceqty" && selectedProduct && (
        <PriceQtyModal
          product={selectedProduct}
          onClose={closeModal}
          onSave={(data) => {
            // Handle price/qty save
            console.log("Price/Qty data:", data);
            closeModal();
          }}
        />
      )}

      {modalType === "return" && selectedProduct && (
        <ReturnQtyModal
          product={selectedProduct}
          onClose={closeModal}
          onSave={(data) => {
            // Handle return save
            console.log("Return data:", data);
            closeModal();
          }}
        />
      )}
    </>
  );
}
