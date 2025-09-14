"use client";

import React from "react";

import { Navigation } from "@/features/product/components/navigation";
import { FeaturedCategories } from "@/features/product/components/featured-categories";
import { FeaturedProducts } from "@/features/product/components/featured-products";
import { NewsletterSection } from "@/features/product/components/newsletter-section";
import { Footer } from "@/components/Footer/Footer";
import { HeroSection } from "./HeroSection";
import { BestDeals } from "./BestDeals";
import { HighlightProducts } from "./HighlightProducts";

const Template1: React.FC = () => {
  return (
    <>
      <Navigation />
      <main className="bg-gradient-to-b from-gray-50 to-blue-50">
        <HeroSection />

        <BestDeals />

        <FeaturedCategories />

        <FeaturedProducts />

        <HighlightProducts />

        <NewsletterSection />
      </main>

      <Footer />
    </>
  );
};

export default Template1;
