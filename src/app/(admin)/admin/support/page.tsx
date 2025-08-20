import SupportPage from "@/features/admin/support/components/SupportPage";
import getSupports from "@/features/admin/support/lib/api/getSupports";
import { getSupportTicketsSummary } from "@/features/admin/support/lib/api/support-tickets";

import React, { Suspense } from "react";

const page = async () => {
  const supportsResponse = getSupports({
    page: 1,
    limit: 10,
    sort: "created_at",
    order: "desc",
  });
  const summaryResponse = getSupportTicketsSummary();
  const [supports, summary] = await Promise.all([
    supportsResponse,
    summaryResponse,
  ]);
  // console.log("Supports:", supports.data);
  // console.log("Summary:", summary.data);
  return (
    <div>
      <Suspense fallback={<div>Loading...</div>}>
        <SupportPage
          initialSupports={supports.data}
          initialSummary={summary.data}
        />
      </Suspense>
    </div>
  );
};

export default page;
