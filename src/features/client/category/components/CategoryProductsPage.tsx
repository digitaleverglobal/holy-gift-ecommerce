"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Grid,
  List,
  ArrowLeft,
  X,
  ArrowUpDown,
} from "lucide-react";
import { ProductCard } from "../../product/components/ProductCard";
import { useRouter } from "next/navigation";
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
  is_add_to_cart?: boolean;
}

interface Category {
  _id: string;
  title: string;
  slug: string;
  short_description?: string;
  description?: string;
  image_url?: string;
  // Hero banner for this page
  banner_image?: string | null;
  banner_title?: string | null;
  banner_subtitle?: string | null;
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
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [pagination, setPagination] = useState(initialPagination);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [minPrice, setMinPrice] = useState(searchParams.min_price || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.max_price || "");
  const [sortBy, setSortBy] = useState("price");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [unsortedProducts, setUnsortedProducts] = useState<Product[]>(initialProducts);

  // Helper function to get the display price of a product (what's shown on ProductCard)
  const getDisplayPrice = (product: Product): number => {
    // ProductCard uses: regular_price: product.originalPrice || product.price
    // If there's a salePrice, that's what's displayed, otherwise originalPrice or price
    return product.salePrice || product.originalPrice || product.price;
  };

  // Client-side sorting effect - runs whenever products or sort settings change
  useEffect(() => {
    const sorted = [...unsortedProducts].sort((a, b) => {
      if (sortBy === "price") {
        const priceA = getDisplayPrice(a);
        const priceB = getDisplayPrice(b);
        return sortOrder === "asc" ? priceA - priceB : priceB - priceA;
      } else if (sortBy === "created_at") {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
      }
      return 0;
    });
    setProducts(sorted);
  }, [unsortedProducts, sortBy, sortOrder]);

  // Initial fetch with default sorting
  useEffect(() => {
    fetchProducts(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    clearFilters: boolean = false,
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        category_id: category._id,
        status: "active",
        page: page.toString(),
        limit: "12",
        sort: sortBy,
        order: sortOrder,
      });

      // Only add filters if not clearing
      if (!clearFilters) {
        if (searchTerm) params.append("search", searchTerm);
        if (minPrice) params.append("min_price", minPrice);
        if (maxPrice) params.append("max_price", maxPrice);
      }

      const response = await fetch(`/api/products?${params.toString()}`);
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Transform products to match frontend expectations
          const transformedProducts = result.data.products
            .filter(
              (p: any) => p.type !== "raw-material" && p.status === "active",
            ) // Skip raw-material products
            .map((product: any) => ({
              id: product._id.toString(),
              name: product.title,
              subtitle: product.subtitle,
              description: product.short_description,
              images: product.images || [],
              slug: product.slug,
              price: product.regular_price,
              originalPrice:
                product.special_price &&
                product.special_price < product.regular_price
                  ? product.regular_price
                  : undefined,
              salePrice:
                product.special_price &&
                product.special_price < product.regular_price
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
              is_add_to_cart: product.is_add_to_cart ?? false,
            }));

          setUnsortedProducts(transformedProducts);
          setPagination(result.data.pagination);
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

  // Transform CategoryProductsPage Product to ProductCard Product format
  const transformProductForCard = (product: Product) => ({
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
    created_at: product.createdAt,
    is_campaigned_product: false,
    is_add_to_cart: product.is_add_to_cart ?? false,
  });

  // Hero banner: styled HTML title/subtitle fall back to the plain title
  const hasHeroBanner = Boolean(category.banner_image);
  const heroTitleHtml = category.banner_title || "";
  const heroSubtitleHtml = category.banner_subtitle || "";
  const heroAltText = heroTitleHtml.replace(/<[^>]*>/g, "") || category.title;

  return (
    <div className="h-full">
      {/* Category Header — hero banner when set, plain header otherwise */}
      {hasHeroBanner ? (
        <div className="py-4">
          <div className="w-full md:max-w-5/6 mx-auto px-4 md:px-0 space-y-5">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="-ml-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>

            {/* Banner image — rendered at its natural uploaded size */}
            <div className="flex justify-center">
              <div className="overflow-hidden rounded-2xl shadow-md ring-1 ring-black/5 max-w-full">
                <img
                  src={getFullUrl(category.banner_image || "")}
                  alt={heroAltText}
                  className="block max-w-full h-auto"
                />
              </div>
            </div>

            {/* Styled title & subtitle under the banner — same pattern as
                the campaign/:slug page header (HTML keeps its inline
                color/font-size styles from the admin editor) */}
            {(heroTitleHtml || heroSubtitleHtml) && (
              <div className="text-center space-y-2 pb-1">
                {heroTitleHtml && (
                  <div
                    className="leading-snug break-words text-foreground [&_img]:max-w-full [&_img]:h-auto max-md:[&_*]:text-2xl! max-md:[&_*]:leading-normal! max-md:[&_*]:whitespace-normal!"
                    dangerouslySetInnerHTML={{ __html: heroTitleHtml }}
                  />
                )}
                {heroSubtitleHtml && (
                  <div
                    className="leading-snug break-words text-muted-foreground [&_img]:max-w-full [&_img]:h-auto max-md:[&_*]:text-sm! max-md:[&_*]:leading-normal! max-md:[&_*]:whitespace-normal!"
                    dangerouslySetInnerHTML={{ __html: heroSubtitleHtml }}
                  />
                )}
                <p className="text-sm text-muted-foreground">
                  {pagination.total} products available
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="relative  bg-gradient-to-r from-white/90 to-white/60 py-4 ">
          <div className=" w-full md:max-w-5/6 mx-auto px-4 md:px-0 ">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="mb-4"
            >
              <ArrowLeft className="w-4 h-4 " />
              Back
            </Button>

            <div className="flex flex-col md:flex-row md:items-center gap-6">
              {category.image_url && (
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-white shadow-sm">
                  <img
                    src={getFullUrl(category.image_url || "/placeholder.svg")}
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
      )}

      {/* Filters and Controls */}
      <div className="border-b bg-white  ">
        <div className=" w-full md:max-w-5/6  mx-auto md:px-0 px-4 py-4">
          <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
            {/* Search — hidden on mobile to keep the bar compact */}
            <div className="hidden md:block flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Filters — on mobile only sort + view toggle, one row */}
            <div className="flex flex-wrap gap-4 items-center justify-between lg:justify-start w-full lg:w-auto">
              {/* Sort — stretches full width on mobile, view toggle takes
                  the rest of the row */}
              <div className="flex gap-2 items-center flex-1 md:flex-none">
                <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
                <Select
                  value={
                    sortBy === "price"
                      ? sortOrder === "asc"
                        ? "price-asc"
                        : "price-desc"
                      : "newest"
                  }
                  onValueChange={(value) => {
                    if (value === "price-asc") {
                      setSortBy("price");
                      setSortOrder("asc");
                    } else if (value === "price-desc") {
                      setSortBy("price");
                      setSortOrder("desc");
                    } else if (value === "newest") {
                      setSortBy("created_at");
                      setSortOrder("desc");
                    }
                    fetchProducts(1);
                  }}
                >
                  <SelectTrigger
                    className="w-full md:w-[140px]"
                    size="sm"
                  >
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="price-asc">Price: Low to High</SelectItem>
                    <SelectItem value="price-desc">Price: High to Low</SelectItem>
                    <SelectItem value="newest">Newest First</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Price Filter — hidden on mobile */}
              <div className="hidden md:flex gap-2 items-center">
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
                <Button variant="default" size="sm" onClick={handlePriceFilter}>
                  Apply
                </Button>
                {(minPrice || maxPrice) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearFilters}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Clear
                  </Button>
                )}
              </div>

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

      <div className="bg-gradient-to-r from-white/90 to-white/60 h-full">
        {/* Products */}
        <div className="w-full md:max-w-5/6 mx-auto py-6">
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : products.length > 0 ? (
            <>
              <div
                className={`grid gap-3 md:gap-6 px-4 md:px-0 ${
                  viewMode === "grid"
                    ? "grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    : "grid-cols-1 gap-4"
                }`}
              >
                {products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={transformProductForCard(product)}
                    index={index}
                    viewMode={viewMode}
                  />
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex justify-center mt-12">
                  <div className="flex gap-2">
                    {Array.from(
                      { length: pagination.totalPages },
                      (_, i) => i + 1,
                    ).map((page) => (
                      <Button
                        key={page}
                        variant={
                          page === pagination.page ? "default" : "outline"
                        }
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
    </div>
  );
}
