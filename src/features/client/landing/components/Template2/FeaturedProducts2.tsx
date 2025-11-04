"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard2 } from "./ProductCard2";
import Image from "next/image";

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
  subtitle?: string;
  short_description?: string;
  type?: string;
}

interface Category {
  _id: string;
  title: string;
  slug: string;
  status?: string;
  image_url?: string;
  description?: string;
  productCount?: number;
}

export function FeaturedProducts2() {
  const [categoriesWithProducts, setCategoriesWithProducts] = useState<
    Array<{ category: Category; products: Product[] }>
  >([]);
  const [loading, setLoading] = useState(true);
  const scrollRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    fetchCategoriesWithProducts();
  }, []);

  const fetchCategoriesWithProducts = async () => {
    try {
      setLoading(true);

      const categoriesResponse = await fetch(
        "/api/admin/category?status=active"
      );
      const categoriesResult = await categoriesResponse.json();

      if (categoriesResult.success && categoriesResult.data?.categories) {
        const categories = categoriesResult.data.categories;
        const categoriesWithProductsData = [];

        for (const category of categories) {
          try {
            const productsResponse = await fetch(
              `/api/admin/products?status=active&category_id=${category._id}`
            );
            const productsResult = await productsResponse.json();

            if (
              productsResult.success &&
              productsResult.data?.products?.length > 0
            ) {
              categoriesWithProductsData.push({
                category,
                products: productsResult.data.products,
              });
            }
          } catch (error) {
            console.error(
              `Error fetching products for category ${category.title}:`,
              error
            );
          }
        }

        setCategoriesWithProducts(categoriesWithProductsData);
      }
    } catch (error) {
      console.error("Error fetching categories with products:", error);
    } finally {
      setLoading(false);
    }
  };

  const scrollLeft = (categoryId: string) => {
    const scrollRef = scrollRefs.current[categoryId];
    if (scrollRef) {
      scrollRef.scrollBy({ left: -320, behavior: "smooth" });
    }
  };

  const scrollRight = (categoryId: string) => {
    const scrollRef = scrollRefs.current[categoryId];
    if (scrollRef) {
      scrollRef.scrollBy({ left: 320, behavior: "smooth" });
    }
  };

  if (loading) {
    return (
      <section className="container mx-auto py-6 md:py-12 px-4">
        <div className="space-y-8">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="space-y-4">
              <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
                <div className="w-full lg:w-64 h-80 bg-gray-200 rounded-lg animate-pulse flex-shrink-0"></div>
                <div className="flex-1 flex gap-4 overflow-hidden">
                  {[...Array(3)].map((_, prodIndex) => (
                    <div key={prodIndex} className="flex-shrink-0 w-64">
                      <div className="bg-gray-200 aspect-square rounded-lg mb-3 animate-pulse"></div>
                      <div className="h-4 bg-gray-200 rounded mb-2 animate-pulse"></div>
                      <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (categoriesWithProducts.length === 0) {
    return (
      <section className="container mx-auto py-6 md:py-12 px-4">
        <div className="text-center py-16">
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
            No Products Available
          </h3>
          <p className="text-gray-600">
            No categories with products are currently available.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="container mx-auto py-6 md:py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Header */}
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
            Shop by Category
          </h2>
          <p className="text-gray-600 text-sm md:text-base">
            Discover our curated collections and featured products
          </p>
        </div>

        {/* Categories with Products */}
        <div className="space-y-8 md:space-y-12">
          {categoriesWithProducts.map(
            ({ category, products }, sectionIndex) => (
              <motion.div
                key={category._id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: sectionIndex * 0.1 }}
                className="space-y-4"
              >
                {/* Mobile Layout - Stack */}
                <div className="flex flex-col lg:hidden gap-4">
                  {/* Category Card - Mobile */}
                  <Card className="overflow-hidden border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-300 bg-white">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                          <Image
                            src={category.image_url || "/placeholder.svg"}
                            alt={category.title}
                            className="w-full h-full object-cover"
                            width={64}
                            height={64}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-base text-gray-900 truncate">
                            {category.title}
                          </h3>
                          <p className="text-xs text-gray-500">
                            {products.length} product
                            {products.length !== 1 ? "s" : ""}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => scrollLeft(category._id)}
                            className="w-8 h-8 p-0 rounded-full"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => scrollRight(category._id)}
                            className="w-8 h-8 p-0 rounded-full"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Products - Mobile */}
                  <div className="relative">
                    <div
                      ref={(el) => {
                        scrollRefs.current[category._id] = el;
                      }}
                      className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory"
                      style={{
                        scrollbarWidth: "none",
                        msOverflowStyle: "none",
                      }}
                    >
                      {products.map((product, index) => (
                        <div
                          key={product._id}
                          className="flex-shrink-0 w-48 snap-start"
                        >
                          <ProductCard2 product={product} index={index} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Desktop Layout - Side by Side */}
                <div className="hidden lg:flex gap-6 items-stretch">
                  {/* Category Card - Desktop */}
                  <div className="w-64 flex-shrink-0 ">
                    <Card className="overflow-hidden bg-[url('/bg2.jpg')] bg-no-repeat bg-cover py-0 border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-300 h-full">
                      <CardContent className="p-6 flex flex-col h-full bg-white/90 ">
                        <div className="flex flex-col items-center text-center space-y-4 flex-1">
                          {/* Navigation Arrows - Top Right */}
                          <div className="w-full flex justify-end mb-2">
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => scrollLeft(category._id)}
                                className="w-8 h-8 p-0 rounded-full hover:bg-gray-100"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => scrollRight(category._id)}
                                className="w-8 h-8 p-0 rounded-full hover:bg-gray-100"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          {/* Category Image */}
                          <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-gray-100">
                            <Image
                              src={category.image_url || "/placeholder.svg"}
                              alt={category.title}
                              className="w-full h-full object-cover"
                              width={128}
                              height={128}
                            />
                          </div>

                          {/* Category Info */}
                          <div className="flex-1 flex flex-col justify-center">
                            <h3 className="font-bold text-xl text-gray-900 mb-2">
                              {category.title}
                            </h3>
                            <p className="text-sm text-gray-500 mb-4">
                              {products.length} product
                              {products.length !== 1 ? "s" : ""}
                            </p>

                            {/* View All Button */}
                            <Link
                              href={`/categories/${category.slug}`}
                              className="inline-flex items-center justify-center gap-2 text-sm text-gray-900 hover:text-gray-700 font-medium transition-colors px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                              View All
                              <ArrowRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Products Section - Scrollable Desktop */}
                  <div className="flex-1 min-w-0">
                    <div
                      ref={(el) => {
                        scrollRefs.current[category._id] = el;
                      }}
                      className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory"
                      style={{
                        scrollbarWidth: "none",
                        msOverflowStyle: "none",
                      }}
                    >
                      {products.map((product, index) => (
                        <div
                          key={product._id}
                          className="flex-shrink-0 w-64 snap-start"
                        >
                          <ProductCard2 product={product} index={index} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          )}
        </div>

        {/* Browse All Products Link */}
        <div className="text-center mt-12 md:mt-16">
          <Button
            variant="outline"
            size="lg"
            asChild
            className="group border-gray-300 hover:bg-gray-50"
          >
            <Link href="/search" className="flex items-center gap-2">
              Browse All Products
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
      </motion.div>

      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
