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

interface Category {
  _id: string;
  title: string;
  slug: string;
}

const featuredCategories = [
  { id: "all", name: "All Product", slug: "all" },
  { id: "smart-phone", name: "Smart Phone", slug: "smart-phone" },
  { id: "laptop", name: "Laptop", slug: "laptop" },
  { id: "headphone", name: "Headphone", slug: "headphone" },
  { id: "tv", name: "TV", slug: "tv" },
];

export function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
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
      const response = await fetch("/api/admin/category");
      const result = await response.json();
      if (result.success && result.data?.categories) {
        setCategories(result.data.categories);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const fetchFeaturedProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/products");
      const result = await response.json();
      if (result.success && result.data?.products) {
        setProducts(result.data.products);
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
          `/api/admin/products?status=active&limit=8&category_id=${category._id}`
        );
        const result = await response.json();
        if (result.success && result.data?.products) {
          setProducts(result.data.products);
        }
      }
    } catch (error) {
      console.error("Error fetching products by category:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="container mx-auto py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Header with Category Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4 sm:mb-0">
            Featured Products
          </h2>

          <div className="flex flex-wrap gap-2">
            {featuredCategories.map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.slug)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeCategory === category.slug
                    ? "bg-primary text-white"
                    : "bg-white text-gray-600 hover:bg-gray-100"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {loading
            ? // Loading skeletons
              [...Array(8)].map((_, index) => (
                <div key={index} className="bg-white rounded-lg p-4 shadow-sm">
                  <div className="aspect-square bg-gray-200 rounded-lg mb-4 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded mb-2 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                </div>
              ))
            : products.map((product, index) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  index={index}
                />
              ))}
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
