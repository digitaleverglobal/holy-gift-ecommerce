"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, X, Package } from "lucide-react";
import { FilterState } from "./SearchResults";
import { Product } from "../types/product";
import {
  useCategories,
  getCategoriesWithProducts,
} from "../hooks/useCategories";
import { Product as AdminProduct } from "@/features/admin/products/types/products.types";
import {
  FilterSkeleton,
  PriceRangeSkeleton,
  SortSkeleton,
} from "./FilterSkeletons";

interface SearchFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  products: AdminProduct[];
}

export function SearchFilters({
  filters,
  onFiltersChange,
  products,
}: SearchFiltersProps) {
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useCategories({
    includeProductCount: true,
  });

  const updateFilters = (updates: Partial<FilterState>) => {
    onFiltersChange({ ...filters, ...updates });
  };

  // Calculate dynamic max price from actual products
  const maxPrice =
    products.length > 0
      ? Math.max(...products.map((p) => p.special_price || p.regular_price))
      : 1000000;

  const clearFilters = () => {
    onFiltersChange({
      categories: [],
      priceRange: [0, maxPrice],
      type: [],
      sortBy: "title",
    });
  };

  const hasActiveFilters =
    filters.categories.length > 0 ||
    filters.priceRange[0] > 0 ||
    filters.priceRange[1] < maxPrice ||
    filters.type.length > 0;

  // Get categories that have products
  const availableCategories = getCategoriesWithProducts(categories);

  return (
    <div className="space-y-2 lg:space-y-4">
      {/* Active Filters */}
      {hasActiveFilters && (
        <Card className="border-border/40 gap-1 shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardHeader className="pb-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">
                Active Filters
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-7 px-2 text-xs hover:bg-destructive/10 hover:text-destructive transition-colors"
              >
                Clear All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-2">
              {filters.categories.map((categoryId) => {
                const category = categories.find(
                  (c) => c._id === categoryId || c.slug === categoryId
                );
                return (
                  <Badge
                    key={categoryId}
                    variant="secondary"
                    className="flex items-center gap-1.5 py-1 px-2.5 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 transition-colors"
                  >
                    <span className="text-xs font-medium">
                      {category?.title || categoryId}
                    </span>
                    <X
                      className="w-3 h-3 cursor-pointer hover:text-destructive transition-colors"
                      onClick={() =>
                        updateFilters({
                          categories: filters.categories.filter(
                            (c) => c !== categoryId
                          ),
                        })
                      }
                    />
                  </Badge>
                );
              })}
              {filters.type.length > 0 &&
                filters.type.map((type) => (
                  <Badge
                    key={type}
                    variant="secondary"
                    className="flex items-center gap-1.5 py-1 px-2.5 bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 transition-colors"
                  >
                    <span className="text-xs font-medium capitalize">
                      {type}
                    </span>
                    <X
                      className="w-3 h-3 cursor-pointer hover:text-destructive transition-colors"
                      onClick={() =>
                        updateFilters({
                          type: filters.type.filter((t) => t !== type),
                        })
                      }
                    />
                  </Badge>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sort */}
      {categoriesLoading ? (
        <SortSkeleton />
      ) : (
        <Card className="border-border/40 gap-1 shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold text-foreground">
              Sort By
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={filters.sortBy}
              onValueChange={(value: FilterState["sortBy"]) =>
                updateFilters({ sortBy: value })
              }
            >
              <SelectTrigger className="w-full border-border/60 focus:border-primary focus:ring-primary/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="title">Title (A-Z)</SelectItem>
                <SelectItem value="price-low">Price (Low to High)</SelectItem>
                <SelectItem value="price-high">Price (High to Low)</SelectItem>
                <SelectItem value="newest">Newest First</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {/* Categories */}
      {categoriesLoading ? (
        <FilterSkeleton />
      ) : (
        <Card className="border-border/40 gap-1 shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold text-foreground">
              Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoriesError ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 mx-auto mb-3 bg-destructive/10 rounded-full flex items-center justify-center">
                  <X className="w-6 h-6 text-destructive" />
                </div>
                <p className="text-sm text-destructive font-medium">
                  Failed to load categories
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Please try refreshing the page
                </p>
              </div>
            ) : availableCategories.length === 0 ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 mx-auto mb-3 bg-muted rounded-full flex items-center justify-center">
                  <Package className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground font-medium">
                  No categories available
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {availableCategories.map((category) => (
                  <div
                    key={category._id}
                    className="flex items-center space-x-3 group"
                  >
                    <Checkbox
                      id={category._id}
                      checked={filters.categories.includes(category._id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          updateFilters({
                            categories: [...filters.categories, category._id],
                          });
                        } else {
                          updateFilters({
                            categories: filters.categories.filter(
                              (c) => c !== category._id
                            ),
                          });
                        }
                      }}
                      className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                    <Label
                      htmlFor={category._id}
                      className="text-sm font-normal cursor-pointer flex-1 group-hover:text-primary transition-colors"
                    >
                      <span className="flex items-center gap-1 justify-between">
                        <span>{category.title}</span>
                        <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                          {category.productCount}
                        </span>
                      </span>
                    </Label>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Type */}
      <Card className="border-border/40 gap-1 shadow-sm hover:shadow-md transition-shadow duration-200">
        <CardHeader className="pb-0">
          <CardTitle className="text-sm font-semibold text-foreground">
            Product Type
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {["single", "combo"].map((type) => (
              <div key={type} className="flex items-center space-x-3 group">
                <Checkbox
                  id={`type-${type}`}
                  checked={filters.type.includes(type)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      updateFilters({
                        type: [...filters.type, type],
                      });
                    } else {
                      updateFilters({
                        type: filters.type.filter((t) => t !== type),
                      });
                    }
                  }}
                  className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <Label
                  htmlFor={`type-${type}`}
                  className="text-sm font-normal cursor-pointer capitalize group-hover:text-primary transition-colors"
                >
                  {type} Product
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Price Range */}
      {categoriesLoading ? (
        <PriceRangeSkeleton />
      ) : (
        <Card className="border-border/40 gap-2 shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold text-foreground">
              Price Range
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Slider
                value={filters.priceRange}
                onValueChange={(value) =>
                  updateFilters({ priceRange: value as [number, number] })
                }
                max={maxPrice}
                min={0}
                step={maxPrice > 10000 ? 1000 : maxPrice > 1000 ? 100 : 10}
                className="w-full [&_[data-slider-thumb]]:bg-primary [&_[data-slider-thumb]]:border-primary [&_[data-slider-track]]:bg-primary/20"
              />
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span className="font-medium">
                  ৳{filters.priceRange[0].toLocaleString()}
                </span>
                <span className="font-medium">
                  ৳{filters.priceRange[1].toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex-1">
                  <label className="block text-xs text-muted-foreground mb-1.5 font-medium">
                    Min Price
                  </label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-border/60 rounded-md text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    value={filters.priceRange[0]}
                    onChange={(e) => {
                      const value = Math.max(0, parseInt(e.target.value) || 0);
                      updateFilters({
                        priceRange: [
                          value,
                          Math.max(value, filters.priceRange[1]),
                        ],
                      });
                    }}
                    placeholder="0"
                  />
                </div>
                <span className="text-muted-foreground mt-6 font-medium">
                  –
                </span>
                <div className="flex-1">
                  <label className="block text-xs text-muted-foreground mb-1.5 font-medium">
                    Max Price
                  </label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-border/60 rounded-md text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    value={filters.priceRange[1]}
                    onChange={(e) => {
                      const value = Math.min(
                        maxPrice,
                        parseInt(e.target.value) || maxPrice
                      );
                      updateFilters({
                        priceRange: [
                          Math.min(filters.priceRange[0], value),
                          value,
                        ],
                      });
                    }}
                    placeholder={maxPrice.toString()}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
