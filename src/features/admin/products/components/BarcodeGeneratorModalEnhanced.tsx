"use client";

import { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Printer, Download } from "lucide-react";
import { toast } from "sonner";
import JsBarcode from "jsbarcode";
import { ScrollArea } from "@/components/ui/scroll-area";

interface BarcodeItem {
  id: string;
  label: string;
  sku: string;
  barcode: string;
  type: "product" | "variant";
}

interface BarcodeGeneratorModalEnhancedProps {
  product: {
    _id: string;
    title: string;
    SKU: string;
    barcode?: string;
  };
  variants?: Array<{
    _id: string;
    SKU: string;
    barcode?: string;
    variant_type: string;
  }>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BarcodeGeneratorModalEnhanced({
  product,
  variants = [],
  open,
  onOpenChange,
}: BarcodeGeneratorModalEnhancedProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedBarcodes, setSelectedBarcodes] = useState<Set<string>>(
    new Set()
  );
  const barcodeRefs = useRef<{ [key: string]: HTMLCanvasElement | null }>({});

  // Prepare all barcodes (product + variants)
  const allBarcodes: BarcodeItem[] = [
    // Product barcode
    ...(product.barcode
      ? [
          {
            id: product._id,
            label: `Product: ${product.title}`,
            sku: product.SKU,
            barcode: product.barcode,
            type: "product" as const,
          },
        ]
      : []),
    // Variant barcodes
    ...variants
      .filter((v) => v.barcode)
      .map((variant) => ({
        id: variant._id,
        label: `Variant: ${variant.SKU} (${variant.variant_type})`,
        sku: variant.SKU,
        barcode: variant.barcode!,
        type: "variant" as const,
      })),
  ];

  // Auto-select product barcode on open
  useEffect(() => {
    if (open && product.barcode) {
      setSelectedBarcodes(new Set([product._id]));
    }
  }, [open, product._id, product.barcode]);

  // Generate barcode canvases
  useEffect(() => {
    if (!open) return;

    // Use setTimeout to ensure canvas elements are rendered in the DOM
    const timer = setTimeout(() => {
      allBarcodes.forEach((item) => {
        const canvas = barcodeRefs.current[item.id];
        if (canvas && item.barcode) {
          try {
            JsBarcode(canvas, item.barcode, {
              format: "CODE128",
              width: 2,
              height: 50,
              displayValue: true,
              fontSize: 12,
              textMargin: 2,
              background: "#ffffff",
              lineColor: "#000000",
            });
          } catch (error) {
            console.error(`Error generating barcode for ${item.id}:`, error);
          }
        }
      });
    }, 100); // Small delay to ensure DOM is ready

    return () => clearTimeout(timer);
  }, [open, allBarcodes]);

  const toggleBarcode = (id: string) => {
    setSelectedBarcodes((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedBarcodes(new Set(allBarcodes.map((b) => b.id)));
  };

  const deselectAll = () => {
    setSelectedBarcodes(new Set());
  };

  const printBarcodes = () => {
    if (selectedBarcodes.size === 0) {
      toast.error("Please select at least one barcode to print");
      return;
    }

    const selectedItems = allBarcodes.filter((b) => selectedBarcodes.has(b.id));

    // Create print window
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow pop-ups to print barcodes");
      return;
    }

    // Generate print content
    let printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Barcodes - ${product.title}</title>
          <style>
            @media print {
              @page { margin: 0.5in; }
              body { margin: 0; padding: 0; }
            }
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
            }
            .barcode-container {
              page-break-inside: avoid;
              margin-bottom: 30px;
              border: 1px solid #ddd;
              padding: 15px;
              border-radius: 8px;
            }
            .barcode-title {
              font-size: 14px;
              font-weight: bold;
              margin-bottom: 5px;
            }
            .barcode-sku {
              font-size: 12px;
              color: #666;
              margin-bottom: 10px;
            }
            canvas {
              display: block;
              margin: 10px auto;
            }
            .copies-container {
              display: flex;
              flex-wrap: wrap;
              gap: 20px;
            }
          </style>
        </head>
        <body>
    `;

    selectedItems.forEach((item) => {
      for (let i = 0; i < quantity; i++) {
        const canvas = barcodeRefs.current[item.id];
        if (canvas) {
          const dataUrl = canvas.toDataURL("image/png");
          printContent += `
            <div class="barcode-container">
              <div class="barcode-title">${item.label}</div>
              <div class="barcode-sku">SKU: ${item.sku}</div>
              <img src="${dataUrl}" alt="${item.barcode}" />
            </div>
          `;
        }
      }
    });

    printContent += `
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };

    toast.success(
      `Printing ${selectedBarcodes.size} barcode(s) × ${quantity} cop${
        quantity === 1 ? "y" : "ies"
      }`
    );
  };

  if (allBarcodes.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Barcodes</DialogTitle>
          </DialogHeader>
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              No barcodes available for this product
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Generate Barcodes</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* Product Info */}
          <div className="space-y-2">
            <div className="text-sm font-medium">Product: {product.title}</div>
            <div className="text-sm text-muted-foreground">
              {allBarcodes.length} barcode{allBarcodes.length !== 1 ? "s" : ""}{" "}
              available
            </div>
          </div>

          {/* Selection Controls */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={selectAll}
              disabled={selectedBarcodes.size === allBarcodes.length}
            >
              Select All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={deselectAll}
              disabled={selectedBarcodes.size === 0}
            >
              Deselect All
            </Button>
            <div className="flex-1" />
            <div className="text-sm text-muted-foreground flex items-center">
              {selectedBarcodes.size} selected
            </div>
          </div>

          {/* Barcodes List */}
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-4">
              {allBarcodes.map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleBarcode(item.id)}
                  className={`border rounded-lg p-4 transition-all cursor-pointer ${
                    selectedBarcodes.has(item.id)
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={selectedBarcodes.has(item.id)}
                      className="mt-1 pointer-events-none"
                    />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-sm">
                            {item.label}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            SKU: {item.sku}
                          </div>
                        </div>
                      </div>
                      <div className="bg-white border rounded p-3 flex justify-center">
                        <canvas
                          ref={(el) => {
                            barcodeRefs.current[item.id] = el;
                          }}
                          className="max-w-full"
                        />
                      </div>
                      <div className="text-xs text-center text-muted-foreground font-mono">
                        {item.barcode}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>

          {/* Quantity Input */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Copies per barcode (1-100)</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              max="100"
              value={quantity}
              onChange={(e) =>
                setQuantity(
                  Math.min(
                    100,
                    Math.max(1, Number.parseInt(e.target.value) || 1)
                  )
                )
              }
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              onClick={printBarcodes}
              className="flex-1"
              disabled={selectedBarcodes.size === 0}
            >
              <Printer className="mr-2 h-4 w-4" />
              Print Selected ({selectedBarcodes.size})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
