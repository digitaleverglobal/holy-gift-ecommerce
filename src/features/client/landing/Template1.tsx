import React from "react";

import { FeaturedCategories } from "@/features/client/category/components/FeaturedCategories";
import { FeaturedProducts } from "@/features/client/landing/components/FeaturedProducts";
import { NewsletterSection } from "@/components/Shared/NewsletterSection";
import { HeroSection } from "./components/HeroSection";
import { BestDeals } from "./components/BestDeals";
import { HighlightProducts } from "./components/HighlightProducts";
import TrustBadge from "./components/TrustBadge";

const Template1: React.FC = () => {
  return (
    <>
      <main className="bg-[#F6F4ED]">
        <HeroSection />

        <TrustBadge />

        <BestDeals />

        <FeaturedCategories />

        <FeaturedProducts />

        <HighlightProducts />

        <NewsletterSection />
      </main>
    </>
  );
};

export default Template1;
