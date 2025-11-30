"use client";

import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { useState, useEffect } from "react";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";

// Define the category interface based on our API response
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

const CategoryCard = ({
  category,
  index,
}: {
  category: Category;
  index: number;
}) => {
  return (
    <Link
      href={`/categories/${category.slug}`}
      className="bg-[url('/bg1.jpg')] bg-cover bg-center rounded-xl  "
    >
      <Card className="bg-gradient-to-tl from-white/60 to-white/70  border border-gray-200 hover:shadow-md transition-shadow duration-200 h-full">
        <CardContent className="p-6 text-center">
          <div className="flex flex-col items-center space-y-4">
            {/* Category Image */}
            <div className="rounded-full size-40 flex items-center justify-center overflow-hidden">
              <Image
                // src={category.banners[0] || "/placeholder.svg"}
                src={getFullUrl(category.banners[0] || "/placeholder.svg")}
                alt={category.title}
                width={64}
                height={64}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Category Title */}
            <h3 className="text-sm font-medium text-gray-900 text-center">
              {category.title}
            </h3>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export function FeaturedCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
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
          // Transform categories to match frontend expectations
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

        // Set some fallback categories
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
          {
            id: "fallback-5",
            slug: "camera-photo",
            title: "Camera & Photo",
            description: "Professional photography equipment",
            fullDescription: "Capture life's moments",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 0,
          },
          {
            id: "fallback-6",
            slug: "tv-homes",
            title: "TV & Homes",
            description: "Smart TVs and home entertainment",
            fullDescription: "Transform your home entertainment",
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
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Shop by Category
            </h2>
            <p className="text-gray-600">Loading categories...</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="w-16 h-16 bg-gray-200 rounded-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error && categories.length === 0) {
    return (
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Shop by Category
            </h2>
            <p className="text-red-500 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="pb-12 ">
      <div className=" mx-auto px-4">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Shop by Category
          </h2>
          <p className="text-gray-600">
            Discover our wide range of product categories
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.slice(0, 6).map((category, index) => (
            <CategoryCard key={category.id} category={category} index={index} />
          ))}
        </div>

        {categories.length > 6 && (
          <div className="text-center mt-6">
            <Link
              href="/categories"
              className="inline-block px-6 py-3 bg-gradient-to-b from-orange-400 to-orange-600 text-white rounded-lg transition-colors"
            >
              View All Categories
            </Link>
          </div>
        )}

        {/* Show error message if there are fallback categories */}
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
