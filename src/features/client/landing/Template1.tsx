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
import WhatsAppFloat from "@/components/Shared/WhatsAppFloat";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";

const Template1: React.FC = async () => {
  // Fetch site configuration for WhatsApp number
  let whatsappNumber = "+8801712345678"; // fallback
  try {
    const siteConfigResponse = await getCachedSiteConfig();
    if (
      siteConfigResponse?.status &&
      siteConfigResponse?.data?.site_config?.whatsapp_number
    ) {
      whatsappNumber = siteConfigResponse.data.site_config.whatsapp_number;
    }
  } catch (error) {
    console.error("Error fetching site config for WhatsApp:", error);
  }
  return (
    <>
      <main className=" w-full ">
        <div className="bg-[url('/bg1.jpg')] bg-no-repeat bg-cover">
          <div className="bg-white/70 ">
            <div className="w-full md:max-w-5/6 mx-auto">
              <HeroSection />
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
      <div className="w-full md:max-w-5/6 mx-auto  ">
        <TrustBadge />
      </div>
      <OrderTrack />
      {/* <NewsletterSection /> */}

      {/* WhatsApp Floating Button */}
      <WhatsAppFloat
        phoneNumber={whatsappNumber}
        message="Hello! I'm interested in your products from Holy Gift E-commerce. Can you help me?"
      />
    </>
  );
};

export default Template1;
