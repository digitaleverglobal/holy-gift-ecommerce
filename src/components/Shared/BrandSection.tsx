import { Card, CardContent } from "@/components/ui/card";
import Image from "next/image";
import { IBrandWithProducts } from "@/types/brands-client.types";
import { ProductCard } from "./ProductCard";
import { Package, Store } from "lucide-react";

interface BrandSectionProps {
  brand: IBrandWithProducts;
}

export function BrandSection({ brand }: BrandSectionProps) {
  return (
    <div className="space-y-8">
      {/* Brand Header - Redesigned */}
      <div className="relative overflow-hidden rounded-xl bg-white border border-gray-200 shadow-sm">
        <div className="absolute inset-0 bg-gradient-to-r from-amber-50/50 to-orange-50/50"></div>
        <div className="relative p-8">
          <div className="flex items-start space-x-6">
            {/* Brand Logo */}
            <div className="flex-shrink-0">
              <div className=" rounded-xl bg-white shadow-md border border-gray-100 flex items-center justify-center overflow-hidden">
                {brand.image ? (
                  <Image
                    src={brand.image}
                    alt={brand.title}
                    width={64}
                    height={64}
                    className="object-cover w-20 h-20"
                  />
                ) : (
                  <Store className="w-8 h-8 text-gray-400" />
                )}
              </div>
            </div>

            {/* Brand Info */}
            <div className="flex-1 min-w-0">
              <div className="mb-3">
                <h2 className="text-2xl font-bold text-[#333333] mb-1">
                  {brand.title}
                </h2>
                {brand.translation && (
                  <p className="text-xl text-gray-600 font-medium">
                    {brand.translation}
                  </p>
                )}
              </div>

              {/* Description with HTML content support */}
              {brand.description && (
                <div
                  className="text-gray-700 leading-relaxed prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: brand.description }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Products Section */}
      {brand.products && brand.products.length > 0 ? (
        <div>
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900">
              Products by {brand.title}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {brand.products.length}{" "}
              {brand.products.length === 1 ? "product" : "products"} available
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {brand.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No products yet
            </h3>
            <p className="text-gray-500">
              {brand.title} hasn't added any products to their collection yet.
              Check back soon for updates!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
