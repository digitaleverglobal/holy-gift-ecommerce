"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "../../product/components/ProductCard";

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
  is_add_to_cart?: boolean;
}

interface Category {
  _id: string;
  title: string;
  slug: string;
  status?: string;
}

interface FeaturedCategory {
  id: string;
  name: string;
  slug: string;
}

export function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredCategories, setFeaturedCategories] = useState<
    FeaturedCategory[]
  >([{ id: "all", name: "All Products", slug: "all" }]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedProducts();
    fetchCategories();
  }, []);

  useEffect(() => {
    if (activeCategory !== "all") {
      fetchProductsByCategory(activeCategory);
    } else {
      fetchFeaturedProducts();
    }
  }, [activeCategory]);

  const fetchCategories = async () => {
    try {
      const response = await fetch("/api/admin/category?status=active");
      const result = await response.json();
      if (result.success && result.data?.categories) {
        const fetchedCategories = result.data.categories;
        setCategories(fetchedCategories);

        // Create dynamic featured categories with "All Products" first
        const dynamicFeaturedCategories: FeaturedCategory[] = [
          { id: "all", name: "All Products", slug: "all" },
        ];

        // Add fetched categories (limit to first 4 for better UI)
        fetchedCategories.slice(0, 4).forEach((category: Category) => {
          dynamicFeaturedCategories.push({
            id: category._id,
            name: category.title,
            slug: category.slug,
          });
        });

        setFeaturedCategories(dynamicFeaturedCategories);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
      // Keep default "All Products" if fetch fails
    }
  };

  const fetchFeaturedProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/products");
      const result = await response.json();
      if (result.success && result.data?.products) {
        setProducts(
          result.data.products.filter(
            (p: any) => p.type !== "raw-material" && p.status === "active",
          ),
        );
      }
    } catch (error) {
      console.error("Error fetching featured products:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProductsByCategory = async (categorySlug: string) => {
    try {
      setLoading(true);
      const category = categories.find((cat) => cat.slug === categorySlug);
      if (category) {
        const response = await fetch(
          `/api/products?status=active&limit=8&category_id=${category._id}`,
        );
        const result = await response.json();
        if (result.success && result.data?.products) {
          setProducts(
            result.data.products.filter((p: any) => p.type !== "raw-material"),
          );
        }
      } else {
        // If category not found and it's not "all", fallback to all products
        if (categorySlug !== "all") {
          fetchFeaturedProducts();
        }
      }
    } catch (error) {
      console.error("Error fetching products by category:", error);
      // Fallback to all products on error
      fetchFeaturedProducts();
    } finally {
      setLoading(false);
    }
  };

  // Don't render the section if there are no products and not loading
  if (!loading && products.length === 0) {
    return null;
  }

  return (
    <section className=" mx-auto py-6 md:py-8 bg-gradient-to-b from-yellow-50 to-yellow-100 rounded-3xl px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Header with Category Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-4 sm:mb-0">
            Featured Products
          </h2>

          <div className="flex flex-wrap gap-2">
            {featuredCategories?.map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.slug)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeCategory === category.slug
                    ? "bg-primary text-white"
                    : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6 mb-8">
          {loading ? (
            // Loading skeletons
            [...Array(8)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg p-4 shadow-sm">
                <div className="aspect-square bg-gray-200 rounded-lg mb-4 animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded mb-2 animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
              </div>
            ))
          ) : products.length > 0 ? (
            products?.map((product, index) => (
              <ProductCard
                key={product._id}
                product={{
                  ...product,
                  is_add_to_cart: product.is_add_to_cart ?? false,
                }}
                index={index}
              />
            ))
          ) : (
            // No products found message
            <div className="col-span-full flex flex-col items-center justify-center py-16">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="text-center"
              >
                <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-12 h-12 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M9 9l3-3 3 3"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Products Found
                </h3>
                <p className="text-gray-600 mb-6 max-w-md">
                  {activeCategory === "all"
                    ? "No products are currently available. Please check back later."
                    : `No products found in "${
                        featuredCategories.find(
                          (cat) => cat.slug === activeCategory,
                        )?.name || activeCategory
                      }" category.`}
                </p>
                {activeCategory !== "all" && (
                  <button
                    onClick={() => setActiveCategory("all")}
                    className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    View All Products
                  </button>
                )}
              </motion.div>
            </div>
          )}
        </div>

        {/* Browse All Products Link */}
        <div className="text-center">
          <Button variant="outline" size="lg" asChild className="group">
            <Link href="/search" className="flex items-center gap-2">
              Browse All Product
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
      </motion.div>
    </section>
  );
}
