"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Package, AlertTriangle } from "lucide-react";
import Image from "next/image";
import { formatCurrency } from "../utils/orderDetailsUtil";
import type { IOrderProduct } from "../types/order-details";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ReturnQuantityModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: IOrderProduct | null;
  onConfirmReturn: (quantity: number, reason: string) => void;
  isLoading?: boolean;
}

export function ReturnQuantityModal({
  isOpen,
  onClose,
  product,
  onConfirmReturn,
  isLoading = false,
}: ReturnQuantityModalProps) {
  const [returnQuantity, setReturnQuantity] = useState(1);
  const [returnReason, setReturnReason] = useState("");
  const [error, setError] = useState("");

  const handleQuantityChange = (value: string) => {
    const quantity = parseInt(value) || 0;
    if (quantity < 0) {
      setError("Quantity cannot be negative");
      return;
    }
    if (product && quantity > product.quantity) {
      setError(`Cannot return more than ${product.quantity} items`);
      return;
    }
    setError("");
    setReturnQuantity(quantity);
  };

  const handleConfirm = () => {
    if (!product) return;

    if (returnQuantity <= 0) {
      setError("Return quantity must be greater than 0");
      return;
    }

    if (returnQuantity > product.quantity) {
      setError(`Cannot return more than ${product.quantity} items`);
      return;
    }

    if (!returnReason.trim()) {
      setError("Return reason is required");
      return;
    }

    onConfirmReturn(returnQuantity, returnReason.trim());
  };

  const handleClose = () => {
    setReturnQuantity(1);
    setReturnReason("");
    setError("");
    onClose();
  };

  // Calculate return amount
  const returnAmount = product ? returnQuantity * product.unitPrice : 0;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-orange-600" />
            Return Product
          </DialogTitle>
        </DialogHeader>

        {product && (
          <div className="space-y-4">
            {/* Product Info */}
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
                <Image
                  src={getFullUrl(product.image)}
                  alt={product.name}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 truncate">
                  {product.name}
                </h3>
                <Badge variant="secondary" className="text-xs mt-1">
                  {product.variant}
                </Badge>
                <div className="flex items-center justify-between mt-2 text-sm">
                  <span className="text-gray-600">
                    Price: {formatCurrency(product.unitPrice)}
                  </span>
                  <span className="text-gray-600">
                    Available: {product.quantity}
                  </span>
                </div>
              </div>
            </div>

            {/* Return Quantity Input */}
            <div className="space-y-2">
              <Label htmlFor="returnQuantity">Return Quantity</Label>
              <Input
                id="returnQuantity"
                type="number"
                min="1"
                max={product.quantity}
                value={returnQuantity}
                onChange={(e) => handleQuantityChange(e.target.value)}
                placeholder="Enter quantity to return"
                disabled={isLoading}
              />
              <p className="text-xs text-gray-500">
                Maximum returnable: {product.quantity} items
              </p>
            </div>

            {/* Return Reason */}
            <div className="space-y-2">
              <Label htmlFor="returnReason">
                Return Reason <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="returnReason"
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Please specify the reason for return..."
                rows={3}
                disabled={isLoading}
                maxLength={500}
              />
              <p className="text-xs text-gray-500">
                {returnReason.length}/500 characters
              </p>
            </div>

            {/* Return Amount Summary */}
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Return Amount:</span>
                <span className="font-semibold text-orange-600">
                  {formatCurrency(returnAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-gray-600">Remaining Quantity:</span>
                <span className="font-medium">
                  {product.quantity - returnQuantity}
                </span>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0" />
                <span className="text-sm text-red-700">{error}</span>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading || !!error || !product}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {isLoading ? "Processing..." : "Confirm Return"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
