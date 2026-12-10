import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandProductsPage } from "@/features/client/brands/components/BrandProductsPage";
import { getSiteSettings } from "@/lib/site-settings/server";

// Lightweight skeleton while products stream
function ProductsSkeleton() {
  return (
    <div className="py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface BrandPageProps {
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

async function fetchBrandStrict(slug: string) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kafelamart.com";
  try {
    const res = await fetch(`${baseUrl}/api/brands/slug/${slug}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (e) {
    console.error("Error fetching brand:", e);
    return null;
  }
}

async function fetchProductsForBrandStrict(brand: any, searchParams: any) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kafelamart.com";
  const params = new URLSearchParams({
    brand: brand._id,
    status: "active",
    page: searchParams.page || "1",
    limit: "12",
  });
  if (searchParams.sort) params.set("sort", searchParams.sort);
  if (searchParams.order) params.set("order", searchParams.order);
  if (searchParams.min_price) params.set("min_price", searchParams.min_price);
  if (searchParams.max_price) params.set("max_price", searchParams.max_price);
  const res = await fetch(
    `${baseUrl}/api/admin/products?${params.toString()}`,
    {
      cache: "no-store",
    },
  );
  if (!res.ok) throw new Error("Failed to fetch products");
  const json = await res.json();
  if (!json.success) throw new Error("API returned error");
  const products = (json.data.products || [])
    .filter((p: any) => p.type !== "raw-material" && p.status === "active") // Skip raw-material products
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

  return { products, pagination: json.data.pagination };
}

async function ProductsForBrand({
  brand,
  searchParams,
}: {
  brand: any;
  searchParams: any;
}) {
  const { products, pagination } = await fetchProductsForBrandStrict(
    brand,
    searchParams,
  );
  return (
    <BrandProductsPage
      brand={brand}
      products={products}
      pagination={pagination}
      searchParams={searchParams}
    />
  );
}

export default async function BrandPage({
  params,
  searchParams,
}: BrandPageProps) {
  const resolvedParams = await Promise.resolve(params);
  const resolvedSearch = await Promise.resolve(searchParams);
  const brand = await fetchBrandStrict(resolvedParams.slug);
  if (!brand) notFound();
  return (
    <Suspense fallback={<ProductsSkeleton />}>
      <ProductsForBrand brand={brand} searchParams={resolvedSearch} />
    </Suspense>
  );
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string } | Promise<{ slug: string }>;
}) {
  const resolved = await Promise.resolve(params);
  try {
    const brand = await fetchBrandStrict(resolved.slug);
    if (!brand) {
      return { title: "Brand Not Found" };
    }
    return {
      title: `${brand.title} - Products | ${(await getSiteSettings()).siteName}`,
      description: brand.description || `Shop products from ${brand.title}`,
    };
  } catch {
    return { title: "Brand Not Found" };
  }
}
