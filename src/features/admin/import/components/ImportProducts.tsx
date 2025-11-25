"use client";

import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Download,
  Upload,
  Trash2,
  RotateCcw,
  AlertCircle,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

interface ProductRow {
  id: string;
  title: string;
  category: string;
  brand?: string;
  imageLink?: string;
  shortDescription?: string;
  description?: string;
  regularPrice?: number;
  salePrice: number;
  purchasePrice?: number;
  availableStock?: number;
  type: string;
  variableAttributes?: string;
  rackNumber?: string;
  productUnit?: string;
  unitAmount?: number;
  metaDescription?: string;
  metaTags?: string;
  isRemoved: boolean;
}

export function ImportProducts() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      toast.error("Please select a valid Excel file (.xlsx or .xls)");
      return;
    }

    setIsLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Skip header row and process data
        const rows = jsonData.slice(1) as any[][];
        const processedProducts: ProductRow[] = rows
          .filter((row) => row.length > 0 && row[0]) // Filter out empty rows
          .map((row, index) => ({
            id: `product-${index}`,
            title: row[0] || "",
            category: row[1] || "",
            brand: row[2] || "",
            imageLink: row[3] || "",
            shortDescription: row[4] || "",
            description: row[5] || "",
            regularPrice: row[6] ? parseFloat(row[6]) : undefined,
            salePrice: row[7] ? parseFloat(row[7]) : 0,
            purchasePrice: row[8] ? parseFloat(row[8]) : undefined,
            availableStock: row[9] ? parseInt(row[9]) : undefined,
            type: row[10] || "Simple",
            variableAttributes: row[11] || "",
            rackNumber: row[12] || "",
            productUnit: row[13] || "",
            unitAmount: row[14] ? parseFloat(row[14]) : undefined,
            metaDescription: row[15] || "",
            metaTags: row[16] || "",
            isRemoved: false,
          }));

        setProducts(processedProducts);
        toast.success(
          `Successfully loaded ${processedProducts.length} products`
        );
      } catch (error) {
        console.error("Error parsing Excel file:", error);
        toast.error("Failed to parse Excel file. Please check the format.");
      } finally {
        setIsLoading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const downloadExample = () => {
    const exampleData = [
      [
        "Title*",
        "Category*",
        "Brand",
        "Image Link",
        "Short Description",
        "Description",
        "Regular Price",
        "Sale Price*",
        "Purchase Price",
        "Available Stock",
        "Type*",
        "Variable Attributes",
        "Rack Number",
        "Product Unit",
        "Unit Amount",
        "Meta Description",
        "Meta Tags",
      ],
      [
        "White Cap",
        "Cap",
        "Nike",
        "https://bizmation.io/img/example.jpeg",
        "White Cap",
        "White Cap",
        200,
        149,
        100,
        50,
        "Simple",
        "",
        "A1",
        "Pcs",
        1,
        "Comfortable white cap",
        "cap,white,fashion",
      ],
      [
        "T-Shirt - Single Jersey",
        "Shirt",
        "Adidas",
        "https://example.com/tshirt.jpg",
        "T-Shirt - Single Jersey",
        "T-Shirt - Single Jersey",
        450,
        399,
        250,
        10,
        "Variable",
        "Size:L,M,S|Color:Red,Green,Blue",
        "B2",
        "Pcs",
        1,
        "Premium quality single jersey t-shirt",
        "tshirt,fashion,clothing",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(exampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "product_import_example.xlsx");
    toast.success("Example file downloaded!");
  };

  const removeRow = (id: string) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === id ? { ...product, isRemoved: true } : product
      )
    );
  };

  const undoRemove = (id: string) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === id ? { ...product, isRemoved: false } : product
      )
    );
  };

  const handleUpload = async () => {
    const validProducts = products.filter((product) => !product.isRemoved);

    if (validProducts.length === 0) {
      toast.error("No products to upload");
      return;
    }

    setIsLoading(true);

    try {
      // Prepare data for API
      const productsToImport = validProducts.map((product) => ({
        title: product.title,
        category: product.category,
        brand: product.brand || undefined,
        imageLink: product.imageLink || "",
        shortDescription: product.shortDescription || "",
        description: product.description || "",
        regularPrice: product.regularPrice || undefined,
        salePrice: product.salePrice,
        purchasePrice: product.purchasePrice || undefined,
        availableStock: product.availableStock || 0,
        type: product.type,
        variableAttributes: product.variableAttributes || "",
        rackNumber: product.rackNumber || "",
        productUnit: product.productUnit || "piece",
        unitAmount: product.unitAmount || 1,
        shippingWeight: product.unitAmount || undefined,
        metaDescription: product.metaDescription || "",
        metaTags: product.metaTags || "",
        barcode: `IMPORT-${Date.now()}-${Math.random()
          .toString(36)
          .substr(2, 9)}`,
      }));

      const response = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ products: productsToImport }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to import products");
      }

      // Show results
      const { successful, failed, skipped, total } = result.data;

      if (successful.length > 0) {
        toast.success(
          `Successfully imported ${successful.length} out of ${total} products!`
        );
      }

      if (skipped && skipped.length > 0) {
        const skippedTitles = skipped
          .map((item: any) => `• ${item.title}`)
          .join("\n");
        toast.info(
          `Skipped ${skipped.length} duplicate product(s):\n${skippedTitles}`,
          {
            duration: 6000,
          }
        );
        console.log("Skipped products (duplicates):", skipped);
      }

      if (failed.length > 0) {
        const failedDetails = failed
          .map((item: any) => `• ${item.title}: ${item.error}`)
          .join("\n");
        toast.error(
          `Failed to import ${failed.length} product(s):\n${failedDetails}`,
          {
            duration: 6000,
          }
        );
        console.error("Failed products:", failed);
      }

      // Clear products after successful import
      if (successful.length > 0) {
        setProducts([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    } catch (error: any) {
      console.error("Error importing products:", error);
      toast.error(error.message || "Failed to import products");
    } finally {
      setIsLoading(false);
    }
  };

  const activeProducts = products.filter((product) => !product.isRemoved);
  const removedProducts = products.filter((product) => product.isRemoved);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Import Products
        </CardTitle>
        <p className="text-sm text-gray-600">
          Upload an Excel file to import product data. Required fields: Title,
          Category, Sale Price, Type
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              disabled={isLoading}
            />
          </div>
          <Button
            variant="outline"
            onClick={downloadExample}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download Example
          </Button>
        </div>

        {products.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Badge variant="default">Total: {products.length}</Badge>
                <Badge variant="secondary">
                  Active: {activeProducts.length}
                </Badge>
                {removedProducts.length > 0 && (
                  <Badge variant="destructive">
                    Removed: {removedProducts.length}
                  </Badge>
                )}
              </div>
              <Button
                onClick={handleUpload}
                disabled={activeProducts.length === 0}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Upload ({activeProducts.length})
              </Button>
            </div>

            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead>Image</TableHead>
                    <TableHead>Regular Price</TableHead>
                    <TableHead>Sale Price</TableHead>
                    <TableHead>Purchase Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Variable Attributes</TableHead>
                    <TableHead className="w-24">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow
                      key={product.id}
                      className={
                        product.isRemoved ? "opacity-50 bg-red-50" : ""
                      }
                    >
                      <TableCell className="font-medium max-w-48">
                        <div className="truncate">
                          {product.title}
                          {!product.title && (
                            <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {product.category}
                        {!product.category && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell>{product.brand || "-"}</TableCell>
                      <TableCell>
                        {product.imageLink && (
                          <img
                            src={product.imageLink}
                            alt="Product"
                            className="w-10 h-10 object-cover rounded"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display =
                                "none";
                            }}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {product.regularPrice
                          ? `৳${product.regularPrice}`
                          : "-"}
                      </TableCell>
                      <TableCell className="font-medium">
                        ৳{product.salePrice}
                        {!product.salePrice && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell>
                        {product.purchasePrice
                          ? `৳${product.purchasePrice}`
                          : "-"}
                      </TableCell>
                      <TableCell>{product.availableStock || "-"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            product.type === "Variable"
                              ? "secondary"
                              : "default"
                          }
                        >
                          {product.type}
                        </Badge>
                        {!product.type && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell className="max-w-32">
                        <div className="truncate text-sm">
                          {product.variableAttributes}
                        </div>
                      </TableCell>
                      <TableCell>
                        {product.isRemoved ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => undoRemove(product.id)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRow(product.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-blue-800">Instructions:</p>
                  <ul className="list-disc list-inside mt-1 space-y-1 text-blue-700">
                    <li>Fields marked with * are required</li>
                    <li>
                      Variable Attributes format:
                      Size:L,M,S|Color:Red,Green,Blue
                    </li>
                    <li>
                      Image Link should be a valid URL to the product image
                    </li>
                    <li>Type can be "Simple" or "Variable"</li>
                    <li>Prices should be numeric values</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
