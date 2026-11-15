import React from "react";
import { BestDeals } from "./components/BestDeals";
import { HighlightProducts } from "./components/HighlightProducts";
import WhatsAppFloat from "@/components/Shared/WhatsAppFloat";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import { Template2HeroSection } from "./components/Template2/Template2HeroSection";
import TrustBadge2 from "./components/Template2/TrustBadge2";
import { CampaignSection2 } from "./components/Template2/CampaignSection2";
import { FeaturedProducts2 } from "./components/Template2/FeaturedProducts2";
import { FeaturedCategories2 } from "./components/Template2/FeaturedCategories2";
import ContactSupportCTA from "./components/ContactSupportCTA";
import { formatBangladeshPhone } from "@/utils/formatPhoneNumber";
import { getSiteSettings } from "@/lib/site-settings/server";

const Template2: React.FC = async () => {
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
      <main className="w-full ">
        <div className="bg-[url('/bg2.jpg')] bg-no-repeat bg-cover">
          <div className="bg-white/85">
            <div className="w-full md:max-w-5/6 mx-auto">
              <Template2HeroSection />
            </div>
          </div>
        </div>
        <div className="w-full md:max-w-5/6 mx-auto bg-white">
          <CampaignSection2 />

          <BestDeals />

          <FeaturedCategories2 />

          <FeaturedProducts2 />
          <TrustBadge2 />
          <HighlightProducts />
        </div>
      </main>
      {/* <OrderTrack2 /> */}
      {/* <NewsletterSection2 /> */}
      <ContactSupportCTA customer_support_number={customer_support_number} />
      {/* WhatsApp Floating Button */}
      <WhatsAppFloat
        phoneNumber={whatsappNumber}
        message={`Hello! I'm interested in your products from ${siteName} E-commerce. Can you help me?`}
      />
    </>
  );
};

export default Template2;
