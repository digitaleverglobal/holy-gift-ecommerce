import React from "react";

import { FeaturedCategories } from "@/features/client/category/components/FeaturedCategories";
import { FeaturedProducts } from "@/features/client/landing/components/FeaturedProducts";
import { NewsletterSection } from "@/components/Shared/NewsletterSection";
import { HeroSection } from "./components/HeroSection";
import { BestDeals } from "./components/BestDeals";
import { HighlightProducts } from "./components/HighlightProducts";
import { CampaignSection } from "./components/CampaignSection";
import TrustBadge from "./components/TrustBadge";
import OrderTrack from "@/components/Shared/OrderTrack";

const Template1: React.FC = () => {
  return (
    <>
      <main className=" w-full ">
        <div className="bg-[url('/bg1.jpg')] bg-no-repeat bg-cover">
          <div className="bg-white/70 ">
            <div className="w-full md:max-w-5/6 mx-auto">
              <HeroSection />
              <TrustBadge />
            </div>
          </div>
        </div>
        <div className="w-full md:max-w-5/6 mx-auto">
          <CampaignSection />

          <BestDeals />

          <FeaturedCategories />

          <FeaturedProducts />

          <HighlightProducts />
        </div>
      </main>
      <OrderTrack />
      <NewsletterSection />
    </>
  );
};

export default Template1;
