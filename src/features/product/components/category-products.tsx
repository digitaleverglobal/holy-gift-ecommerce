"use client";

import { useState, useMemo } from "react";
import { categories, getProductsByCategory } from "../lib/mock-data";
import { CategoryFilters } from "./category-filters";
import { ProductGrid } from "./product-grid";

export interface CategoryFilterState {
  priceRange: [number, number];
  rating: number;
  sortBy: "name" | "price-low" | "price-high" | "rating" | "newest";
  tags: string[];
  subcategory: string;
}

interface CategoryProductsProps {
  categorySlug: string;
  subcategoryFilter?: string;
}

export function CategoryProducts({
  categorySlug,
  subcategoryFilter,
}: CategoryProductsProps) {
  const allProducts = getProductsByCategory(categorySlug);
  const category = categories.find((c) => c.slug === categorySlug);

  const [filters, setFilters] = useState<CategoryFilterState>({
    priceRange: [0, 1000],
    rating: 0,
    sortBy: "name",
    tags: [],
    subcategory: subcategoryFilter || "",
  });

  // Get all unique tags from products in this category
  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    allProducts.forEach((product) => {
      product.tags.forEach((tag) => tags.add(tag));
    });
    return Array.from(tags).sort();
  }, [allProducts]);

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = allProducts;

    if (filters.subcategory) {
      filtered = filtered.filter(
        (product) => product.subcategory === filters.subcategory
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

    // Filter by tags
    if (filters.tags.length > 0) {
      filtered = filtered.filter((product) =>
        filters.tags.some((tag) => product.tags.includes(tag))
      );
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
          return b.id.localeCompare(a.id);
        case "name":
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return sorted;
  }, [allProducts, filters]);

  return (
    <section className="py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-64 flex-shrink-0">
            <CategoryFilters
              filters={filters}
              onFiltersChange={setFilters}
              products={allProducts}
              availableTags={availableTags}
              // subcategories={category?.subcategories || []}
            />
          </aside>

          <main className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <p className="text-muted-foreground">
                Showing {filteredAndSortedProducts.length} of{" "}
                {allProducts.length} products
                {filters.subcategory && (
                  <span className="ml-2 text-emerald-600 font-medium">
                    in{" "}
                    {
                      category?.subcategories.find(
                        (s) => s.id === filters.subcategory
                      )?.title
                    }
                  </span>
                )}
              </p>
            </div>
            <ProductGrid products={filteredAndSortedProducts} />
          </main>
        </div>
      </div>
    </section>
  );
}
