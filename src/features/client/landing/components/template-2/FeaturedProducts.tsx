"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Grid3x3,
  Layers,
  SlidersHorizontal,
  Package,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import SectionHeader from "./SectionHeader";
import { T2ProductCard } from "./T2ProductCard";

// ============================================
// TYPES & INTERFACES
// ============================================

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
  status?: string;
}

interface FeaturedCategory {
  id: string;
  name: string;
  slug: string;
  icon?: string;
}

type SectionVariant = "tabs" | "sidebar" | "split";

type ProductCardVariant = "overlay";

interface FeaturedProductsProps {
  variant?: SectionVariant;
  productCardVariant?: ProductCardVariant;
  maxProducts?: number;
  showViewAll?: boolean;
  gridColumns?: "3" | "4" | "5" | "6";
  showAddToCart?: boolean;
  showWishlist?: boolean;
  showQuickView?: boolean;
}

// ============================================
// CATEGORY FILTER VARIANTS
// ============================================

interface CategoryFilterProps {
  categories: FeaturedCategory[];
  activeCategory: string;
  onCategoryChange: (slug: string) => void;
  variant?: "tabs" | "sidebar";
}

function CategoryFilter({
  categories,
  activeCategory,
  onCategoryChange,
  variant = "tabs",
}: CategoryFilterProps) {
  if (variant === "sidebar") {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal className="w-5 h-5 text-primary" />
          <h3 className="font-bold text-foreground">Filter by Category</h3>
        </div>
        {categories.map((category, index) => (
          <motion.button
            key={category.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onCategoryChange(category.slug)}
            className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all duration-300 ${
              activeCategory === category.slug
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-card text-foreground hover:bg-muted border border-border"
            }`}
          >
            {category.name}
          </motion.button>
        ))}
      </div>
    );
  }

  // Tabs variant (default)
  return (
    <div className="inline-flex flex-wrap gap-2 bg-muted p-1.5 rounded-xl">
      {categories.map((category, index) => (
        <motion.button
          key={category.id}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          onClick={() => onCategoryChange(category.slug)}
          className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
            activeCategory === category.slug
              ? "bg-card text-foreground shadow-md"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {category.name}
        </motion.button>
      ))}
    </div>
  );
}

// ============================================
// LOADING SKELETON
// ============================================

function ProductSkeleton({
  count = 8,
  columns = "4",
}: {
  count?: number;
  columns?: string;
}) {
  const gridClass =
    {
      "3": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
      "4": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
      "5": "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
      "6": "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
    }[columns] || "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div className={`grid ${gridClass} gap-6`}>
      {[...Array(count)].map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="aspect-square bg-muted" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-muted rounded w-3/4" />
              <div className="h-4 bg-muted rounded w-1/2" />
              <div className="h-10 bg-muted rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================
// EMPTY STATE
// ============================================

function EmptyState({
  activeCategory,
  categories,
  onReset,
}: {
  activeCategory: string;
  categories: FeaturedCategory[];
  onReset: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="col-span-full flex flex-col items-center justify-center py-20"
    >
      <div className="text-center max-w-md">
        <div className="w-24 h-24 mx-auto mb-6 bg-primary/10 rounded-full flex items-center justify-center">
          <Package className="w-12 h-12 text-primary" />
        </div>
        <h3 className="text-2xl font-bold text-foreground mb-3">
          No Products Found
        </h3>
        <p className="text-muted-foreground mb-6">
          {activeCategory === "all"
            ? "No products are currently available. Please check back later."
            : `No products found in "${
                categories.find((cat) => cat.slug === activeCategory)?.name ||
                activeCategory
              }" category.`}
        </p>
        {activeCategory !== "all" && (
          <Button onClick={onReset} size="lg" className="group">
            View All Products
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        )}
      </div>
    </motion.div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export function FeaturedProducts({
  variant = "tabs",
  productCardVariant = "overlay",
  maxProducts = 8,
  showViewAll = true,
  gridColumns = "4",
  showAddToCart = true,
  showWishlist = true,
  showQuickView = true,
}: FeaturedProductsProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredCategories, setFeaturedCategories] = useState<
    FeaturedCategory[]
  >([{ id: "all", name: "All Products", slug: "all" }]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);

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

        const dynamicFeaturedCategories: FeaturedCategory[] = [
          { id: "all", name: "All Products", slug: "all" },
        ];

        fetchedCategories.slice(0, 5).forEach((category: Category) => {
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
    }
  };

  const fetchFeaturedProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/products?limit=${maxProducts}`);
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
          `/api/admin/products?status=active&limit=${maxProducts}&category_id=${category._id}`
        );
        const result = await response.json();
        if (result.success && result.data?.products) {
          setProducts(result.data.products);
        }
      } else {
        if (categorySlug !== "all") {
          fetchFeaturedProducts();
        }
      }
    } catch (error) {
      console.error("Error fetching products by category:", error);
      fetchFeaturedProducts();
    } finally {
      setLoading(false);
    }
  };

  const scroll = (
    ref: React.RefObject<HTMLDivElement>,
    direction: "left" | "right"
  ) => {
    if (ref.current) {
      const scrollAmount = 400;
      const newScrollLeft =
        direction === "left"
          ? ref.current.scrollLeft - scrollAmount
          : ref.current.scrollLeft + scrollAmount;

      ref.current.scrollTo({
        left: newScrollLeft,
        behavior: "smooth",
      });
    }
  };

  const gridClass =
    {
      "3": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
      "4": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
      "5": "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
      "6": "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
    }[gridColumns] || "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  // ============================================
  // SPLIT LAYOUT WITH SLIDER
  // ============================================
  if (variant === "split") {
    const hasMultipleProducts = products.length > 2;
    const leftProducts = hasMultipleProducts ? products : products.slice(0, 1);
    const rightProducts = hasMultipleProducts ? products : products.slice(1);

    return (
      <section className="py-12 bg-gradient-to-br from-background via-muted/20 to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
            <SectionHeader
              title="Featured Products"
              subtitle="Handpicked Collections"
              variant="badge"
              alignment="left"
            />
            <CategoryFilter
              categories={featuredCategories}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              variant="tabs"
            />
          </div>

          {loading ? (
            <ProductSkeleton count={maxProducts} columns={gridColumns} />
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column with Slider */}
                <div>
                  {hasMultipleProducts ? (
                    <div className="relative">
                      <div
                        ref={leftScrollRef}
                        className="flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide scroll-smooth"
                      >
                        {leftProducts.map((product, index) => (
                          <motion.div
                            key={product._id}
                            initial={{ opacity: 0, x: -50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="min-w-full snap-start"
                          >
                            <T2ProductCard
                              variant={productCardVariant}
                              showAddToCart={showAddToCart}
                              showWishlist={showWishlist}
                              showQuickView={showQuickView}
                              product={product}
                              index={index}
                            />
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    leftProducts.map((product, index) => (
                      <motion.div
                        key={product._id}
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                      >
                        <T2ProductCard
                          variant={productCardVariant}
                          showAddToCart={showAddToCart}
                          showWishlist={showWishlist}
                          showQuickView={showQuickView}
                          product={product}
                          index={index}
                        />
                      </motion.div>
                    ))
                  )}
                </div>

                {/* Right Column with Slider */}
                <div>
                  {hasMultipleProducts ? (
                    <div className="relative">
                      <div
                        ref={rightScrollRef}
                        className="flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide scroll-smooth"
                      >
                        {rightProducts.map((product, index) => (
                          <motion.div
                            key={product._id}
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="min-w-full snap-start"
                          >
                            <T2ProductCard
                              variant={productCardVariant}
                              showAddToCart={showAddToCart}
                              showWishlist={showWishlist}
                              showQuickView={showQuickView}
                              product={product}
                              index={index + leftProducts.length}
                            />
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    rightProducts.map((product, index) => (
                      <motion.div
                        key={product._id}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                      >
                        <T2ProductCard
                          variant={productCardVariant}
                          showAddToCart={showAddToCart}
                          showWishlist={showWishlist}
                          showQuickView={showQuickView}
                          product={product}
                          index={index}
                        />
                      </motion.div>
                    ))
                  )}
                </div>
              </div>

              {showViewAll && (
                <div className="text-center mt-10">
                  <Button size="lg" asChild className="group">
                    <Link href="/search">
                      Browse All Products
                      <TrendingUp className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              activeCategory={activeCategory}
              categories={featuredCategories}
              onReset={() => setActiveCategory("all")}
            />
          )}
        </div>
      </section>
    );
  }

  // ============================================
  // SIDEBAR LAYOUT
  // ============================================
  if (variant === "sidebar") {
    return (
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Featured Products"
            subtitle="Discover Our Best Sellers"
            variant="centered"
            alignment="center"
          />

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar Filters */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 bg-card border border-border rounded-xl p-6">
                <CategoryFilter
                  categories={featuredCategories}
                  activeCategory={activeCategory}
                  onCategoryChange={setActiveCategory}
                  variant="sidebar"
                />
              </div>
            </div>

            {/* Products Grid */}
            <div className="lg:col-span-3">
              {loading ? (
                <ProductSkeleton count={maxProducts} columns="3" />
              ) : products.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {products.map((product, index) => (
                      <motion.div
                        key={product._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <T2ProductCard
                          variant={productCardVariant}
                          showAddToCart={showAddToCart}
                          showWishlist={showWishlist}
                          showQuickView={showQuickView}
                          product={product}
                          index={index}
                        />
                      </motion.div>
                    ))}
                  </div>

                  {showViewAll && (
                    <div className="text-center">
                      <Button size="lg" asChild className="group">
                        <Link href="/search">
                          Browse All Products
                          <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  activeCategory={activeCategory}
                  categories={featuredCategories}
                  onReset={() => setActiveCategory("all")}
                />
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ============================================
  // TABS LAYOUT (DEFAULT)
  // ============================================
  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Header with Category Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
            <SectionHeader
              title="Featured Products"
              subtitle="Top Picks for You"
              variant="badge"
              alignment="left"
            />

            <CategoryFilter
              categories={featuredCategories}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              variant="tabs"
            />
          </div>

          {/* Active Category Info */}
          <AnimatePresence mode="wait">
            {activeCategory !== "all" && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 flex items-center gap-3"
              >
                <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-lg text-sm font-semibold">
                  <Layers className="w-4 h-4" />
                  <span>
                    Showing {products.length} products in "
                    {
                      featuredCategories.find((c) => c.slug === activeCategory)
                        ?.name
                    }
                    "
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveCategory("all")}
                >
                  Clear Filter
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Products Grid */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {loading ? (
                <ProductSkeleton count={maxProducts} columns={gridColumns} />
              ) : products.length > 0 ? (
                <>
                  <div className={`grid ${gridClass} gap-6 mb-10`}>
                    {products.map((product, index) => (
                      <motion.div
                        key={product._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <T2ProductCard
                          variant={productCardVariant}
                          showAddToCart={showAddToCart}
                          showWishlist={showWishlist}
                          showQuickView={showQuickView}
                          product={product}
                          index={index}
                        />
                      </motion.div>
                    ))}
                  </div>

                  {/* View All Button */}
                  {showViewAll && (
                    <div className="text-center">
                      <Button size="lg" className="group" asChild>
                        <Link
                          href="/search"
                          className="inline-flex items-center gap-2"
                        >
                          <Grid3x3 className="w-4 h-4" />
                          Browse All Products
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  activeCategory={activeCategory}
                  categories={featuredCategories}
                  onReset={() => setActiveCategory("all")}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
