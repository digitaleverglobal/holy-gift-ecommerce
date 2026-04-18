"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Calendar,
  FileText,
  Package,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProductVariant {
  _id: string;
  product_id: string | { _id: string; title?: string };
  SKU: string;
  stock: number;
  variant_type: string;
  image_url?: string[];
  product_unit: string;
  regular_price: number;
  special_price: number;
  unit_price: number;
  attributes?: Array<{
    _id: string;
    attribute_id: {
      _id: string;
      name: string;
    };
    attribute_item_id: {
      _id: string;
      item_name: string;
    };
  }>;
}

interface AdjustmentItem {
  _id: string;
  product_variant_id: ProductVariant;
  adjustment_type: "increase" | "decrease";
  adjustment_quantity: number;
  created_at: string;
  updated_at: string;
}

interface StockAdjustment {
  _id: string;
  note: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
  deleted_by?: {
    _id: string;
    email: string;
    name: string;
  };
  items: AdjustmentItem[];
}

interface ViewStockAdjustmentPageProps {
  adjustment: StockAdjustment | null;
}

export default function ViewStockAdjustmentPage({
  adjustment,
}: ViewStockAdjustmentPageProps) {
  const router = useRouter();
  const [isProductsOpen, setIsProductsOpen] = useState(true);

  if (!adjustment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Stock Adjustment Not Found
          </h1>
          <Button
            onClick={() => router.push("/admin/inventory/stock-adjustment")}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-md transition-all duration-200"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Stock Adjustments
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen  ">
      <div className=" mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4">
          <div className="flex items-center gap-3 mb-4 sm:mb-0">
            <h1 className="text-2xl  font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Stock Adjustment Details
            </h1>
            {adjustment.is_deleted && (
              <Badge className="bg-red-500 text-white hover:bg-red-600">
                Deleted
              </Badge>
            )}
          </div>
        </div>

        {/* Summary Section */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 mb-6">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Adjustment Summary
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-blue-600 mt-1" />
                <div>
                  <p className="text-sm text-gray-500">Date</p>
                  <p className="text-base font-medium text-gray-900">
                    {new Date(adjustment.created_at).toLocaleDateString(
                      "en-US",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Package className="h-5 w-5 text-orange-600 mt-1" />
                <div>
                  <p className="text-sm text-gray-500">Total Items</p>
                  <p className="text-base font-medium text-gray-900">
                    {adjustment.items.length}
                  </p>
                </div>
              </div>
              {adjustment.is_deleted && adjustment.deleted_at && (
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-red-600 mt-1" />
                  <div>
                    <p className="text-sm text-gray-500">Deleted At</p>
                    <p className="text-base font-medium text-gray-900">
                      {new Date(adjustment.deleted_at).toLocaleDateString(
                        "en-US",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-500 mb-1">Note</p>
              <p className="text-base text-gray-900">
                {adjustment.note || (
                  <span className="italic text-gray-500">No note provided</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Products Section */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200">
          <div className="p-6 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-800">
              Adjusted Products
            </h2>
            <Button
              variant="ghost"
              onClick={() => setIsProductsOpen(!isProductsOpen)}
              className="text-purple-600 hover:text-purple-800"
            >
              {isProductsOpen ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </Button>
          </div>
          {isProductsOpen && (
            <div className="px-6 pb-6">
              <div className="space-y-4">
                {adjustment.items.map((item) => {
                  const productTitle =
                    typeof item.product_variant_id.product_id === "object"
                      ? item.product_variant_id.product_id.title
                      : "N/A";
                  const attributes = item.product_variant_id.attributes || [];

                  return (
                    <div
                      key={item._id}
                      className="flex flex-col sm:flex-row sm:items-start gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-all duration-200"
                    >
                      <img
                        src={
                          getFullUrl(item.product_variant_id.image_url?.[0]!) ||
                          "/productPlaceholder.png"
                        }
                        alt={item.product_variant_id.SKU}
                        className="w-16 h-16 object-cover rounded-md border border-gray-200 sm:w-20 sm:h-20"
                      />
                      <div className="flex-1 space-y-3">
                        {/* Product Title */}
                        <div>
                          <p className="text-sm text-gray-500">Product</p>
                          <p className="text-base font-medium text-gray-900">
                            {productTitle}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-500">SKU</p>
                            <p className="text-base font-medium text-gray-900">
                              {item.product_variant_id.SKU}
                            </p>
                          </div>

                          {/* Attributes */}
                          {attributes.length > 0 && (
                            <div className="sm:col-span-2">
                              <p className="text-sm text-gray-500 mb-1">
                                Attributes
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {attributes.map((attr, index) => (
                                  <Badge
                                    key={index}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {attr.attribute_id?.name}:{" "}
                                    {attr.attribute_item_id?.item_name}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          <div>
                            <p className="text-sm text-gray-500">Variation</p>
                            <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-200">
                              {item.product_variant_id.variant_type || "Simple"}
                            </Badge>
                          </div>

                          <div>
                            <p className="text-sm text-gray-500">
                              Available Stock
                            </p>
                            <p
                              className={cn(
                                "text-base font-medium",
                                item.product_variant_id.stock < 0
                                  ? "text-red-600"
                                  : "text-green-600"
                              )}
                            >
                              {item.product_variant_id.stock}{" "}
                              {item.product_variant_id.product_unit}
                            </p>
                          </div>

                          <div>
                            <p className="text-sm text-gray-500">
                              Adjustment Quantity
                            </p>
                            <p className="text-base font-medium text-blue-600">
                              {item.adjustment_quantity}{" "}
                              {item.product_variant_id.product_unit}
                            </p>
                          </div>

                          <div>
                            <p className="text-sm text-gray-500">
                              Adjustment Type
                            </p>
                            <Badge
                              className={cn(
                                item.adjustment_type === "increase"
                                  ? "bg-green-100 text-green-800 hover:bg-green-200"
                                  : "bg-red-100 text-red-800 hover:bg-red-200"
                              )}
                            >
                              {item.adjustment_type === "increase"
                                ? "Addition"
                                : "Subtraction"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
