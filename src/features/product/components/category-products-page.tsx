"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Search,
  Filter,
  Grid,
  List,
  ShoppingCart,
  Star,
  ArrowLeft,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface Product {
  id: string;
  name: string;
  subtitle?: string;
  description?: string;
  images: string[];
  slug: string;
  price: number;
  originalPrice?: number;
  salePrice?: number;
  category: {
    id: string;
    title: string;
    slug: string;
  } | null;
  brand: {
    id: string;
    title: string;
  } | null;
  createdAt: string;
}

interface Category {
  _id: string;
  title: string;
  slug: string;
  short_description?: string;
  description?: string;
  image_url?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CategoryProductsPageProps {
  category: Category;
  products: Product[];
  pagination: Pagination;
  searchParams: {
    page?: string;
    sort?: string;
    order?: string;
    min_price?: string;
    max_price?: string;
  };
}

export function CategoryProductsPage({
  category,
  products: initialProducts,
  pagination: initialPagination,
  searchParams,
}: CategoryProductsPageProps) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState(searchParams.sort || "created_at");
  const [sortOrder, setSortOrder] = useState(searchParams.order || "desc");
  const [minPrice, setMinPrice] = useState(searchParams.min_price || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.max_price || "");

  const fetchProducts = async (page: number = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        category_id: category._id,
        status: "active",
        page: page.toString(),
        limit: "12",
        sort: sortBy,
        order: sortOrder,
        ...(searchTerm && { search: searchTerm }),
        ...(minPrice && { min_price: minPrice }),
        ...(maxPrice && { max_price: maxPrice }),
      });

      const response = await fetch(`/api/admin/products?${params.toString()}`);
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Transform products to match frontend expectations
          const transformedProducts = result.data.products.map((product: any) => ({
            id: product._id.toString(),
            name: product.title,
            subtitle: product.subtitle,
            description: product.short_description,
            images: product.images || [],
            slug: product.slug,
            price: product.regular_price,
            originalPrice:
              product.special_price && product.special_price < product.regular_price
                ? product.regular_price
                : undefined,
            salePrice:
              product.special_price && product.special_price < product.regular_price
                ? product.special_price
                : undefined,
            category: product.category_id
              ? {
                  id: product.category_id._id.toString(),
                  title: product.category_id.title,
                  slug: product.category_id.slug,
                }
              : null,
            brand: product.brand
              ? {
                  id: product.brand._id.toString(),
                  title: product.brand.title,
                }
              : null,
            createdAt: product.created_at,
          }));
          
          setProducts(transformedProducts);
          setPagination(result.data.pagination);
        }
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchProducts(1);
  };

  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    fetchProducts(1);
  };

  const handleOrderChange = (newOrder: string) => {
    setSortOrder(newOrder);
    fetchProducts(1);
  };

  const handlePriceFilter = () => {
    fetchProducts(1);
  };

  const handlePageChange = (page: number) => {
    fetchProducts(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price);
  };

  const ProductCard = ({
    product,
    index,
  }: {
    product: Product;
    index: number;
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className={viewMode === "grid" ? "w-full" : "w-full"}
    >
      <Card className="group overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 py-0">
        <CardContent className="p-0">
          <div className={`${viewMode === "grid" ? "block" : "flex"}`}>
            <div
              className={`relative overflow-hidden ${
                viewMode === "grid" ? "w-full" : "w-48 flex-shrink-0"
              }`}
            >
              <img
                src={product.images[0] || "/placeholder.svg"}
                alt={product.name}
                className={`${
                  viewMode === "grid" ? "w-full h-56" : "w-full h-32"
                } object-cover transition-transform duration-300 group-hover:scale-105`}
              />
              {product.salePrice && (
                <Badge className="absolute top-2 left-2 bg-red-500 text-white">
                  Sale
                </Badge>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
            </div>

            <div className={`p-4 ${viewMode === "list" ? "flex-1" : ""}`}>
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2">
                  {product.name}
                </h3>
                <div className="flex items-center gap-1 text-yellow-500">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="text-sm text-muted-foreground">4.5</span>
                </div>
              </div>

              {product.subtitle && (
                <p className="text-sm text-muted-foreground mb-2 line-clamp-1">
                  {product.subtitle}
                </p>
              )}

              {product.description && (
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                  {product.description}
                </p>
              )}

              <div className="flex flex-col items-center justify-between">
                <div className="flex items-center gap-2">
                  {product.salePrice ? (
                    <>
                      <span className="text-lg font-bold text-primary">
                        {formatPrice(product.salePrice)}
                      </span>
                      <span className="text-sm text-muted-foreground line-through">
                        {formatPrice(product.originalPrice || product.price)}
                      </span>
                    </>
                  ) : (
                    <span className="text-lg font-bold text-foreground">
                      {formatPrice(product.price)}
                    </span>
                  )}
                </div>

                <Button
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ShoppingCart className="w-4 h-4 mr-1" />
                  Add to Cart
                </Button>
              </div>

              {product.brand && (
                <p className="text-xs text-muted-foreground mt-2">
                  by {product.brand.title}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Category Header */}
      <div className="relative bg-gradient-to-r from-primary/10 to-primary/5 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          <div className="flex flex-col md:flex-row md:items-center gap-6">
            {category.image_url && (
              <div className="w-24 h-24 rounded-lg overflow-hidden bg-white shadow-sm">
                <img
                  src={category.image_url}
                  alt={category.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2">
                {category.title}
              </h1>
              {category.short_description && (
                <p className="text-lg text-muted-foreground mb-2">
                  {category.short_description}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                {pagination.total} products available
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="border-b bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
            {/* Search */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4 items-center">
              {/* Price Filter */}
              <div className="flex gap-2 items-center">
                <Input
                  placeholder="Min price"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-24"
                  type="number"
                />
                <span className="text-muted-foreground">-</span>
                <Input
                  placeholder="Max price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-24"
                  type="number"
                />
                <Button variant="outline" size="sm" onClick={handlePriceFilter}>
                  <Filter className="w-4 h-4" />
                </Button>
              </div>

              {/* Sort */}
              <Select value={sortBy} onValueChange={handleSortChange}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at">Newest</SelectItem>
                  <SelectItem value="title">Name</SelectItem>
                  <SelectItem value="regular_price">Price</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortOrder} onValueChange={handleOrderChange}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">Ascending</SelectItem>
                  <SelectItem value="desc">Descending</SelectItem>
                </SelectContent>
              </Select>

              {/* View Mode */}
              <div className="flex border rounded-md">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className="rounded-r-none"
                >
                  <Grid className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className="rounded-l-none"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Products */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : products.length > 0 ? (
          <>
            <div
              className={`grid gap-6 ${
                viewMode === "grid"
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  : "grid-cols-1"
              }`}
            >
              {products.map((product, index) => (
                <Link key={product.id} href={`/products/${product.slug}`}>
                  <ProductCard product={product} index={index} />
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex justify-center mt-12">
                <div className="flex gap-2">
                  {Array.from(
                    { length: pagination.totalPages },
                    (_, i) => i + 1
                  ).map((page) => (
                    <Button
                      key={page}
                      variant={page === pagination.page ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(page)}
                      disabled={loading}
                    >
                      {page}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">
              No products found
            </h3>
            <p className="text-muted-foreground">
              Try adjusting your search criteria or browse other categories.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
