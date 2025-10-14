import { getSupportCategoriesV2 } from "@/features/admin/support/lib/api/getSupportsServer";
import { CustomerSupport } from "@/features/client/customer-support/components/CustomerSupport";
import React from "react";

// Server-side function to fetch FAQs
async function getFAQs() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const response = await fetch(`${baseUrl}/api/faq`, {
      next: { revalidate: 300 }, // Revalidate every 5 minutes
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
  const [supportCategoryResponse, faqData] = await Promise.all([
    getSupportCategoriesV2({ status: "active" }),
    getFAQs(),
  ]);

  return (
    <div>
      <CustomerSupport
        supportCategoryResponse={supportCategoryResponse}
        faqData={faqData}
      />
    </div>
  );
};

export default page;
