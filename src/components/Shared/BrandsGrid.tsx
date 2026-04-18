"use client";

import { IBrandWithProducts } from "@/types/brands-client.types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import Link from "next/link";
import { Store, Package, ArrowRight, ShoppingBag } from "lucide-react";
import { getFullUrl } from "@/lib/uploadToCloud";

interface BrandsGridProps {
  brands: IBrandWithProducts[];
}

export function BrandsGrid({ brands }: BrandsGridProps) {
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
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
      {brands.map((brand) => (
        <Link key={brand.id} href={`/brands/${brand.slug}`}>
          <Card className=" bg-[url('/bg1.jpg')] bg-cover bg-center  group hover:shadow-xl transition-all py-0 duration-300 cursor-pointer overflow-hidden h-full border-2 hover:border-amber-500 flex flex-col">
            <CardContent className="p-6 flex-1 flex flex-col bg-gradient-to-br from-white/75 to-white ">
              {/* Brand Logo */}
              <div className="relative mb-4 aspect-square rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center overflow-hidden border-2 border-gray-200 group-hover:border-amber-500 transition-colors">
                {brand.image ? (
                  <Image
                    src={getFullUrl(brand.image)}
                    alt={brand.title}
                    width={200}
                    height={200}
                    className="object-contain w-full h-full p-4 group-hover:scale-110 transition-transform duration-300"
                  />
                ) : (
                  <Store className="w-20 h-20 text-gray-300" />
                )}
                {/* Badge Overlay */}
                {brand.product_count > 0 && (
                  <Badge className="absolute top-3 right-3 bg-amber-500 hover:bg-amber-600 text-white">
                    <Package className="w-3 h-3 mr-1" />
                    {brand.product_count}
                  </Badge>
                )}
              </div>

              {/* Brand Info */}
              <div className="space-y-3 flex-1 flex flex-col">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 group-hover:text-amber-600 transition-colors line-clamp-1">
                    {brand.title}
                  </h3>
                  {brand.translation && (
                    <div
                      className="text-sm text-gray-600 line-clamp-1"
                      dangerouslySetInnerHTML={{
                        __html: brand.description || "",
                      }}
                    />
                  )}
                </div>

                {brand.description && (
                  <div
                    className="text-xs text-gray-500 line-clamp-2"
                    dangerouslySetInnerHTML={{
                      __html: brand.description.replace(/<[^>]*>/g, ""),
                    }}
                  />
                )}

                {/* View Products Button - Fixed at bottom */}
                <div className="mt-auto pt-3">
                  <Button
                    className="w-full bg-amber-500 hover:bg-amber-600 text-white group-hover:shadow-md transition-all"
                    size="sm"
                  >
                    <ShoppingBag className="w-4 h-4 mr-2" />
                    View Products
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
