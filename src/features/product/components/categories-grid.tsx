"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";

// Define the category interface based on our API response
interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  fullDescription: string;
  banners: string[];
  subcategories: any[];
  productCount: number;
  color: string;
  accent: string;
}

interface Product {
  id: string;
  name: string;
  images: string[];
  slug: string;
  price: number;
}

export function CategoriesGrid() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryProducts, setCategoryProducts] = useState<{
    [key: string]: Product[];
  }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategoriesAndProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch categories
        const categoriesResponse = await fetch("/api/categories");
        if (!categoriesResponse.ok) {
          throw new Error(`HTTP error! status: ${categoriesResponse.status}`);
        }

        const categoriesResult = await categoriesResponse.json();
        if (!categoriesResult.success || !categoriesResult.data?.categories) {
          throw new Error("Invalid categories response format");
        }

        const categoriesData = categoriesResult.data.categories;
        setCategories(categoriesData);

        // Fetch featured products for each category
        const productsPromises = categoriesData.map(
          async (category: Category) => {
            try {
              const productsResponse = await fetch(
                `/api/products?category_id=${category.id}&limit=3&status=active`
              );
              if (productsResponse.ok) {
                const productsResult = await productsResponse.json();
                if (productsResult.success && productsResult.data?.products) {
                  return {
                    categoryId: category.id,
                    products: productsResult.data.products,
                  };
                }
              }
              return {
                categoryId: category.id,
                products: [],
              };
            } catch (error) {
              console.error(
                `Error fetching products for category ${category.title}:`,
                error
              );
              return {
                categoryId: category.id,
                products: [],
              };
            }
          }
        );

        const productsResults = await Promise.all(productsPromises);
        const productsMap: { [key: string]: Product[] } = {};
        productsResults.forEach((result) => {
          productsMap[result.categoryId] = result.products;
        });
        setCategoryProducts(productsMap);
      } catch (error) {
        console.error("Failed to fetch categories and products:", error);
        setError("Failed to load categories");
      } finally {
        setLoading(false);
      }
    };

    fetchCategoriesAndProducts();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">
          Loading categories...
        </span>
      </div>
    );
  }

  if (error && categories.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">{error}</p>
        <Button
          variant="outline"
          onClick={() => window.location.reload()}
          className="mt-4"
        >
          Try Again
        </Button>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">
          No categories available at the moment.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {categories.map((category, index) => {
        const featuredProducts = categoryProducts[category.id] || [];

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
                      {featuredProducts.length > 0
                        ? featuredProducts.map((product) => (
                            <Link
                              key={product.id}
                              href={`/products/${product.slug}`}
                            >
                              <div className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-80 transition-opacity">
                                <img
                                  src={product.images[0] || "/placeholder.svg"}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            </Link>
                          ))
                        : // Placeholder for when no products are available
                          [...Array(3)].map((_, i) => (
                            <div
                              key={i}
                              className="aspect-square rounded-lg bg-muted animate-pulse"
                            />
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
