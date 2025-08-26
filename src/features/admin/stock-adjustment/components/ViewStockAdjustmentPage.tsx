"use client";
import { useParams, useRouter } from "next/navigation";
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
import { ArrowLeft, Edit, Calendar, User, FileText } from "lucide-react";
import { mockStockAdjustments } from "../mock-data/mockStockData";

export default function ViewStockAdjustmentPage() {
  const params = useParams();
  const router = useRouter();
  const adjustmentId = params.id as string;

  const adjustment = mockStockAdjustments.find(
    (adj) => adj.id === adjustmentId
  );

  if (!adjustment) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Stock Adjustment Not Found
          </h1>
          <Button onClick={() => router.push("/stock-adjustments")}>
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
          </div>
          <Button
            onClick={() =>
              router.push(`/stock-adjustments/${adjustmentId}/edit`)
            }
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg"
          >
            <Edit className="mr-2 h-4 w-4" />
            Edit Adjustment
          </Button>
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
                  <p className="font-semibold text-gray-900">{adjustment.id}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(adjustment.date).toLocaleDateString()}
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
                    {adjustment.addedBy}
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
                    {adjustment.items}
                  </p>
                </div>
              </div>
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
                    <TableHead className="font-semibold text-gray-700">
                      Note
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adjustment.products.map((product) => (
                    <TableRow key={product.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="font-medium">{product.name}</div>
                      </TableCell>
                      <TableCell>{product.variation}</TableCell>
                      <TableCell>
                        <code className="px-2 py-1 bg-gray-100 rounded text-sm">
                          {product.sku}
                        </code>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`font-medium ${
                            product.available < 0
                              ? "text-red-600"
                              : "text-green-600"
                          }`}
                        >
                          {product.available}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-blue-600">
                          {product.adjustmentQuantity}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            product.adjustmentType === "addition"
                              ? "default"
                              : "destructive"
                          }
                          className={
                            product.adjustmentType === "addition"
                              ? "bg-green-100 text-green-800 hover:bg-green-200"
                              : "bg-red-100 text-red-800 hover:bg-red-200"
                          }
                        >
                          {product.adjustmentType === "addition"
                            ? "Addition"
                            : "Subtraction"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-gray-600">
                          {product.note || "-"}
                        </span>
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
