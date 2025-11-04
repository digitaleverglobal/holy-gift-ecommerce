import { CategoriesGrid } from "@/features/client/category/components/CategoriesGrid";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function CategoriesPage() {
  return (
    <div className="min-h-screen">
      <main className="py-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Shop by Category
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Explore our carefully curated categories and find exactly what
              you're looking for.
            </p>
          </div>
          <CategoriesGrid />
        </div>
      </main>
    </div>
  );
}
