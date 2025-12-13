"use client";

import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getFullUrl } from "@/lib/uploadToCloud";

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  fullDescription: string;
  banners: string[];
  subcategories: any[];
  productCount: number;
}

const CategoryCard = ({ category }: { category: Category }) => {
  return (
    <Link href={`/categories/${category.slug}`} className="block group">
      <Card className="bg-white py-0 border border-gray-300 shadow-sm hover:shadow-lg transition-all duration-300 h-full overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            {/* Category Image */}
            <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 group-hover:scale-105 transition-transform duration-300">
              <Image
                src={getFullUrl(category.banners[0] || "/placeholder.svg")}
                alt={category.title}
                width={80}
                height={80}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Category Info */}
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-semibold text-gray-800 mb-1 truncate group-hover:text-blue-600 transition-colors">
                {category.title}
              </h3>
              <p
                className="text-sm text-gray-600 truncate"
                dangerouslySetInnerHTML={{
                  __html: String(category.description || "Explore products"),
                }}
              />
            </div>

            {/* Line 51 omitted */}
            <div className="flex-shrink-0">
              <div className="w-8 h-8 rounded-full bg-gray-200 group-hover:bg-blue-600 flex items-center justify-center transition-all duration-300">
                <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-white transition-colors" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export function FeaturedCategories2() {
  const [categories, setCategories] = useState<Category[]>([]);
  let [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/admin/category");

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (result.success && result.data?.categories) {
          const transformedCategories = result.data.categories.map(
            (category: any) => ({
              id: category._id.toString(),
              slug: category.slug,
              title: category.title,
              description:
                category.short_description || category.description || "",
              fullDescription: category.description || "",
              banners: category.image_url
                ? [category.image_url]
                : ["/placeholder.svg"],
              subcategories: [],
              productCount: 0,
            })
          );

          setCategories(transformedCategories);
        } else if (Array.isArray(result)) {
          setCategories(result);
        } else {
          throw new Error("Invalid response format");
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
        setError("Failed to load categories");

        // fallback
        setCategories([
          {
            id: "fallback-1",
            slug: "computer-laptop",
            title: "Computer & Laptop",
            description: "Latest computers and laptops",
            fullDescription: "Discover the latest in computing technology",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 0,
          },
          {
            id: "fallback-2",
            slug: "smartphone",
            title: "SmartPhone",
            description: "Latest smartphones and devices",
            fullDescription: "Stay connected with our smartphone collection",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 0,
          },
          {
            id: "fallback-3",
            slug: "headphones",
            title: "Headphones",
            description: "Premium audio devices",
            fullDescription: "Experience superior sound quality",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 0,
          },
          {
            id: "fallback-4",
            slug: "accessories",
            title: "Accessories",
            description: "Tech accessories and gadgets",
            fullDescription: "Complete your tech setup",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 0,
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  if (loading) {
    return (
      <section className="py-12 bg-gradient-to-b from-gray-800 to-gray-900/50 overflow-hidden">
        <div className="container mx-auto px-4 mb-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Shop by Category
          </h2>
          <p className="text-gray-600 text-sm md:text-base">
            Loading categories...
          </p>
        </div>
        <div className="flex gap-4 px-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-[320px] h-28 bg-gray-300 rounded-lg animate-pulse"
            ></div>
          ))}
        </div>
      </section>
    );
  }

  const duplicatedCategories = [...categories, ...categories];

  return (
    <section className="relative bg-white overflow-hidden rounded-lg">
      {/* Main Overlay to lighten full background */}
      <div className="absolute inset-0 bg-white/90"></div>

      {/* Smooth Side Gradients */}
      <div
        className="absolute left-0 top-0 bottom-0 w-40 
        bg-gradient-to-r from-white/95 via-white/50 to-transparent z-20"
      ></div>

      <div
        className="absolute right-0 top-0 bottom-0 w-40 
        bg-gradient-to-l from-white/95 via-white/50 to-transparent z-20"
      ></div>

      <div className="relative py-12 md:py-16">
        <div className="container mx-auto px-4 mb-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
            Shop by Category
          </h2>
          <p className="text-gray-600 text-sm md:text-base">
            Discover our wide range of product categories
          </p>
        </div>

        {/* Scrolling categories */}
        <div className="relative">
          <motion.div
            className="flex gap-5"
            animate={{
              x: [0, -(320 * categories.length + 20 * categories.length)],
            }}
            transition={{
              x: {
                repeat: Infinity,
                repeatType: "loop",
                duration: categories.length * 4,
                ease: "linear",
              },
            }}
          >
            {duplicatedCategories.map((category, index) => (
              <div
                key={`${category.id}-${index}`}
                className="flex-shrink-0 w-[320px]"
              >
                <CategoryCard category={category} />
              </div>
            ))}
          </motion.div>
        </div>

        {/* View All */}
        {categories.length > 6 && (
          <div className="text-center mt-8">
            <Link
              href="/categories"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium"
            >
              <span>View All Categories</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {error && categories.length > 0 && (
          <div className="text-center mt-6">
            <p className="text-sm text-amber-600">
              Showing sample categories while we resolve the connection issue
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
