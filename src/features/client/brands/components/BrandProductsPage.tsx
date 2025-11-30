"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/Shared/ProductCard";
import { Search, SlidersHorizontal, X, Grid, List } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getFullUrl } from "@/lib/uploadToCloud";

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

interface Brand {
  _id: string;
  title: string;
  slug: string;
  translation?: string;
  short_description?: string;
  description?: string;
  image?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface BrandProductsPageProps {
  brand: Brand;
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

export function BrandProductsPage({
  brand,
  products: initialProducts,
  pagination: initialPagination,
  searchParams,
}: BrandProductsPageProps) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [minPrice, setMinPrice] = useState(searchParams.min_price || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.max_price || "");

  // Debounce effect for search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== undefined) {
        fetchProducts(1);
      }
    }, 500); // 500ms debounce delay

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const fetchProducts = async (
    page: number = 1,
    clearFilters: boolean = false
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        brand: brand._id,
        status: "active",
        page: page.toString(),
        limit: "12",
      });

      // Only add filters if not clearing
      if (!clearFilters) {
        if (searchTerm) params.set("search", searchTerm);
        if (minPrice) params.set("min_price", minPrice);
        if (maxPrice) params.set("max_price", maxPrice);
      }

      const response = await fetch(`/api/admin/products?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const transformedProducts = data.data.products
            .filter(
              (p: any) => p.type !== "raw-material" && p.status === "active"
            ) // Skip raw-material products
            .map((p: any) => ({
              id: p._id?.toString(),
              name: p.title,
              subtitle: p.subtitle,
              description: p.short_description,
              images: p.images || [],
              slug: p.slug,
              price: p.regular_price,
              originalPrice:
                p.special_price && p.special_price < p.regular_price
                  ? p.regular_price
                  : undefined,
              salePrice:
                p.special_price && p.special_price < p.regular_price
                  ? p.special_price
                  : undefined,
              category: p.category_id
                ? {
                    id: p.category_id._id?.toString(),
                    title: p.category_id.title,
                    slug: p.category_id.slug,
                  }
                : null,
              brand: p.brand
                ? { id: p.brand._id?.toString(), title: p.brand.title }
                : null,
              createdAt: p.created_at,
            }));
          setProducts(transformedProducts);
          setPagination(data.data.pagination);
        }
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePriceFilter = () => {
    fetchProducts(1);
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setMinPrice("");
    setMaxPrice("");
    fetchProducts(1, true); // Pass true to clear filters
  };

  const handlePageChange = (page: number) => {
    fetchProducts(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Transform BrandProductsPage Product to ProductCard Product format
  const transformProductForCard = (product: Product) => ({
    id: product.id,
    _id: product.id,
    title: product.name,
    slug: product.slug,
    regular_price: product.originalPrice || product.price,
    special_price: product.salePrice,
    images: product.images,
    category_id: product.category
      ? {
          _id: product.category.id,
          title: product.category.title,
          slug: product.category.slug,
        }
      : "",
    status: "active" as const,
    created_at: new Date(product.createdAt),
    is_campaigned_product: false,
  });

  return (
    <div className="h-full bg-[url('/bg1.jpg')] bg-cover bg-center bg-fixed">
      <div className="bg-white/75">
        {/* Brand Header */}
        <div className="bg-gradient-to-r from-white/90 to-white/30  text-[#333333] py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <Breadcrumbs
                items={[
                  { label: "Home", href: "/" },
                  { label: "Brands", href: "/brands" },
                  { label: brand.title, href: `/brands/${brand.slug}` },
                ]}
              />
            </div>
            <div className="flex items-center gap-6">
              {brand.image && (
                <img
                  src={getFullUrl(brand.image)}
                  alt={brand.title}
                  className="w-24 h-24 rounded-lg object-cover bg-white p-2"
                />
              )}
              <div>
                <h1 className="text-4xl font-bold mb-2">{brand.title}</h1>
                {brand.translation && (
                  <p className="text-xl opacity-90">{brand.translation}</p>
                )}
                {brand.description && (
                  <div
                    className="mt-3 text-white/90 prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: brand.description }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Filters */}
          <div className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md p-6 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min Price"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-32"
                />
                <Input
                  type="number"
                  placeholder="Max Price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-32"
                />
                <Button onClick={handlePriceFilter} variant="default">
                  <SlidersHorizontal className="h-4 w-4 mr-2" />
                  Filter
                </Button>
                {(searchTerm || minPrice || maxPrice) && (
                  <Button onClick={handleClearFilters} variant="outline">
                    <X className="h-4 w-4 mr-2" />
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Products Count and View Toggle */}
          <div className="flex  justify-between items-center mb-6">
            <div className="text-gray-700">
              {/* <span className="font-semibold">{pagination.total}</span> products
            found */}
            </div>
            <div className="flex gap-2">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("grid")}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("list")}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Products Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="h-80 bg-gray-200 rounded-lg animate-pulse"
                ></div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 bg-white/80 rounded-lg">
              <p className="text-gray-500 text-lg">
                No products found for this brand.
              </p>
            </div>
          ) : (
            <div
              className={
                viewMode === "grid"
                  ? "grid  grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
                  : "grid grid-cols-1 gap-4"
              }
            >
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={transformProductForCard(product)}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <Button
                variant="outline"
                disabled={pagination.page === 1 || loading}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                Previous
              </Button>
              <div className="flex items-center gap-2">
                {[...Array(pagination.totalPages)].map((_, i) => {
                  const pageNum = i + 1;
                  if (
                    pageNum === 1 ||
                    pageNum === pagination.totalPages ||
                    (pageNum >= pagination.page - 1 &&
                      pageNum <= pagination.page + 1)
                  ) {
                    return (
                      <Button
                        key={pageNum}
                        variant={
                          pageNum === pagination.page ? "default" : "outline"
                        }
                        onClick={() => handlePageChange(pageNum)}
                        disabled={loading}
                      >
                        {pageNum}
                      </Button>
                    );
                  } else if (
                    pageNum === pagination.page - 2 ||
                    pageNum === pagination.page + 2
                  ) {
                    return <span key={pageNum}>...</span>;
                  }
                  return null;
                })}
              </div>
              <Button
                variant="outline"
                disabled={pagination.page === pagination.totalPages || loading}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
