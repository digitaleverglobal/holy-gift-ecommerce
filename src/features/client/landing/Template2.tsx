import React from "react";
import { FeaturedCategories } from "@/features/client/category/components/FeaturedCategories";
import { FeaturedProducts } from "@/features/client/landing/components/FeaturedProducts";
import { NewsletterSection } from "@/components/Shared/NewsletterSection";
import { BestDeals } from "./components/BestDeals";
import { HighlightProducts } from "./components/HighlightProducts";
import OrderTrack from "@/components/Shared/OrderTrack";
import WhatsAppFloat from "@/components/Shared/WhatsAppFloat";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import { Template2HeroSection } from "./components/Template2/Template2HeroSection";
import TrustBadge2 from "./components/Template2/TrustBadge2";
import { CampaignSection2 } from "./components/Template2/CampaignSection2";

const Template2: React.FC = async () => {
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
      <main className="w-full">
        <div className="bg-[url('/bg2.jpg')] bg-no-repeat bg-cover">
          <div className="bg-white/90">
            <div className="w-full md:max-w-5/6 mx-auto">
              <Template2HeroSection />
              <TrustBadge2 />
            </div>
          </div>
        </div>
        <div className="w-full md:max-w-5/6 mx-auto">
          <CampaignSection2 />

          <BestDeals />

          <FeaturedCategories />

          <FeaturedProducts />

          <HighlightProducts />
        </div>
      </main>
      <OrderTrack />
      <NewsletterSection />

      {/* WhatsApp Floating Button */}
      <WhatsAppFloat
        phoneNumber={whatsappNumber}
        message="Hello! I'm interested in your products from Holy Gift E-commerce. Can you help me?"
      />
    </>
  );
};

export default Template2;
