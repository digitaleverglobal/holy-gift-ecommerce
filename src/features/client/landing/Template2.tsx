import { getCachedSiteConfig } from '@/features/admin/content-management/lib/api/navbar-server';
import React from 'react'
import { BestDeals } from './components/BestDeals';
import { FeaturedCategories } from '../category/components/FeaturedCategories';
import { FeaturedProducts } from './components/FeaturedProducts';
import HighlightProducts from './components/HighlightProducts';
import OrderTrack from '@/components/Shared/OrderTrack';
import { NewsletterSection } from '@/components/Shared/NewsletterSection';
import WhatsAppFloat from '@/components/Shared/WhatsAppFloat';
import { HeroSection } from './components/template-2/HeroSection';
import TrustBadge from './components/template-2/TrustBadge';
import { CampaignSection } from './components/template-2/CampaignSection';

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
                  <TrustBadge variant='modern'  />
                </div>
              </div>
            </div>
            <div className="w-full md:max-w-5/6 mx-auto">
              <CampaignSection countdownVariant='flip' productCardVariant='detailed' />
    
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
  )
}

export default Template2