import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import Link from "next/link";
import { IProductSummary } from "@/types/brands-client.types";
import { ShoppingBag } from "lucide-react";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProductCardProps {
  product: IProductSummary;
}

export function ProductCard({ product }: ProductCardProps) {
  const displayPrice = product.special_price || product.regular_price;
  const hasDiscount =
    product.special_price && product.special_price < product.regular_price;

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <Card className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 bg-white py-0 h-full">
        <CardContent className="p-0">
          {/* Product Image */}
          <div className="relative w-full h-48 bg-gray-50 overflow-hidden">
            {product.images && product.images.length > 0 ? (
              <Image
                src={getFullUrl(product.images[0])}
                alt={product.title}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                <ShoppingBag className="w-12 h-12 text-gray-300" />
              </div>
            )}

            {/* Sale Badge */}
            {hasDiscount && (
              <div className="absolute top-3 left-3">
                <Badge className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {Math.round(
                    ((product.regular_price - displayPrice) /
                      product.regular_price) *
                      100
                  )}
                  % Off
                </Badge>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="p-4">
            <h3 className="font-medium text-gray-900 mb-2 text-sm leading-5 line-clamp-2 group-hover:text-amber-600 transition-colors">
              {product.title}
            </h3>

            {/* Category */}
            {product.category && (
              <p className="text-xs text-gray-500 mb-3 uppercase tracking-wide font-medium">
                {product.category}
              </p>
            )}

            {/* Price */}
            <div className="flex items-center space-x-2">
              <span className="text-lg font-bold text-gray-900">
                ৳{displayPrice.toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="text-sm text-gray-400 line-through">
                  ৳{product.regular_price.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
