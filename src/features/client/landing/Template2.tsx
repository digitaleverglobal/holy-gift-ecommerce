import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import React from "react";
import { BestDeals } from "./components/BestDeals";
import HighlightProducts from "./components/HighlightProducts";
import { HeroSection } from "./components/template-2/HeroSection";
import TrustBadge from "./components/template-2/TrustBadge";
import { FeaturedCategories } from "./components/template-2/FeaturedCategories";
import { FeaturedProducts } from "./components/template-2/FeaturedProducts";
import OrderTrack from "./components/template-2/OrderTrack";
import { CampaignSection } from "./components/template-2/CampaignSection";
import { NewsletterSection } from "./components/template-2/NewsletterSection";
import WhatsAppFloat from "./components/template-2/WhatsappFloat";

const Template2 = async () => {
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
            <HeroSection />
            <div className="w-full md:max-w-5/6 mx-auto">
              <TrustBadge variant="premium" />
            </div>
          </div>
        </div>
        <div className="w-full md:max-w-5/6 mx-auto">
          <CampaignSection variant="gallery" />

          <BestDeals />

          <FeaturedCategories cardVariant="overlay" />

          <FeaturedProducts
            gridColumns="4"
            productCardVariant="overlay"
            variant="sidebar"
          />

          <HighlightProducts />
        </div>
      </main>
      <OrderTrack variant="overlay" trackUrl="/track-my-order" />
      <NewsletterSection variant="diagonal-split" />

      {/* WhatsApp Floating Button */}
      <WhatsAppFloat
        phoneNumber={whatsappNumber}
        variant="expandable"
        message="Hello! I'm interested in your products from Holy Gift E-commerce. Can you help me?"
      />
    </>
  );
};

export default Template2;
