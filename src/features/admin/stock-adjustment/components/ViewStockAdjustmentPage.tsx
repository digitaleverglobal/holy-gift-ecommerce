"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Edit,
  Calendar,
  User,
  FileText,
  Trash2,
} from "lucide-react";

interface ProductVariant {
  _id: string;
  product_id: { title: string };
  SKU: string;
  stock: number;
  variant_type: string;
  variant_wise_image?: string[];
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

  if (!adjustment) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Stock Adjustment Not Found
          </h1>
          <Button onClick={() => router.push("/stock-adjustments")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Stock Adjustments
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto ">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Stock Adjustment Details
            </h1>
            {adjustment.is_deleted && (
              <Badge
                variant="destructive"
                className="bg-red-100 text-red-800 hover:bg-red-200"
              >
                Deleted
              </Badge>
            )}
          </div>
          {/* <Button
            onClick={() =>
              router.push(`/stock-adjustments/${adjustment._id}/edit`)
            }
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg"
            disabled={adjustment.is_deleted}
          >
            <Edit className="mr-2 h-4 w-4" />
            Edit Adjustment
          </Button> */}
        </div>
      </div>

      <div className="space-y-6">
        {/* Adjustment Info */}
        <Card className="border-purple-200 shadow-sm">
          <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
            <CardTitle className="text-lg text-purple-800">
              Adjustment Information
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <FileText className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Adjustment ID</p>
                  <p className="font-semibold text-gray-900">
                    {adjustment._id}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(adjustment.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <User className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Added By</p>
                  <p className="font-semibold text-gray-900">
                    {adjustment.deleted_by?.name || "Unknown"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <FileText className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Items</p>
                  <p className="font-semibold text-gray-900">
                    {adjustment.items.length}
                  </p>
                </div>
              </div>

              {adjustment.is_deleted && (
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <Trash2 className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Deleted At</p>
                    <p className="font-semibold text-gray-900">
                      {adjustment.deleted_at
                        ? new Date(adjustment.deleted_at).toLocaleDateString()
                        : "-"}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {adjustment.note && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Note</p>
                <p className="text-gray-900">{adjustment.note}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Products Table */}
        <Card className="border-purple-200 shadow-sm">
          <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
            <CardTitle className="text-lg text-purple-800">
              Adjusted Products
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold text-gray-700">
                      Name
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      Image
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      Variation
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      SKU
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      Available
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      Adjustment Qty
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      Type
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adjustment.items.map((item) => (
                    <TableRow key={item._id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="font-medium">
                          {item.product_variant_id.product_id.title}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="relative">
                          <img
                            src={
                              item.product_variant_id.variant_wise_image?.[0] ||
                              "/productPlaceholder.png"
                            }
                            alt={item.product_variant_id.product_id.title}
                            className="w-12 h-12 object-cover rounded-lg shadow-sm border-2 border-primary/20"
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="bg-gradient-to-r from-primary/10 to-primary/10 border-primary/30"
                        >
                          {item.product_variant_id.variant_type || "Simple"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <code className="px-2 py-1 bg-gray-100 rounded text-sm">
                          {item.product_variant_id.SKU.length > 10
                            ? item.product_variant_id.SKU.substring(0, 10) +
                              "..."
                            : item.product_variant_id.SKU}
                        </code>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`font-medium ${
                            item.product_variant_id.stock < 0
                              ? "text-red-600"
                              : "text-green-600"
                          }`}
                        >
                          {item.product_variant_id.stock}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-blue-600">
                          {item.adjustment_quantity}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.adjustment_type === "increase"
                              ? "default"
                              : "destructive"
                          }
                          className={
                            item.adjustment_type === "increase"
                              ? "bg-green-100 text-green-800 hover:bg-green-200"
                              : "bg-red-100 text-red-800 hover:bg-red-200"
                          }
                        >
                          {item.adjustment_type === "increase"
                            ? "Addition"
                            : "Subtraction"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
