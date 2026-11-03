import React from "react";
import { FeaturedCategories } from "@/features/client/category/components/FeaturedCategories";
import { FeaturedProducts } from "@/features/client/landing/components/FeaturedProducts";
import { HeroSection } from "./components/HeroSection";
import { BestDeals } from "./components/BestDeals";
import { HighlightProducts } from "./components/HighlightProducts";
import { CampaignSection } from "./components/CampaignSection";
import TrustBadge from "./components/TrustBadge";
import WhatsAppFloat from "@/components/Shared/WhatsAppFloat";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import ContactSupportCTA from "./components/ContactSupportCTA";
import { CampaignSection2 } from "./components/Template2/CampaignSection2";
import { formatBangladeshPhone } from "@/utils/formatPhoneNumber";
import { getSiteSettings } from "@/lib/site-settings/server";

const Template1: React.FC = async () => {
  // Fetch site configuration for WhatsApp number
  let whatsappNumber = "+880170000000"; // fallback
  let customer_support_number = "+880170000000"; // fallback
  try {
    const siteConfigResponse = await getCachedSiteConfig();
    if (
      siteConfigResponse?.status &&
      siteConfigResponse?.data?.site_config?.whatsapp_number
    ) {
      whatsappNumber = formatBangladeshPhone(
        siteConfigResponse.data.site_config.whatsapp_number
      );
      customer_support_number = formatBangladeshPhone(
        siteConfigResponse.data.site_config.customer_support_number ??
          customer_support_number
      );
    }
  } catch (error) {
    console.error("Error fetching site config for WhatsApp:", error);
  }
  const { siteName } = await getSiteSettings();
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
          {/* <CampaignSection /> */}
          <CampaignSection2 />

          <BestDeals />

          <FeaturedCategories />

          <FeaturedProducts />

          <HighlightProducts />
        </div>
      </main>
      <div className="w-full md:max-w-5/6 mx-auto  ">
        <TrustBadge />
      </div>
      {/* <OrderTrack /> */}
      {/* <NewsletterSection /> */}
      <ContactSupportCTA customer_support_number={customer_support_number} />

      {/* WhatsApp Floating Button */}
      <WhatsAppFloat
        phoneNumber={whatsappNumber}
        message={`Hello! I'm interested in your products from ${siteName} E-commerce. Can you help me?`}
      />
    </>
  );
};

export default Template1;
