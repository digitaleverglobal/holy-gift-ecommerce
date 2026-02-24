"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ProductGrid } from "./ProductGrid";
import { SearchHeader } from "./SearchHeader";
import { SearchFilters } from "./SearchFilters";
import { Product as AdminProduct } from "@/features/admin/products/types/products.types";
import {
  getProductsForSearch,
  searchProducts,
} from "@/features/admin/products/lib/api/productService";
import LoadingComponent from "@/features/admin/pos/components/LoadingComponent";

export interface FilterState {
  categories: string[];
  priceRange: [number, number];
  type: string[];
  sortBy: "title" | "price-low" | "price-high" | "newest";
}

export function SearchResults() {
  const searchParams = useSearchParams();
  const query = searchParams?.get("q") || "";

  const [filters, setFilters] = useState<FilterState>({
    categories: [],
    priceRange: [0, 100000], // More reasonable default max price
    type: [],
    sortBy: "title",
  });

  const [allProducts, setAllProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        // Use search function if there's a query, otherwise get all products
        const response = query
          ? await searchProducts({
              query,
              limit: 100,
              status: "active",
            })
          : await getProductsForSearch({
              limit: 100,
              status: "active",
            });

        if (response.success) {
          setAllProducts(
            response.data.products.filter(
              (p: any) => p.type !== "raw-material" && p.status === "active",
            ) || [],
          );
        } else {
          setError("Failed to fetch products");
          setAllProducts([]);
        }
      } catch (error) {
        console.error("Error fetching products:", error);
        setError(
          error instanceof Error ? error.message : "Unknown error occurred",
        );
        setAllProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [query]);

  // Helper function to check if any filters are active
  const hasActiveFilters = useMemo(() => {
    const maxPrice =
      allProducts.length > 0
        ? Math.max(
            ...allProducts.map((p) => p.special_price || p.regular_price),
          )
        : 100000;

    return (
      filters.categories.length > 0 ||
      filters.priceRange[0] > 0 ||
      filters.priceRange[1] < maxPrice ||
      filters.type.length > 0
    );
  }, [filters, allProducts]);

  // Function to clear all filters
  const clearAllFilters = () => {
    const maxPrice =
      allProducts.length > 0
        ? Math.max(
            ...allProducts.map((p) => p.special_price || p.regular_price),
          )
        : 100000;

    setFilters({
      categories: [],
      priceRange: [0, maxPrice],
      type: [],
      sortBy: "title",
    });
  };

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = allProducts;

    // Filter by categories
    if (filters.categories.length > 0) {
      filtered = filtered.filter((product) => {
        const categoryId =
          typeof product.category_id === "object"
            ? product.category_id._id?.toString()
            : product.category_id?.toString();
        return categoryId && filters.categories.includes(categoryId);
      });
    }

    // Filter by type
    if (filters.type.length > 0) {
      filtered = filtered.filter((product) =>
        filters.type.includes(product.type),
      );
    }

    // Filter by price range
    filtered = filtered.filter((product) => {
      const price = product.special_price || product.regular_price;
      return price >= filters.priceRange[0] && price <= filters.priceRange[1];
    });

    // Sort products
    const sorted = [...filtered].sort((a, b) => {
      switch (filters.sortBy) {
        case "price-low":
          return (
            (a.special_price || a.regular_price) -
            (b.special_price || b.regular_price)
          );
        case "price-high":
          return (
            (b.special_price || b.regular_price) -
            (a.special_price || a.regular_price)
          );
        case "newest":
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        case "title":
        default:
          return a.title.localeCompare(b.title);
      }
    });

    return sorted;
  }, [allProducts, filters]);

  if (loading) {
    return (
      <div className="max-w-7xl   min-h-[calc(100vh-13rem)] mx-auto flex justify-center items-center px-4 sm:px-6 lg:px-8">
        <LoadingComponent />
      </div>
    );
  }

  // Debug: Show raw data if no products
  if (allProducts.length === 0 && !loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-12">
          <h3 className="text-lg font-semibold mb-2">
            {error ? "Error loading products" : "No products found"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {error
              ? error
              : `No products found${query ? ` for "${query}"` : ""}`}
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            API returned {allProducts.length} products
          </p>
          <details className="text-left max-w-2xl mx-auto">
            <summary className="cursor-pointer text-sm text-muted-foreground">
              Debug Info (Click to expand)
            </summary>
            <pre className="mt-2 p-4 bg-muted rounded text-xs overflow-auto">
              {JSON.stringify(
                {
                  allProducts: allProducts.length,
                  loading,
                  error,
                  query,
                  hasProducts: allProducts.length > 0,
                },
                null,
                2,
              )}
            </pre>
          </details>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <SearchHeader
        query={query}
        resultCount={filteredAndSortedProducts.length}
        totalCount={allProducts.length}
      />

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Mobile Filter Toggle - Hidden on desktop */}
        <div className="lg:hidden mb-0">
          <details className="group">
            <summary className="flex items-center justify-between p-4 bg-card border rounded-lg cursor-pointer hover:bg-accent/50 transition-colors">
              <span className="font-medium text-foreground">
                Filters & Sort
              </span>
              <span className="transform transition-transform group-open:rotate-180">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </span>
            </summary>
            <div className="mt-4">
              <SearchFilters
                filters={filters}
                onFiltersChange={setFilters}
                products={allProducts}
              />
            </div>
          </details>
        </div>

        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:w-72 xl:w-80 flex-shrink-0">
          <div className="sticky top-4">
            <SearchFilters
              filters={filters}
              onFiltersChange={setFilters}
              products={allProducts}
            />
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {/* Filter Summary */}
          {hasActiveFilters && (
            <div className="mb-6 p-4 bg-gradient-to-r from-primary/5 to-blue-50 rounded-lg border border-primary/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-foreground">
                  <span className="font-semibold">
                    {filteredAndSortedProducts.length} of {allProducts.length}{" "}
                    products
                  </span>
                  {filters.categories.length > 0 && (
                    <span className="text-muted-foreground ml-1">
                      in {filters.categories.length}{" "}
                      {filters.categories.length === 1
                        ? "category"
                        : "categories"}
                    </span>
                  )}
                  {filters.type.length > 0 && (
                    <span className="text-muted-foreground ml-1">
                      • {filters.type.join(", ")} products
                    </span>
                  )}
                </div>
                <button
                  onClick={clearAllFilters}
                  className="text-sm text-primary hover:text-primary/80 underline underline-offset-2 font-medium transition-colors flex-shrink-0"
                >
                  Clear all filters
                </button>
              </div>
            </div>
          )}

          <ProductGrid products={filteredAndSortedProducts} />
        </main>
      </div>
    </div>
  );
}
