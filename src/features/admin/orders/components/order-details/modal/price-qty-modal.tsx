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
import { OrderProduct, PriceQtyData } from "../../../types/order_details";

interface PriceQtyModalProps {
  product: OrderProduct;
  onClose: () => void;
  onSave: (data: PriceQtyData) => void;
}

export function PriceQtyModal({
  product,
  onClose,
  onSave,
}: PriceQtyModalProps) {
  const [unitPrice, setUnitPrice] = useState(product.unitPrice);
  const [discount, setDiscount] = useState(product.discount);
  const [addMoreQuantity, setAddMoreQuantity] = useState(0);

  const handleSave = () => {
    onSave({
      unitPrice,
      discount,
      addMoreQuantity,
    });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Update Price & Quantity</DialogTitle>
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
              Unit Price
            </label>
            <Input
              type="number"
              value={unitPrice}
              onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
              placeholder="Enter unit price"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Current Quantity
            </label>
            <Input value={product.quantity} readOnly className="bg-gray-50" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Discount
            </label>
            <Input
              type="number"
              value={discount}
              onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
              placeholder="Enter discount amount"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Add More Quantity
            </label>
            <Input
              type="number"
              value={addMoreQuantity}
              onChange={(e) =>
                setAddMoreQuantity(parseInt(e.target.value) || 0)
              }
              placeholder="Enter additional quantity"
              min="0"
            />
          </div>

          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span>New Quantity:</span>
                <span className="font-medium">
                  {product.quantity + addMoreQuantity}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Unit Price:</span>
                <span className="font-medium">৳{unitPrice}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount:</span>
                <span className="font-medium">৳{discount}</span>
              </div>
              <div className="flex justify-between border-t pt-1">
                <span className="font-medium">New Sub Total:</span>
                <span className="font-bold">
                  ৳{(product.quantity + addMoreQuantity) * unitPrice - discount}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleSave} className="flex-1">
              Update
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
