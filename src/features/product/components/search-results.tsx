"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ProductGrid } from "./product-grid";
import { SearchHeader } from "./search-header";
import { SearchFilters } from "./search-filter";
import { Product as AdminProduct } from "@/features/admin/products/types/products.types";
import {
  getProductsForSearch,
  searchProducts,
} from "@/features/admin/products/lib/api/productService";
import { Product } from "../types/product";

export interface FilterState {
  categories: string[];
  priceRange: [number, number];
  status: string[];
  type: string[];
  sortBy: "title" | "price-low" | "price-high" | "newest";
}

export function SearchResults() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";

  const [filters, setFilters] = useState<FilterState>({
    categories: [],
    priceRange: [0, 1000000], // Increased to handle prices in cents
    status: [],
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
          setAllProducts(response.data.products || []);
        } else {
          setError("Failed to fetch products");
          setAllProducts([]);
        }
      } catch (error) {
        console.error("Error fetching products:", error);
        setError(
          error instanceof Error ? error.message : "Unknown error occurred"
        );
        setAllProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [query]);

  // Convert AdminProduct to Product for compatibility
  const convertToProduct = (adminProduct: AdminProduct): Product => {
    return {
      id: adminProduct._id,
      slug: adminProduct.slug,
      name: adminProduct.title,
      description:
        adminProduct.short_description || adminProduct.long_description || "",
      category:
        typeof adminProduct.category_id === "object"
          ? adminProduct.category_id.title
          : adminProduct.category_id,
      basePrice: adminProduct.special_price || adminProduct.regular_price,
      images: adminProduct.images,
      variants: [], // We'll need to fetch variants separately if needed
      rating: 4.5, // Default rating since it's not in AdminProduct
      reviewCount: 0, // Default review count
      tags: [], // Default empty tags
    };
  };

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = allProducts;

    // Filter by categories
    if (filters.categories.length > 0) {
      filtered = filtered.filter((product) => {
        const categoryId =
          typeof product.category_id === "object"
            ? product.category_id._id
            : product.category_id;
        return filters.categories.includes(categoryId);
      });
    }

    // Filter by status
    if (filters.status.length > 0) {
      filtered = filtered.filter((product) =>
        filters.status.includes(product.status)
      );
    }

    // Filter by type
    if (filters.type.length > 0) {
      filtered = filtered.filter((product) =>
        filters.type.includes(product.type)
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

  // Convert filtered products to the expected Product type
  const convertedProducts = filteredAndSortedProducts.map(convertToProduct);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading products...</p>
        </div>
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
                2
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
        resultCount={convertedProducts.length}
        totalCount={allProducts.length}
      />

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 flex-shrink-0">
          <SearchFilters
            filters={filters}
            onFiltersChange={setFilters}
            products={[]}
          />
        </aside>

        <main className="flex-1">
          <ProductGrid products={convertedProducts} />
        </main>
      </div>
    </div>
  );
}
