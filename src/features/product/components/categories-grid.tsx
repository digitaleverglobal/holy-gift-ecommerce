"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { categories, getProductsByCategory } from "../lib/mock-data";

export function CategoriesGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {categories.map((category, index) => {
        const categoryProducts = getProductsByCategory(category.slug);
        const featuredProducts = categoryProducts.slice(0, 3);

        return (
          <motion.div
            key={category.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: index * 0.1 }}
          >
            <Card className="group overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300">
              <CardContent className="p-0">
                <div className="relative overflow-hidden">
                  <img
                    src={category.banners[0] || "/placeholder.svg"}
                    alt={category.title}
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <h2 className="text-2xl font-bold text-white mb-2">
                      {category.title}
                    </h2>
                    <p className="text-white/80 text-sm">
                      {category.productCount} products available
                    </p>
                  </div>
                </div>

                <div className="p-6">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-foreground mb-3">
                      Featured Products
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {featuredProducts.map((product) => (
                        <Link key={product.id} href={`/products/${product.id}`}>
                          <div className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-80 transition-opacity">
                            <img
                              src={product.images[0] || "/placeholder.svg"}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <Button asChild className="w-full group">
                    <Link href={`/categories/${category.slug}`}>
                      Shop {category.title}
                      <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
