"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { getFullUrl } from "@/lib/uploadToCloud";

interface RelatedProductsProps {
  currentProductId: string;
  category: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  images: string[];
  rating: number;
  reviewCount: number;
  variants?: any[]; // Make variants optional
}

export function RelatedProducts({
  currentProductId,
  category,
}: RelatedProductsProps) {
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRelatedProducts = async () => {
      try {
        setLoading(true);
        // First, we need to get the category ID based on the category title using admin category API
        const categoriesResponse = await fetch("/api/admin/category");
        const categoriesResult = await categoriesResponse.json();

        if (categoriesResult.success && categoriesResult.data?.categories) {
          const targetCategory = categoriesResult.data.categories.find(
            (cat: any) => cat.title.toLowerCase() === category.toLowerCase()
          );

          if (targetCategory) {
            // Fetch products from the same category using admin products API
            const productsResponse = await fetch(
              `/api/admin/products?category_id=${targetCategory._id}&limit=8&status=active`
            );
            const productsResult = await productsResponse.json();

            if (productsResult.success && productsResult.data?.products) {
              // Transform products to match frontend expectations
              const transformedProducts = productsResult.data.products
                .filter(
                  (product: any) => product._id.toString() !== currentProductId
                )
                .slice(0, 4)
                .map((product: any) => ({
                  id: product._id.toString(),
                  name: product.title,
                  slug: product.slug,
                  basePrice: product.regular_price,
                  images: product.images || [],
                  rating: 4.5, // Default rating since it's not in the admin API
                  reviewCount: 0, // Default review count since it's not in the admin API
                  variants: product.variants || [],
                }));

              setRelatedProducts(transformedProducts);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching related products:", error);
      } finally {
        setLoading(false);
      }
    };

    if (category && currentProductId) {
      fetchRelatedProducts();
    }
  }, [category, currentProductId]);

  if (relatedProducts.length === 0) {
    return null;
  }

  return (
    <section className="py-12 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-8"
        >
          <h2 className="text-2xl lg:text-2xl font-semibold text-foreground mb-4">
            You Might Also Like
          </h2>
          <p className="text-muted-foreground">
            More great products from the same category
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {relatedProducts.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
              whileHover={{ y: -5 }}
            >
              <Card className="group overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300">
                <CardContent className="p-0">
                  <div className="relative overflow-hidden">
                    <Link href={`/products/${product.slug}`}>
                      <img
                        src={
                          getFullUrl(product.images?.[0]) || "/placeholder.svg"
                        }
                        alt={product.name}
                        className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>
                    {product.variants && product.variants.length > 1 && (
                      <Badge className="absolute top-3 left-3 bg-accent text-accent-foreground">
                        {product.variants.length} variants
                      </Badge>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center mb-2">
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.floor(product.rating)
                                ? "text-yellow-400 fill-current"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-muted-foreground ml-2">
                        ({product.reviewCount})
                      </span>
                    </div>
                    <Link href={`/products/${product.slug}`}>
                      <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-2">
                        {product.name}
                      </h3>
                    </Link>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-foreground">
                        ${product.basePrice}
                      </span>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/products/${product.slug}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
