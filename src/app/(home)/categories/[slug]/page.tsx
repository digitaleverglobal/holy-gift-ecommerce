import { CategoryHeader } from "@/features/product/components/category-header";
import { CategoryProducts } from "@/features/product/components/category-products";
import { Footer } from "@/features/product/components/footer";
import { Navigation } from "@/features/product/components/navigation";
import { categories } from "@/features/product/lib/mock-data";
import { notFound } from "next/navigation";

interface CategoryPageProps {
  params: {
    slug: string;
  };
  searchParams: {
    subcategory?: string;
  };
}

export async function generateStaticParams() {
  return categories.map((category) => ({
    slug: category.slug,
  }));
}

export async function generateMetadata({ params }: CategoryPageProps) {
  const category = categories.find((c) => c.slug === params.slug);

  if (!category) {
    return {
      title: "Category Not Found",
    };
  }

  return {
    title: `${category.title} - ModernShop`,
    description: `Shop our ${category.title.toLowerCase()} collection with premium products.`,
  };
}

export default function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const category = categories.find((c) => c.slug === params.slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <main>
        <CategoryHeader category={category} />
        <CategoryProducts
          categorySlug={category.slug}
          subcategoryFilter={searchParams.subcategory}
        />
      </main>
      <Footer />
    </div>
  );
}
