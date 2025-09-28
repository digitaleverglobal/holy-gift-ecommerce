import React from "react";

import { FeaturedCategories } from "@/features/client/category/components/FeaturedCategories";
import { FeaturedProducts } from "@/features/client/landing/components/FeaturedProducts";
import { NewsletterSection } from "@/components/Shared/NewsletterSection";
import { HeroSection } from "./components/HeroSection";
import { BestDeals } from "./components/BestDeals";
import { HighlightProducts } from "./components/HighlightProducts";
import { CampaignSection } from "./components/CampaignSection";
import TrustBadge from "./components/TrustBadge";

const Template1: React.FC = () => {
  return (
    <>
      <main className=" w-full md:max-w-5/6 mx-auto">
        <HeroSection />

        <TrustBadge />

        <CampaignSection />

        <BestDeals />

        <FeaturedCategories />

        <FeaturedProducts />

        <HighlightProducts />
      </main>
      <NewsletterSection />
    </>
  );
};

export default Template1;
