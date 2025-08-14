"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Product } from "../types/product";
import { products, searchProducts } from "../lib/product-data";
import { ProductGrid } from "./product-grid";
import { SearchHeader } from "./search-header";
import { SearchFilters } from "./search-filter";

export interface FilterState {
  categories: string[];
  priceRange: [number, number];
  rating: number;
  sortBy: "name" | "price-low" | "price-high" | "rating" | "newest";
}

export function SearchResults() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";

  const [filters, setFilters] = useState<FilterState>({
    categories: [],
    priceRange: [0, 1000],
    rating: 0,
    sortBy: "name",
  });

  const [allProducts, setAllProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (query) {
      setAllProducts(searchProducts(query));
    } else {
      setAllProducts(products);
    }
  }, [query]);

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = allProducts;

    // Filter by categories
    if (filters.categories.length > 0) {
      filtered = filtered.filter((product) =>
        filters.categories.includes(product.category)
      );
    }

    // Filter by price range
    filtered = filtered.filter(
      (product) =>
        product.basePrice >= filters.priceRange[0] &&
        product.basePrice <= filters.priceRange[1]
    );

    // Filter by rating
    if (filters.rating > 0) {
      filtered = filtered.filter((product) => product.rating >= filters.rating);
    }

    // Sort products
    const sorted = [...filtered].sort((a, b) => {
      switch (filters.sortBy) {
        case "price-low":
          return a.basePrice - b.basePrice;
        case "price-high":
          return b.basePrice - a.basePrice;
        case "rating":
          return b.rating - a.rating;
        case "newest":
          return b.id.localeCompare(a.id); // Simple newest simulation
        case "name":
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return sorted;
  }, [allProducts, filters]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <SearchHeader
        query={query}
        resultCount={filteredAndSortedProducts.length}
        totalCount={allProducts.length}
      />

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 flex-shrink-0">
          <SearchFilters
            filters={filters}
            onFiltersChange={setFilters}
            products={allProducts}
          />
        </aside>

        <main className="flex-1">
          <ProductGrid products={filteredAndSortedProducts} />
        </main>
      </div>
    </div>
  );
}
