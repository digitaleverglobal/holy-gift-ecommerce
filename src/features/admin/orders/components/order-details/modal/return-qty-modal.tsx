"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrderProduct, ReturnQtyData } from "../../../types/order_details";

interface ReturnQtyModalProps {
  product: OrderProduct;
  onClose: () => void;
  onSave: (data: ReturnQtyData) => void;
}

export function ReturnQtyModal({
  product,
  onClose,
  onSave,
}: ReturnQtyModalProps) {
  const [returnQuantity, setReturnQuantity] = useState(0);

  const handleSave = () => {
    if (returnQuantity > 0 && returnQuantity <= product.quantity) {
      onSave({ returnQuantity });
    }
  };

  const isValidReturn =
    returnQuantity > 0 && returnQuantity <= product.quantity;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Return Product Quantity</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">
              Product: {product.name}
            </h4>
            <p className="text-sm text-gray-600">{product.variant}</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Current Quantity
            </label>
            <Input value={product.quantity} readOnly className="bg-gray-50" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Return Quantity
            </label>
            <Input
              type="number"
              value={returnQuantity}
              onChange={(e) => setReturnQuantity(parseInt(e.target.value) || 0)}
              placeholder="Enter quantity to return"
              min="0"
              max={product.quantity}
            />
            {returnQuantity > product.quantity && (
              <p className="text-sm text-red-600">
                Return quantity cannot exceed current quantity
              </p>
            )}
          </div>

          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span>Current Quantity:</span>
                <span className="font-medium">{product.quantity}</span>
              </div>
              <div className="flex justify-between">
                <span>Return Quantity:</span>
                <span className="font-medium text-red-600">
                  -{returnQuantity}
                </span>
              </div>
              <div className="flex justify-between border-t pt-1">
                <span className="font-medium">Remaining Quantity:</span>
                <span className="font-bold">
                  {product.quantity - returnQuantity}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Refund Amount:</span>
                <span className="font-bold text-red-600">
                  ৳
                  {returnQuantity *
                    (product.unitPrice - product.discount / product.quantity)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              onClick={handleSave}
              disabled={!isValidReturn}
              className="flex-1"
              variant="destructive"
            >
              Process Return
            </Button>
            <Button variant="outline" onClick={onClose} className="flex-1">
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
