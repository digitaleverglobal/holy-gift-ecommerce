"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { IBrandWithProducts } from "@/types/brands-client.types";
import { BrandSection } from "./BrandSection";
import { Store, ChevronLeft, ChevronRight } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface BrandsFilterProps {
  brands: IBrandWithProducts[];
}

export function BrandsFilter({ brands }: BrandsFilterProps) {
  // Sort brands by product count (descending) then by title
  const sortedBrands = [...brands].sort((a, b) => {
    if (b.product_count !== a.product_count) {
      return b.product_count - a.product_count;
    }
    return a.title.localeCompare(b.title);
  });

  const [selectedBrandId, setSelectedBrandId] = useState<string>(
    sortedBrands.length > 0 ? sortedBrands[0].id : ""
  );

  const selectedBrand = sortedBrands.find(
    (brand) => brand.id === selectedBrandId
  );

  if (brands.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Store className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No brands available
          </h3>
          <p className="text-gray-500">
            We're working on adding more brands. Please check back soon!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Brand Filter Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">
            Browse by Brand
          </h2>
          <p className="text-sm text-gray-500">
            Select a brand to view their products and details
          </p>
        </div>

        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex space-x-3 pb-4">
            {sortedBrands.map((brand) => (
              <Button
                key={brand.id}
                variant={selectedBrandId === brand.id ? "default" : "outline"}
                className={`flex-shrink-0 h-auto p-4 transition-all duration-200 ${
                  selectedBrandId === brand.id
                    ? "bg-amber-500 hover:bg-amber-600 text-white shadow-md"
                    : "hover:bg-gray-50 border-gray-200"
                }`}
                onClick={() => setSelectedBrandId(brand.id)}
              >
                <div className="flex items-center space-x-3">
                  {/* Brand Logo */}
                  <div className=" rounded-lg bg-white border border-gray-100 flex items-center justify-center overflow-hidden">
                    {brand.image ? (
                      <Image
                        src={brand.image}
                        alt={brand.title}
                        width={32}
                        height={32}
                        className="object-cover w-10 h-10"
                      />
                    ) : (
                      <Store className="w-5 h-5 text-gray-400" />
                    )}
                  </div>

                  {/* Brand Info */}
                  <div className="text-left">
                    <div className="font-medium text-sm">{brand.title}</div>
                    <div
                      className={`text-xs ${
                        selectedBrandId === brand.id
                          ? "text-amber-100"
                          : "text-gray-500"
                      }`}
                    >
                      {brand.product_count}{" "}
                      {brand.product_count === 1 ? "product" : "products"}
                    </div>
                  </div>
                </div>
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Selected Brand Content */}
      {selectedBrand && (
        <div className="transition-all duration-300">
          <BrandSection brand={selectedBrand} />
        </div>
      )}
    </div>
  );
}
