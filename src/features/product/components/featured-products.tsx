"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Star, ShoppingCart } from "lucide-react";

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

  const formatPrice = (price: number) => {
    return `৳${price.toLocaleString()}`;
  };

  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const getBadgeForProduct = (product: Product, index: number) => {
    const discount = getDiscountPercentage(
      product.regular_price,
      product.special_price
    );
    const isNew =
      new Date(product.created_at) >
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    if (discount > 20)
      return { text: `${discount}% OFF`, variant: "secondary" as const };
    if (discount > 0) return { text: "SALE", variant: "default" as const };
    if (isNew && index < 2)
      return { text: "HOT", variant: "destructive" as const };
    if (index < 3) return { text: "BEST DEALS", variant: "default" as const };
    return null;
  };

  return (
    <section className="py-16 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Left Promotional Banner */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-gradient-to-br from-yellow-300 to-yellow-400 rounded-2xl p-6 h-full flex flex-col justify-between min-h-[500px] relative overflow-hidden"
            >
              {/* Background decorative elements */}
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-4 right-4 w-32 h-32 bg-yellow-600 rounded-full"></div>
                <div className="absolute bottom-10 left-4 w-24 h-24 bg-yellow-600 rounded-full"></div>
              </div>

              <div className="relative z-10">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  COMPUTER & ACCESSORIES
                </p>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  32% Discount
                </h2>
                <p className="text-gray-700 mb-4">
                  For all electronics products
                </p>
                <div className="mb-6">
                  <p className="text-sm text-gray-600">Offers ends in</p>
                  <p className="text-lg font-bold text-gray-800">
                    ENDS OF AUGUST
                  </p>
                </div>
              </div>

              {/* Eid Mubarak Section */}
              <div className="relative z-10 mb-6">
                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 text-center">
                  <div className="flex items-center justify-center mb-2">
                    <span className="text-2xl">🌙</span>
                    <span className="ml-2 text-lg font-bold text-gray-800">
                      ঈদ মুবারক
                    </span>
                  </div>
                  <div className="text-sm text-gray-700">
                    <p>মোটর বাইক</p>
                    <p className="font-bold">
                      ৳15 লাখ থেকে ৫ টি বাইক (গেট ৫০০ টি পণ্যের)
                    </p>
                  </div>
                </div>
              </div>

              <Button
                className="bg-green-500 hover:bg-green-600 text-white font-medium px-6 py-3 rounded-lg flex items-center gap-2 group relative z-10"
                asChild
              >
                <Link href="/products">
                  SHOP NOW
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            </motion.div>
          </div>

          {/* Right Featured Products */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              {/* Header with Category Tabs */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4 sm:mb-0">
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
                      <div
                        key={index}
                        className="bg-white rounded-lg p-4 shadow-sm"
                      >
                        <div className="aspect-square bg-gray-200 rounded-lg mb-4 animate-pulse"></div>
                        <div className="h-4 bg-gray-200 rounded mb-2 animate-pulse"></div>
                        <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                      </div>
                    ))
                  : products.map((product, index) => {
                      const badge = getBadgeForProduct(product, index);
                      const discount = getDiscountPercentage(
                        product.regular_price,
                        product.special_price
                      );

                      return (
                        <motion.div
                          key={product._id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: index * 0.1 }}
                        >
                          <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden">
                            <CardContent className="p-4">
                              {/* Product Image */}
                              <div className="relative aspect-square mb-4 overflow-hidden rounded-lg bg-gray-100">
                                <Link href={`/products/${product.slug}`}>
                                  <img
                                    src={
                                      product.images?.[0] || "/placeholder.svg"
                                    }
                                    alt={product.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                </Link>

                                {/* Badge */}
                                {badge && (
                                  <Badge
                                    variant={badge.variant}
                                    className="absolute top-2 left-2 text-xs font-bold"
                                  >
                                    {badge.text}
                                  </Badge>
                                )}

                                {/* Quick Actions */}
                                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    className="rounded-full w-8 h-8 p-0"
                                  >
                                    <ShoppingCart className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>

                              {/* Product Info */}
                              <div className="space-y-2">
                                <Link href={`/products/${product.slug}`}>
                                  <h3
                                    className="font-medium text-sm text-gray-900 hover:text-primary transition-colors overflow-hidden"
                                    style={{
                                      display: "-webkit-box",
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: "vertical",
                                      textOverflow: "ellipsis",
                                    }}
                                  >
                                    {product.title}
                                  </h3>
                                </Link>

                                {/* Rating */}
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3 h-3 ${
                                        i < 4
                                          ? "fill-yellow-400 text-yellow-400"
                                          : "text-gray-300"
                                      }`}
                                    />
                                  ))}
                                  <span className="text-xs text-gray-500 ml-1">
                                    (4.0)
                                  </span>
                                </div>

                                {/* Price */}
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-primary">
                                    {formatPrice(
                                      product.special_price ||
                                        product.regular_price
                                    )}
                                  </span>
                                  {product.special_price &&
                                    product.special_price <
                                      product.regular_price && (
                                      <span className="text-sm text-gray-500 line-through">
                                        {formatPrice(product.regular_price)}
                                      </span>
                                    )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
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
          </div>
        </div>
      </div>
    </section>
  );
}
