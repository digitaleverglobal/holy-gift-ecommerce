import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import { getSupportCategoriesV2 } from "@/features/admin/support/lib/api/getSupportsServer";
import { CustomerSupport } from "@/features/client/customer-support/components/CustomerSupport";
import React from "react";

// Force this page to be dynamic to avoid fetch issues during build
export const dynamic = "force-dynamic";

// Server-side function to fetch FAQs
async function getFAQs() {
  try {
    // Skip fetching during build time if no base URL is configured
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

    // During build time, if no base URL is set, return null gracefully
    if (!baseUrl && process.env.NODE_ENV === "production") {
      console.log("Skipping FAQ fetch during build - no base URL configured");
      return null;
    }

    const fetchUrl = baseUrl;
    const response = await fetch(`${fetchUrl}/api/faq`, {
      next: { revalidate: 300 }, // Revalidate every 5 minutes
      cache: "no-store", // Don't cache during build
    });

    if (!response.ok) {
      console.error("Failed to fetch FAQs");
      return null;
    }

    const data = await response.json();
    return data.success ? data.data : null;
  } catch (error) {
    console.error("Error fetching FAQs:", error);
    return null;
  }
}

const page = async () => {
  const [supportCategoryResponse, faqData, siteConfigResponse] =
    await Promise.all([
      getSupportCategoriesV2({ status: "active" }),
      getFAQs(),
      getCachedSiteConfig(),
    ]);

  return (
    <div>
      <CustomerSupport
        supportCategoryResponse={supportCategoryResponse}
        faqData={faqData}
        siteConfig={siteConfigResponse?.data?.site_config}
      />
    </div>
  );
};

export default page;
