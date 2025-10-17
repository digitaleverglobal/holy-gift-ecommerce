"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calculator, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Product,
  ProfitLossSummary,
  SelectedProduct,
} from "../types/profitLoss";
import { DateSelector } from "./DateSelector";
import { ProductSelector } from "./ProductSelector";
import { ProductTable } from "./ProductTable";
import { SummaryCard } from "./SummaryCard";
import { generatePDF } from "../pdfGenerator";

export default function DailyProfitLossPage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    []
  );
  const [marketingSpends, setMarketingSpends] = useState(0);
  const [otherExpenses, setOtherExpenses] = useState(0);
  const [summary, setSummary] = useState<ProfitLossSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  // Fetch products on component mount
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch("/api/admin/products");
      const result = await response.json();
      if (result.success) {
        setProducts(result.data.products);
      }
    } catch (error) {
      console.error("Failed to fetch products:", error);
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
        }),
      });

      const result = await response.json();
      if (result.success) {
        console.log("Calculation result:", result.data);
        setSummary(result.data);
        toast.success("Profit/Loss calculation completed successfully!");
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
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading products...</p>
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
              <CardTitle>Add Products</CardTitle>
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

        <div className="mb-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                      Choose products from the dropdown menu to add them to your
                      calculation
                    </li>
                    <li>
                      Enter the selling price and units sold for each product
                    </li>
                    <li>
                      Click "Calculate Profit/Loss" to generate the summary
                    </li>
                    <li>Download the PDF report for your records</li>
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
