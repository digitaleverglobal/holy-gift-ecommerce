// import LandingPage from "@/features/landing/components/LandingPage";
"use client";
import { FeaturedCategories } from "@/features/product/components/featured-categories";
import { FeaturedProducts } from "@/features/product/components/featured-products";
import { Footer } from "@/features/product/components/footer";
import { HeroSection } from "@/features/product/components/hero-section";
import { Navigation } from "@/features/product/components/navigation";
import { NewsletterSection } from "@/features/product/components/newsletter-section";
import { categories, Category } from "@/features/product/lib/mock-data";
import { useState } from "react";

// export default function Home() {
//   return (
//     <div className="container mx-auto ">
//       <LandingPage />{" "}
//     </div>
//   );
// }

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<Category>(
    categories[0]
  );
  return (
    <div className="min-h-screen">
      <Navigation />
      <main>
        <HeroSection
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
        />
        <FeaturedCategories />
        <FeaturedProducts />
        <NewsletterSection />
      </main>
      <Footer />
    </div>
  );
}
