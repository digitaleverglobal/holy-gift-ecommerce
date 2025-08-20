import SupportPage from "@/features/admin/support/components/SupportPage";
import getSupports from "@/features/admin/support/lib/api/getSupports";
import {
  getSupportCategories,
  getSupportCategoriesSummary,
} from "@/features/admin/support/lib/api/support-categories";
import { getSupportTicketsSummary } from "@/features/admin/support/lib/api/support-tickets";

import React, { Suspense } from "react";

const page = async () => {
  const supportsResponse = getSupports({
    page: 1,
    limit: 10,
    sort: "created_at",
    order: "desc",
  });
  const supportSummaryResponse = getSupportTicketsSummary();
  const supportCategoryResponse = getSupportCategories();
  const supportCategorySummaryResponse = getSupportCategoriesSummary();

  return (
    <div>
      <Suspense fallback={<div>Loading...</div>}>
        {/* <SupportPage
          initialSupports={supports.data}
          initialSummary={summary.data}
        /> */}
        <SupportPage
          supportsResponse={supportsResponse}
          supportSummaryResponse={supportSummaryResponse}
          supportCategoryResponse={supportCategoryResponse}
          supportCategorySummaryResponse={supportCategorySummaryResponse}
        />
      </Suspense>
    </div>
  );
};

export default page;
