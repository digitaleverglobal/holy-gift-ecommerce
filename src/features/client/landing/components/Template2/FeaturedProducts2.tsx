"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { ProductCard2 } from "./ProductCard2";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

interface Product {
  _id: string;
  title: string;
  slug: string;
  regular_price: number;
  special_price?: number;
  images: string[];
  is_campaigned_product: boolean;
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

  if (loading) {
    return (
      <section className="container mx-auto py-6 md:py-12 px-4 bg-white">
        <div className="space-y-12">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="space-y-6">
              <div className="flex justify-between items-center">
                <div className="h-8 bg-gray-300 rounded w-48 animate-pulse"></div>
                <div className="h-10 bg-gray-300 rounded w-32 animate-pulse"></div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {[...Array(5)].map((_, prodIndex) => (
                  <div key={prodIndex} className="space-y-3">
                    <div className="bg-gray-300 aspect-square rounded-lg animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded w-2/3 animate-pulse"></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (categoriesWithProducts.length === 0) {
    return (
      <section className="container mx-auto py-6 md:py-12 px-4 bg-white">
        <div className="text-center py-16">
          <div className="w-24 h-24 mx-auto mb-6 bg-gray-200 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-gray-500"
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
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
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
    <section className="container mx-auto py-6 md:py-12 px-4 bg-white">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Main Header */}
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Shop by Category
          </h2>
          <p className="text-gray-600 text-sm md:text-base">
            Discover our curated collections and featured products
          </p>
        </div>

        {/* Categories with Products */}
        <div className="space-y-12 md:space-y-16">
          {categoriesWithProducts.map(
            ({ category, products }, sectionIndex) => (
              <motion.div
                key={category._id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: sectionIndex * 0.1 }}
                className="space-y-6"
              >
                {/* Category Header with See More Button */}
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl md:text-2xl font-bold text-gray-800">
                      {category.title}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {products.length} product
                      {products.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <Link href={`/categories/${category.slug}`}>
                    <Button
                      variant="outline"
                      className="group border-gray-400 hover:bg-gray-100 text-gray-800 hover:text-gray-800"
                    >
                      See More
                      <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </div>

                {/* Products Swiper */}
                <div className="relative">
                  <Swiper
                    modules={[Autoplay, Navigation, Pagination]}
                    spaceBetween={16}
                    slidesPerView={2}
                    autoplay={{
                      delay: 3000,
                      disableOnInteraction: false,
                      pauseOnMouseEnter: true,
                    }}
                    navigation
                    pagination={{
                      clickable: true,
                      dynamicBullets: true,
                    }}
                    loop={products.length > 4}
                    breakpoints={{
                      640: {
                        slidesPerView: 2,
                        spaceBetween: 16,
                      },
                      768: {
                        slidesPerView: 3,
                        spaceBetween: 20,
                      },
                      1024: {
                        slidesPerView: 4,
                        spaceBetween: 24,
                      },
                      1280: {
                        slidesPerView: 5,
                        spaceBetween: 24,
                      },
                    }}
                    className="products-swiper"
                  >
                    {products.map((product, index) => (
                      <SwiperSlide key={product._id}>
                        <ProductCard2 product={product} index={index} />
                      </SwiperSlide>
                    ))}
                  </Swiper>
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
            className="group border-gray-400 hover:bg-gray-100 text-gray-800 hover:text-gray-800"
          >
            <Link href="/search" className="flex items-center gap-2">
              Browse All Products
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
      </motion.div>

      <style jsx global>{`
        .products-swiper {
          padding-bottom: 40px;
        }

        .products-swiper .swiper-button-next,
        .products-swiper .swiper-button-prev {
          background: #374151;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          transition: all 0.3s ease;
        }

        .products-swiper .swiper-button-next:hover,
        .products-swiper .swiper-button-prev:hover {
          background: #4b5563;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
          transform: scale(1.05);
        }

        .products-swiper .swiper-button-next::after,
        .products-swiper .swiper-button-prev::after {
          font-size: 16px;
          color: #ffffff;
          font-weight: bold;
        }

        .products-swiper .swiper-pagination-bullet {
          background: #6b7280;
          opacity: 1;
          width: 8px;
          height: 8px;
        }

        .products-swiper .swiper-pagination-bullet-active {
          background: #3b82f6;
          width: 24px;
          border-radius: 4px;
        }

        @media (max-width: 768px) {
          .products-swiper .swiper-button-next,
          .products-swiper .swiper-button-prev {
            display: none;
          }
        }
      `}</style>
    </section>
  );
}
