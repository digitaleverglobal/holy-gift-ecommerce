"use client";
import React, { useState } from "react";
import { categories, Category } from "../data/mockData";
import { Navigation } from "@/features/product/components/navigation";
import HeroSection from "./HeroSection";
import { FeaturedCategories } from "@/features/product/components/featured-categories";
import { FeaturedProducts } from "@/features/product/components/featured-products";
import { NewsletterSection } from "@/features/product/components/newsletter-section";
import Footer from "@/components/Footer/Footer";

const Template1 = () => {
  const [selectedCategory, setSelectedCategory] = useState<Category>(
    categories[0]
  );
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="bg-gradient-to-b from-gray-50 to-blue-50">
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
};

export default Template1;
