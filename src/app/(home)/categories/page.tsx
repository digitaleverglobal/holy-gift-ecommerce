import { CategoriesGrid } from "@/features/product/components/categories-grid";
import { Footer } from "@/features/product/components/footer";
import { Navigation } from "@/features/product/components/navigation";

export default function CategoriesPage() {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
      <Footer />
    </div>
  );
}
