import { notFound } from "next/navigation";
import { CategoryProductsPage } from "@/features/product/components/category-products-page";

interface CategoryPageProps {
  params: {
    slug: string;
  };
  searchParams: {
    page?: string;
    sort?: string;
    order?: string;
    min_price?: string;
    max_price?: string;
  };
}

async function fetchCategoryAndProducts(slug: string, searchParams: any) {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  try {
    // Fetch category by slug using admin category API structure
    const categoryResponse = await fetch(`${baseUrl}/api/admin/category`, {
      cache: "no-store",
    });

    if (!categoryResponse.ok) {
      return null;
    }

    const categoryResult = await categoryResponse.json();

    if (!categoryResult.success) {
      return null;
    }

    // Find the category with matching slug
    const category = categoryResult.data.categories.find((cat: any) => cat.slug === slug);

    if (!category) {
      return null;
    }

    // Build query parameters for products using admin products API structure
    const params = new URLSearchParams({
      category_id: category._id,
      status: "active",
      page: searchParams.page || "1",
      limit: "12",
      ...(searchParams.sort && { sort: searchParams.sort }),
      ...(searchParams.order && { order: searchParams.order }),
      ...(searchParams.min_price && { min_price: searchParams.min_price }),
      ...(searchParams.max_price && { max_price: searchParams.max_price }),
    });

    // Fetch products for this category using admin products API
    const productsResponse = await fetch(
      `${baseUrl}/api/admin/products?${params.toString()}`,
      {
        cache: "no-store",
      }
    );

    if (!productsResponse.ok) {
      throw new Error("Failed to fetch products");
    }

    const productsResult = await productsResponse.json();

    // Transform products to match frontend expectations
    const transformedProducts = productsResult.success && productsResult.data.products 
      ? productsResult.data.products.map((product: any) => ({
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
        }))
      : [];

    return {
      category,
      products: transformedProducts,
      pagination: productsResult.success
        ? productsResult.data.pagination
        : null,
    };
  } catch (error) {
    console.error("Error fetching category and products:", error);
    return null;
  }
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const data = await fetchCategoryAndProducts(params.slug, searchParams);

  if (!data) {
    notFound();
  }

  return (
    <CategoryProductsPage
      category={data.category}
      products={data.products}
      pagination={data.pagination}
      searchParams={searchParams}
    />
  );
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}) {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  try {
    // Use admin category API to get category data
    const response = await fetch(`${baseUrl}/api/admin/category`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        title: "Category Not Found",
      };
    }

    const result = await response.json();

    if (!result.success) {
      return {
        title: "Category Not Found",
      };
    }

    // Find the category with matching slug
    const category = result.data.categories.find((cat: any) => cat.slug === params.slug);

    if (!category) {
      return {
        title: "Category Not Found",
      };
    }

    return {
      title: `${category.title} - Holy Gift Ecommerce`,
      description:
        category.short_description ||
        category.description ||
        `Shop ${category.title} products`,
    };
  } catch (error) {
    return {
      title: "Category",
    };
  }
}
