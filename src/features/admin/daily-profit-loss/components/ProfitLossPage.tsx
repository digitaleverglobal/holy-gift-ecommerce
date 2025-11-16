"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calculator, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import {
  Product,
  ProfitLossSummary,
  SelectedProduct,
} from "../types/profitLoss";
import { DateSelector } from "./DateSelector";
import { ProductSelector } from "./ProductSelector";
import { ProductTable } from "./ProductTable";
import { SummaryCard } from "./SummaryCard";
import { ProfitLossHistoryTable } from "./ProfitLossHistoryTable";
import { generatePDF } from "../pdfGenerator";

export default function DailyProfitLossPage() {
  const { data: session, status } = useSession();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    []
  );
  const [marketingSpends, setMarketingSpends] = useState(0);
  const [otherExpenses, setOtherExpenses] = useState(0);
  const [returnPercentage, setReturnPercentage] = useState(0);
  const [summary, setSummary] = useState<ProfitLossSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);
  const [refreshHistory, setRefreshHistory] = useState(0);

  // Fetch products on component mount and when session is available
  useEffect(() => {
    if (status === "loading") return; // Still loading session
    if (status === "unauthenticated") {
      toast.error("Please log in to access this feature.");
      setIsLoading(false);
      return;
    }
    if (status === "authenticated") {
      fetchProducts();
    }
  }, [status]);

  const fetchProducts = async () => {
    try {
      let allVariants: any[] = [];
      let page = 1;
      let hasMorePages = true;
      const limit = 100; // API maximum

      // Fetch all pages of variants
      while (hasMorePages && page <= 10) {
        // Limit to 10 pages max (1000 variants)
        const response = await fetch(
          `/api/admin/products/variants?limit=${limit}&page=${page}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include", // Include session cookies
          }
        );

        console.log(`Response status for page ${page}:`, response.status); // Debug log

        if (!response.ok) {
          if (page === 1) {
            // If first page fails, throw error
            throw new Error(`HTTP error! status: ${response.status}`);
          } else {
            // If subsequent pages fail, just break and use what we have
            console.warn(
              `Failed to fetch page ${page}, using ${allVariants.length} variants`
            );
            break;
          }
        }

        const result = await response.json();
        console.log(`API Response for page ${page}:`, result); // Debug log

        if (result.success && result.data && result.data.variants) {
          allVariants = [...allVariants, ...result.data.variants];

          // Check if there are more pages
          const { pagination } = result.data;
          hasMorePages = pagination && pagination.page < pagination.totalPages;
          page++;

          console.log(
            `Fetched ${result.data.variants.length} variants from page ${
              page - 1
            }, total so far: ${allVariants.length}`
          );
        } else {
          console.error(`Page ${page} returned unexpected structure:`, result);
          break;
        }
      }

      console.log(`Total variants fetched: ${allVariants.length}`); // Debug log

      if (allVariants.length > 0) {
        // Transform product variants to match our Product interface
        const transformedProducts = allVariants.map((variant: any) => ({
          _id: variant._id,
          title: variant.product_id?.title
            ? `${variant.product_id.title} - ${variant.variant_type}`
            : "Unknown Product",
          SKU: variant.SKU,
          special_price: variant.special_price || variant.regular_price,
          regular_price: variant.regular_price,
          costPrice: 0, // Will be set by user in the table
          category:
            variant.product_id?.category_id?.title || "Unknown Category",
          stock: variant.stock,
          product_id: variant.product_id,
          variant_type: variant.variant_type,
        }));
        console.log("Transformed Products:", transformedProducts); // Debug log
        setProducts(transformedProducts);
        // toast.success(
        //   `Loaded ${transformedProducts.length} product variants successfully!`
        // );
      } else {
        // Fallback: try to fetch regular products if no variants are found
        console.log(
          "No variants found, trying to fetch regular products as fallback..."
        );
        const productsResponse = await fetch("/api/admin/products?limit=100", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (productsResponse.ok) {
          const productsResult = await productsResponse.json();
          if (productsResult.success && productsResult.data) {
            const transformedFallbackProducts = productsResult.data.map(
              (product: any) => ({
                _id: product._id,
                title: product.title,
                SKU: product.SKU,
                special_price: product.special_price,
                regular_price: product.regular_price,
                costPrice: 0,
                category: product.category_id?.title || "Unknown Category",
                stock: product.stock,
                product_id: product._id,
                variant_type: "default",
              })
            );
            setProducts(transformedFallbackProducts);
            console.log(
              `Fallback: Set ${transformedFallbackProducts.length} regular products`
            );
          }
        } else {
          console.error("Failed to fetch fallback products");
          toast.error("No products found. Please try again later.");
        }
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      if (session) {
        toast.error(
          "Failed to fetch product variants. Please check your authentication."
        );
      } else {
        toast.error("Please sign in to view products.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleProductSelect = (product: Product) => {
    const selectedProduct: SelectedProduct = {
      ...product,
      unitsSold: 0,
      sellingPrice: 0,
      totalRevenue: 0,
      totalCost: 0,
      profit: 0,
      // Ensure we have the correct title from product or product_id
      title: product.title || product.product_id?.title || "Unknown Product",
    };
    setSelectedProducts((prev) => [...prev, selectedProduct]);
  };

  const handleUpdateProduct = (
    productId: string,
    updates: Partial<SelectedProduct>
  ) => {
    setSelectedProducts((prev) =>
      prev.map((product) =>
        product._id === productId ? { ...product, ...updates } : product
      )
    );
  };

  const handleRemoveProduct = (productId: string) => {
    setSelectedProducts((prev) =>
      prev.filter((product) => product._id !== productId)
    );
  };

  const calculateProfitLoss = async () => {
    if (selectedProducts.length === 0) {
      toast.error("Please add at least one product to calculate");
      return;
    }

    const hasIncompleteProducts = selectedProducts.some(
      (product) => product.special_price <= 0 || product.unitsSold <= 0
    );

    if (hasIncompleteProducts) {
      toast.error(
        "Please fill in selling price and units sold for all products"
      );
      return;
    }

    setIsCalculating(true);
    try {
      const response = await fetch("/api/admin/calculate-profit-loss", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          date: selectedDate.toISOString(),
          products: selectedProducts,
          marketingSpends,
          otherExpenses,
          returnPercentage,
        }),
      });

      const result = await response.json();
      if (result.success) {
        console.log("Calculation result:", result.data);
        setSummary(result.data);
        toast.success(
          result.message ||
            "Profit/Loss calculation completed and saved successfully!"
        );
        setRefreshHistory((prev) => prev + 1); // Trigger history refresh
      } else {
        toast.error(result.message || "Failed to calculate profit/loss");
      }
    } catch (error) {
      console.error("Failed to calculate profit/loss:", error);
      toast.error("Failed to calculate. Please try again.");
    } finally {
      setIsCalculating(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!summary) {
      toast.error("No summary data available to generate PDF");
      return;
    }

    try {
      await generatePDF(summary);
      toast.success("PDF report generated successfully!");
    } catch (error) {
      console.error("Failed to generate PDF:", error);
      toast.error("Failed to generate PDF report. Please try again.");
    }
  };

  const resetCalculation = () => {
    setSelectedProducts([]);
    setSummary(null);
    setMarketingSpends(0);
    setOtherExpenses(0);
    setReturnPercentage(0);
  };

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">
            {status === "loading"
              ? "Checking authentication..."
              : "Loading product variants..."}
          </p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Authentication Required
          </h2>
          <p className="text-muted-foreground">
            Please log in to access the Daily Profit/Loss Calculator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen ">
      <div className=" mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900 ">
            Daily Profit/Loss Calculator
          </h1>
          <p className="text-muted-foreground">
            Calculate daily profit and loss by selecting products and entering
            sales data
          </p>
        </div>

        {/* Controls Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-100   ">
            <CardHeader>
              <CardTitle>Date Selection</CardTitle>
            </CardHeader>
            <CardContent>
              <DateSelector
                date={selectedDate}
                onDateChange={setSelectedDate}
              />
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-100 ">
            <CardHeader>
              <CardTitle>Add Product Variants</CardTitle>
            </CardHeader>
            <CardContent>
              <ProductSelector
                products={products}
                onProductSelect={handleProductSelect}
                selectedProductIds={selectedProducts.map((p) => p._id)}
              />
            </CardContent>
          </Card>
        </div>

        {/* Product Table */}
        <div className="mb-8">
          <ProductTable
            selectedProducts={selectedProducts}
            onUpdateProduct={handleUpdateProduct}
            onRemoveProduct={handleRemoveProduct}
          />
        </div>

        <div className="mb-8 grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Marketing Spends</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                (Optional) Enter any marketing spends for the day to include in
                the profit/loss calculation.
              </p>
              <input
                type="number"
                className="mt-2 w-full border border-gray-300 rounded-md p-2"
                placeholder="Enter marketing spends (৳)"
                value={marketingSpends}
                onChange={(e) =>
                  setMarketingSpends(parseFloat(e.target.value) || 0)
                }
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Other Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                (Optional) Enter any other expenses for the day to include in
                the profit/loss calculation.
              </p>
              <input
                type="number"
                className="mt-2 w-full border border-gray-300 rounded-md p-2"
                placeholder="Enter other expenses (৳)"
                value={otherExpenses}
                onChange={(e) =>
                  setOtherExpenses(parseFloat(e.target.value) || 0)
                }
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Return Percentage</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                (Optional) Enter return percentage to deduct from total revenue
                (e.g., 20 for 20%).
              </p>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                className="mt-2 w-full border border-gray-300 rounded-md p-2"
                placeholder="Enter return percentage (%)"
                value={returnPercentage}
                onChange={(e) =>
                  setReturnPercentage(parseFloat(e.target.value) || 0)
                }
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={calculateProfitLoss}
                disabled={isCalculating || selectedProducts.length === 0}
                className="w-full"
              >
                <Calculator className="mr-2 h-4 w-4" />
                {isCalculating ? "Calculating..." : "Calculate Profit/Loss"}
              </Button>

              <Button
                variant="outline"
                onClick={resetCalculation}
                className="w-full"
              >
                Reset
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Summary */}
        <SummaryCard
          summary={summary}
          onDownloadPDF={handleDownloadPDF}
          isCalculating={isCalculating}
        />

        {/* History Table */}
        <div className="mt-6">
          <ProfitLossHistoryTable refreshTrigger={refreshHistory} />
        </div>

        {/* Instructions */}
        {selectedProducts.length === 0 && (
          <Card className="mt-6">
            <CardContent className="p-6">
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="font-medium text-gray-900 mb-2">
                    How to use:
                  </h3>
                  <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                    <li>
                      Select the date for which you want to calculate
                      profit/loss
                    </li>
                    <li>
                      Choose product variants from the dropdown menu to add them
                      to your calculation
                    </li>
                    <li>
                      Enter the cost price and units sold for each product
                      variant
                    </li>
                    <li>
                      Click "Calculate Profit/Loss" to generate the summary
                    </li>
                    <li>Download the PDF report for your records</li>
                    <li>
                      View previously calculated reports in the history table
                      below
                    </li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
