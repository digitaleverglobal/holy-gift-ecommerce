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
import { Label } from "@/components/ui/label";
import { Printer, Download } from "lucide-react";
import { toast } from "sonner";

interface Product {
  _id: string;
  title: string;
  SKU: string;
  barcode: string;
}

interface BarcodeGeneratorModalProps {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BarcodeGeneratorModal({
  product,
  open,
  onOpenChange,
}: BarcodeGeneratorModalProps) {
  const [quantity, setQuantity] = useState(1);

  const generateBarcodes = () => {
    // In a real application, you would integrate with a barcode generation library
    // For now, we'll just show a success message
    toast.success(`Generated ${quantity} barcode(s) for ${product.title}`);
    onOpenChange(false);
  };

  const printBarcodes = () => {
    // In a real application, you would trigger the print functionality
    toast.success(`Printing ${quantity} barcode(s) for ${product.title}`);
    // Here you would implement the
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Barcodes</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* Product Info */}
          <div className="space-y-2">
            <div className="text-sm font-medium">Product: {product.title}</div>
            <div className="text-sm text-muted-foreground">
              SKU: {product.SKU}
            </div>
            <div className="text-sm text-muted-foreground">
              Barcode: {product.barcode}
            </div>
          </div>

          {/* Barcode Preview */}
          <div className="border rounded-lg p-4 bg-gray-50">
            <div className="text-center space-y-2">
              <div className="font-mono text-lg font-bold">
                {product.barcode}
              </div>
              <div className="h-12 bg-black bg-opacity-80 flex items-end justify-center space-x-px">
                {/* Simple barcode representation */}
                {Array.from({ length: 30 }).map((_, i) => (
                  <div
                    key={i}
                    className="bg-black w-1"
                    style={{ height: `${Math.random() * 40 + 20}px` }}
                  />
                ))}
              </div>
              <div className="text-xs text-muted-foreground">{product.SKU}</div>
            </div>
          </div>

          {/* Quantity Input */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              max="100"
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.max(1, Number.parseInt(e.target.value) || 1))
              }
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button onClick={generateBarcodes} className="flex-1">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            <Button
              onClick={printBarcodes}
              variant="outline"
              className="flex-1 bg-transparent"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
