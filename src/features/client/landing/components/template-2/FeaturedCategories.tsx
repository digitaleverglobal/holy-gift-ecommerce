"use client";

import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Package,
  Grid3x3,
  Sparkles,
  TrendingUp,
  Star,
  ChevronRight,
} from "lucide-react";
import SectionHeader from "./SectionHeader";
import { Button } from "@/components/ui/button";

// ============================================
// TYPES & INTERFACES
// ============================================

interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  fullDescription: string;
  banners: string[];
  subcategories: any[];
  productCount: number;
}

type CategoryCardVariant =
  | "default"
  | "overlay"
  | "minimal"
  | "modern"
  | "gradient";
type SectionVariant = "grid" | "carousel" | "featured" | "compact";

interface FeaturedCategoriesProps {
  variant?: SectionVariant;
  cardVariant?: CategoryCardVariant;
  maxCategories?: number;
  showViewAll?: boolean;
}

// ============================================
// CATEGORY CARD VARIANTS
// ============================================

interface CategoryCardProps {
  category: Category;
  index: number;
  variant?: CategoryCardVariant;
}

const CategoryCard = ({
  category,
  index,
  variant = "default",
}: CategoryCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  switch (variant) {
    case "overlay":
      return (
        <Link href={`/categories/${category.slug}`}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            className="group relative bg-card rounded-2xl overflow-hidden border border-border hover:shadow-2xl transition-all duration-500"
          >
            {/* Background Image */}
            <div className="relative w-full aspect-square overflow-hidden bg-muted">
              <Image
                src={category.banners[0] || "/placeholder.svg"}
                alt={category.title}
                fill
                className="object-cover group-hover:scale-110 transition-transform duration-700"
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
              />

              {/* Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

              {/* Product Count Badge */}
              {category.productCount > 0 && (
                <div className="absolute top-4 right-4 bg-primary text-primary-foreground px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">
                  {category.productCount} Products
                </div>
              )}
            </div>

            {/* Content Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">
                {category.title}
              </h3>
              {category.description && (
                <p className="text-sm text-white/80 line-clamp-2 mb-4">
                  {category.description}
                </p>
              )}

              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: isHovered ? 1 : 0, x: isHovered ? 0 : -10 }}
                className="flex items-center gap-2 text-sm font-semibold"
              >
                <span>Explore Now</span>
                <ArrowRight className="w-4 h-4" />
              </motion.div>
            </div>
          </motion.div>
        </Link>
      );

    case "minimal":
      return (
        <Link href={`/categories/${category.slug}`}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="group bg-card rounded-xl border border-border hover:border-primary/50 hover:shadow-lg transition-all duration-300 p-6"
          >
            <div className="flex flex-col items-center text-center space-y-4">
              {/* Icon Circle */}
              <div className="relative w-20 h-20 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors duration-300 flex items-center justify-center overflow-hidden">
                <Image
                  src={category.banners[0] || "/placeholder.svg"}
                  alt={category.title}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-500"
                  sizes="80px"
                />
              </div>

              {/* Title */}
              <div>
                <h3 className="text-base font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                  {category.title}
                </h3>
                {category.productCount > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {category.productCount} items
                  </p>
                )}
              </div>

              {/* Arrow Icon */}
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight className="w-5 h-5 text-primary" />
              </div>
            </div>
          </motion.div>
        </Link>
      );

    case "modern":
      return (
        <Link href={`/categories/${category.slug}`}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group relative bg-gradient-to-br from-card to-muted/30 rounded-2xl overflow-hidden border border-border hover:border-primary/50 hover:shadow-xl transition-all duration-500"
          >
            {/* Image Section */}
            <div className="relative h-48 overflow-hidden bg-muted">
              <Image
                src={category.banners[0] || "/placeholder.svg"}
                alt={category.title}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-700"
                sizes="(max-width: 768px) 50vw, 300px"
              />

              {/* Overlay Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />

              {/* Floating Badge */}
              <div className="absolute top-4 left-4 bg-primary/90 backdrop-blur-sm text-primary-foreground px-3 py-1.5 rounded-lg text-xs font-bold">
                <Star className="w-3 h-3 inline mr-1" />
                Popular
              </div>
            </div>

            {/* Content Section */}
            <div className="p-5 space-y-3">
              <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                {category.title}
              </h3>

              {category.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {category.description}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                {category.productCount > 0 && (
                  <span className="text-xs font-medium text-muted-foreground">
                    {category.productCount} Products
                  </span>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                >
                  Browse
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </motion.div>
        </Link>
      );

    case "gradient":
      return (
        <Link href={`/categories/${category.slug}`}>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="group relative rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-500"
          >
            {/* Gradient Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/70 to-primary/50 group-hover:from-primary group-hover:to-primary/80 transition-all duration-500" />

            {/* Pattern Overlay */}
            <div className="absolute inset-0 opacity-10 bg-[url('/noise.png')]" />

            {/* Content */}
            <div className="relative p-8 text-primary-foreground">
              <div className="space-y-4">
                {/* Icon */}
                <div className="w-16 h-16 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center overflow-hidden group-hover:scale-110 transition-transform duration-300">
                  <Image
                    src={category.banners[0] || "/placeholder.svg"}
                    alt={category.title}
                    width={64}
                    height={64}
                    className="object-cover"
                  />
                </div>

                {/* Title */}
                <div>
                  <h3 className="text-xl font-black mb-2">{category.title}</h3>
                  {category.description && (
                    <p className="text-sm text-primary-foreground/80 line-clamp-2">
                      {category.description}
                    </p>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-2">
                  {category.productCount > 0 && (
                    <span className="text-sm font-semibold">
                      {category.productCount}+ Items
                    </span>
                  )}
                  <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-white/30 transition-colors">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </Link>
      );

    case "default":
    default:
      return (
        <Link href={`/categories/${category.slug}`}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group bg-card rounded-xl border border-border hover:border-primary/30 hover:shadow-lg transition-all duration-300"
          >
            <div className="p-6">
              <div className="flex flex-col items-center text-center space-y-4">
                {/* Category Image */}
                <div className="relative w-32 h-32 rounded-full overflow-hidden bg-muted group-hover:scale-110 transition-transform duration-300">
                  <Image
                    src={category.banners[0] || "/placeholder.svg"}
                    alt={category.title}
                    fill
                    className="object-cover"
                    sizes="128px"
                  />
                </div>

                {/* Category Title */}
                <div>
                  <h3 className="text-base font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                    {category.title}
                  </h3>
                  {category.productCount > 0 && (
                    <p className="text-sm text-muted-foreground">
                      {category.productCount} Products
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </Link>
      );
  }
};

// ============================================
// SKELETON LOADER
// ============================================

function CategorySkeleton({
  cardVariant = "default",
}: {
  cardVariant?: CategoryCardVariant;
}) {
  const skeletonCount = 6;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
      {[...Array(skeletonCount)].map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex flex-col items-center space-y-4">
              <div className="w-32 h-32 bg-muted rounded-full" />
              <div className="space-y-2 w-full">
                <div className="h-4 bg-muted rounded w-3/4 mx-auto" />
                <div className="h-3 bg-muted rounded w-1/2 mx-auto" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export function FeaturedCategories({
  variant = "grid",
  cardVariant = "default",
  maxCategories = 6,
  showViewAll = true,
}: FeaturedCategoriesProps) {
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
              productCount: Math.floor(Math.random() * 100) + 10, // Replace with actual count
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

        // Fallback categories
        setCategories([
          {
            id: "fallback-1",
            slug: "computer-laptop",
            title: "Computer & Laptop",
            description: "Latest computers and laptops",
            fullDescription: "Discover the latest in computing technology",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 45,
          },
          {
            id: "fallback-2",
            slug: "smartphone",
            title: "SmartPhone",
            description: "Latest smartphones and devices",
            fullDescription: "Stay connected with our smartphone collection",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 89,
          },
          {
            id: "fallback-3",
            slug: "headphones",
            title: "Headphones",
            description: "Premium audio devices",
            fullDescription: "Experience superior sound quality",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 34,
          },
          {
            id: "fallback-4",
            slug: "accessories",
            title: "Accessories",
            description: "Tech accessories and gadgets",
            fullDescription: "Complete your tech setup",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 120,
          },
          {
            id: "fallback-5",
            slug: "camera-photo",
            title: "Camera & Photo",
            description: "Professional photography equipment",
            fullDescription: "Capture life's moments",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 56,
          },
          {
            id: "fallback-6",
            slug: "tv-homes",
            title: "TV & Homes",
            description: "Smart TVs and home entertainment",
            fullDescription: "Transform your home entertainment",
            banners: ["/placeholder.svg"],
            subcategories: [],
            productCount: 67,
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Shop by Category"
            subtitle="Browse Categories"
            variant="centered"
            alignment="center"
          />
          <CategorySkeleton cardVariant={cardVariant} />
        </div>
      </section>
    );
  }

  if (error && categories.length === 0) {
    return (
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center bg-destructive/10 border border-destructive/20 rounded-xl p-8">
            <Package className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-bold text-foreground mb-2">
              Failed to Load Categories
            </h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        </div>
      </section>
    );
  }

  const displayCategories = categories.slice(0, maxCategories);

  // Section Layout Variants
  switch (variant) {
    case "featured":
      return (
        <section className="py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title="Popular Categories"
              subtitle="Explore by Category"
              variant="gradient"
              alignment="center"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Featured Large Card */}
              {displayCategories[0] && (
                <div className="md:col-span-2 lg:row-span-2">
                  <CategoryCard
                    category={displayCategories[0]}
                    index={0}
                    variant="overlay"
                  />
                </div>
              )}

              {/* Smaller Cards */}
              {displayCategories.slice(1, 5).map((category, index) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  index={index + 1}
                  variant={cardVariant}
                />
              ))}
            </div>

            {showViewAll && categories.length > maxCategories && (
              <div className="text-center mt-8">
                <Button size="lg" asChild>
                  <Link href="/categories">
                    View All Categories
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </section>
      );

    case "compact":
      return (
        <section className="py-8 bg-muted/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  Categories
                </h2>
                <p className="text-sm text-muted-foreground">Quick browse</p>
              </div>
              {showViewAll && (
                <Button variant="outline" size="sm" asChild>
                  <Link href="/categories">
                    View All
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {displayCategories.map((category, index) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  index={index}
                  variant="minimal"
                />
              ))}
            </div>
          </div>
        </section>
      );

    case "carousel":
      return (
        <section className="py-12 bg-gradient-to-b from-background to-muted/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title="Browse Categories"
              subtitle="Find What You Need"
              variant="badge"
              alignment="left"
            />

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {displayCategories.map((category, index) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  index={index}
                  variant={cardVariant}
                />
              ))}
            </div>

            {showViewAll && categories.length > maxCategories && (
              <div className="flex justify-center mt-8">
                <Button variant="outline" size="lg" asChild>
                  <Link href="/categories" className="group">
                    Explore All Categories
                    <Grid3x3 className="w-4 h-4 ml-2 group-hover:rotate-90 transition-transform" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </section>
      );

    case "grid":
    default:
      return (
        <section className="py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title="Shop by Category"
              subtitle="Discover Our Collection"
              variant="centered"
              alignment="center"
            />

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {displayCategories.map((category, index) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  index={index}
                  variant={cardVariant}
                />
              ))}
            </div>

            {showViewAll && categories.length > maxCategories && (
              <div className="text-center mt-8">
                <Button size="lg" className="group" asChild>
                  <Link href="/categories">
                    View All Categories
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
              </div>
            )}

            {error && categories.length > 0 && (
              <div className="mt-6 text-center">
                <p className="text-sm text-amber-600 bg-amber-50 dark:bg-amber-900/10 inline-block px-4 py-2 rounded-lg">
                  ⚠️ Showing sample categories
                </p>
              </div>
            )}
          </div>
        </section>
      );
  }
}
