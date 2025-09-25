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
import { Star, X } from "lucide-react";
import { FilterState } from "./SearchResults";
import { Product } from "../types/product";
import { categories } from "../lib/mock-data";

interface SearchFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  products: Product[];
}

export function SearchFilters({
  filters,
  onFiltersChange,
  products,
}: SearchFiltersProps) {
  const updateFilters = (updates: Partial<FilterState>) => {
    onFiltersChange({ ...filters, ...updates });
  };

  const clearFilters = () => {
    onFiltersChange({
      categories: [],
      priceRange: [0, 1000000], // Increased to handle prices in cents
      status: [],
      type: [],
      sortBy: "title",
    });
  };

  const hasActiveFilters =
    filters.categories.length > 0 ||
    filters.priceRange[0] > 0 ||
    filters.priceRange[1] < 1000 ||
    filters.status.length > 0 ||
    filters.type.length > 0;

  const maxPrice = Math.max(...products.map((p) => p.basePrice));

  return (
    <div className="space-y-6">
      {/* Active Filters */}
      {hasActiveFilters && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Active Filters</CardTitle>
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-2">
              {filters.categories.map((category) => (
                <Badge
                  key={category}
                  variant="secondary"
                  className="flex items-center gap-1"
                >
                  {categories.find((c) => c.slug === category)?.title ||
                    category}
                  <X
                    className="w-3 h-3 cursor-pointer"
                    onClick={() =>
                      updateFilters({
                        categories: filters.categories.filter(
                          (c) => c !== category
                        ),
                      })
                    }
                  />
                </Badge>
              ))}
              {filters.status.length > 0 &&
                filters.status.map((status) => (
                  <Badge
                    key={status}
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    {status}
                    <X
                      className="w-3 h-3 cursor-pointer"
                      onClick={() =>
                        updateFilters({
                          status: filters.status.filter((s) => s !== status),
                        })
                      }
                    />
                  </Badge>
                ))}
              {filters.type.length > 0 &&
                filters.type.map((type) => (
                  <Badge
                    key={type}
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    {type}
                    <X
                      className="w-3 h-3 cursor-pointer"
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
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Sort By</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={filters.sortBy}
            onValueChange={(value: FilterState["sortBy"]) =>
              updateFilters({ sortBy: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="title">Title (A-Z)</SelectItem>
              <SelectItem value="price-low">Price (Low to High)</SelectItem>
              <SelectItem value="price-high">Price (High to Low)</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {categories.map((category) => (
              <div key={category.id} className="flex items-center space-x-2">
                <Checkbox
                  id={category.slug}
                  checked={filters.categories.includes(category.slug)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      updateFilters({
                        categories: [...filters.categories, category.slug],
                      });
                    } else {
                      updateFilters({
                        categories: filters.categories.filter(
                          (c) => c !== category.slug
                        ),
                      });
                    }
                  }}
                />
                <Label
                  htmlFor={category.slug}
                  className="text-sm font-normal cursor-pointer"
                >
                  {category.title} ({category.productCount})
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Price Range */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Price Range</CardTitle>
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
              step={10}
              className="w-full"
            />
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>৳{filters.priceRange[0]}</span>
              <span>৳{filters.priceRange[1]}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rating - Temporarily disabled */}
      {/* <Card>
        <CardHeader>
          <CardTitle className="text-sm">Minimum Rating</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[4, 3, 2, 1].map((rating) => (
              <div key={rating} className="flex items-center space-x-2">
                <Checkbox
                  id={`rating-${rating}`}
                  checked={false}
                  onCheckedChange={(checked) => {
                    // updateFilters({ rating: checked ? rating : 0 });
                  }}
                />
                <Label
                  htmlFor={`rating-${rating}`}
                  className="flex items-center space-x-1 cursor-pointer"
                >
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < rating
                            ? "text-yellow-400 fill-current"
                            : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm">& up</span>
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card> */}
    </div>
  );
}
