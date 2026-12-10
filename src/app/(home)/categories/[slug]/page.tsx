// CLEAN IMPLEMENTATION BELOW (duplicate legacy code removed)
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryProductsPage } from "@/features/client/category/components/CategoryProductsPage";
import { getSiteSettings } from "@/lib/site-settings/server";

// Lightweight skeleton while products stream
function ProductsSkeleton() {
  return (
    <div className="py-12">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-square w-full bg-gray-200 rounded-md" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface CategoryPageProps {
  params: { slug: string } | Promise<{ slug: string }>;
  searchParams:
    | {
        page?: string;
        sort?: string;
        order?: string;
        min_price?: string;
        max_price?: string;
      }
    | Promise<{
        page?: string;
        sort?: string;
        order?: string;
        min_price?: string;
        max_price?: string;
      }>;
}

async function fetchCategoryStrict(slug: string) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) throw new Error("NEXT_PUBLIC_API_URL is not defined");
  try {
    const res = await fetch(`${baseUrl}/category`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success) return null;
    return json.data.categories.find((c: any) => c.slug === slug) || null;
  } catch (e) {
    console.error("Failed to fetch category:", e);
    return null;
  }
}

async function fetchProductsForCategoryStrict(
  category: any,
  searchParams: any,
) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) throw new Error("NEXT_PUBLIC_API_URL is not defined");
  const params = new URLSearchParams({
    category_id: category._id,
    status: "active",
    page: searchParams.page || "1",
    limit: "12",
  });
  if (searchParams.sort) params.set("sort", searchParams.sort);
  if (searchParams.order) params.set("order", searchParams.order);
  if (searchParams.min_price) params.set("min_price", searchParams.min_price);
  if (searchParams.max_price) params.set("max_price", searchParams.max_price);
  const res = await fetch(`${baseUrl}/products?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch products");
  const json = await res.json();
  if (!json.success) return { products: [], pagination: null };
  const products = (json.data.products || []).map((p: any) => ({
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
    is_add_to_cart: p.is_add_to_cart ?? false,
  }));
  return { products, pagination: json.data.pagination };
}

async function ProductsForCategory({
  category,
  searchParams,
}: {
  category: any;
  searchParams: any;
}) {
  const { products, pagination } = await fetchProductsForCategoryStrict(
    category,
    searchParams,
  );
  return (
    <CategoryProductsPage
      category={category}
      products={products}
      pagination={pagination}
      searchParams={searchParams}
    />
  );
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const resolvedParams = await Promise.resolve(params);
  const resolvedSearch = await Promise.resolve(searchParams);
  const category = await fetchCategoryStrict(resolvedParams.slug);
  if (!category) notFound();
  return (
    <Suspense fallback={<ProductsSkeleton />}>
      <ProductsForCategory category={category} searchParams={resolvedSearch} />
    </Suspense>
  );
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string } | Promise<{ slug: string }>;
}) {
  const resolved = await Promise.resolve(params);
  // const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kafelamart.com";
  // const baseUrl = process.env.NEXT_PUBLIC_API_URL || "https://kafelamart.com";
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`, {
      cache: "no-store",
    });
    if (!res.ok) return { title: "Category Not Found" };
    const json = await res.json();
    if (!json.success) return { title: "Category Not Found" };
    const category = json.data.categories.find(
      (c: any) => c.slug === resolved.slug,
    );
    if (!category) return { title: "Category Not Found" };
    return {
      title: `${category.title} - ${(await getSiteSettings()).siteName} Ecommerce`,
      description:
        category.short_description ||
        category.description ||
        `Shop ${category.title} products`,
    };
  } catch {
    return { title: "Category" };
  }
}
