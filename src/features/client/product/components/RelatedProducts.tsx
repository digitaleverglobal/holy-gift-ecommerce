"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { getFullUrl } from "@/lib/uploadToCloud";
import { ProductCard } from "./ProductCard";

interface RelatedProductsProps {
  currentProductId: string;
  category: string;
}

interface Product {
  _id: string;
  title: string;
  slug: string;
  regular_price: number;
  special_price?: number;
  is_campaigned_product: boolean;
  images: string[];
  category_id:
    | {
        _id: string;
        title: string;
        slug: string;
      }
    | string;
  status: "active" | "inactive";
  created_at: string;
}

export function RelatedProducts({
  currentProductId,
  category,
}: RelatedProductsProps) {
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  console.log("RelatedProducts component props:", {
    currentProductId,
    category,
  });

  useEffect(() => {
    const fetchRelatedProducts = async () => {
      try {
        setLoading(true);
        // First, we need to get the category ID based on the category title using admin category API
        const categoriesResponse = await fetch("/api/admin/category");
        const categoriesResult = await categoriesResponse.json();

        console.log("Fetched categories:", categoriesResult);

        if (categoriesResult.success && categoriesResult.data?.categories) {
          const targetCategory = categoriesResult.data.categories.find(
            (cat: any) => cat._id === category
          );

          console.log("Target category found:", targetCategory);

          if (targetCategory) {
            // Fetch products from the same category using admin products API
            const productsResponse = await fetch(
              `/api/products?category_id=${targetCategory._id}&limit=8&status=active`
            );
            const productsResult = await productsResponse.json();

            if (productsResult.success && productsResult.data?.products) {
              // Transform products to match frontend expectations
              const transformedProducts = productsResult.data.products
                .filter(
                  (product: any) => product._id.toString() !== currentProductId
                )
                .slice(0, 4);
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
            <ProductCard key={product._id} product={product} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
