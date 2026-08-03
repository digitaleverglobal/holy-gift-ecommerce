import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateSearchParams } from "@/utils/validation";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { reportSummaryFiltersSchema } from "@/features/admin/Reports/Summary/validation/report-summary.validation";
import { getReportSummary } from "@/features/admin/Reports/Summary/lib/api/getReportSummaryServer";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const emptyReportData = {
        salesAmount: {
          totalSalesGrandTotal: "৳0",
          totalSalesOrders: "0 orders",
          shippingChargeCollected: "৳0",
          shippingChargeOrders: "0 orders",
          orderTotalWithShipping: "৳0",
          orderTotalOrders: "0 orders",
          courierChargeFromAPI: "৳0",
          courierAPIOrders: "0 orders",
          courierChargeOtherExpense: "৳0",
          returnedPendingCharge: "৳0",
          returnedOrders: "0 orders",
          totalCourierCharge: "৳0",
          afterReducingCourierCharge: "৳0",
          purchaseAmountSoldItems: "৳0",
          purchaseUnits: "0 units",
          profitLoss: "৳0",
          profitLossUnits: "0 units",
        },
        purchaseSummary: {
          totalProductPurchased: "৳0",
          totalPayment: "৳0",
          supplierDue: "৳0",
          totalSupplierReturn: "৳0",
          totalOtherCost: "৳0",
        },
        courierSummary: {
          inCourier: "৳0",
          inCourierOrders: "0 orders",
          receivableDelivered: "৳0",
          receivableOrders: "0 orders",
          pendingReturn: "৳0",
          pendingReturnOrders: "0 orders",
          totalOrders: "0",
          totalAmount: "৳0",
          purchaseAmountSalesItems: "৳0",
          profitLoss: "৳0",
        },
        failedOrderSummary: {
          totalOrders: "0",
          completedDelivered: "0",
          canceledReturned: "0",
          successRate: "0%",
        },
        totalSummary: {
          otherExpense: "৳0",
          otherIncome: "৳0",
          salesProfit: "৳0",
          salesProfitUnits: "0 units",
          netIncome: "৳0",
        },
      };
      return createSuccessResponse(emptyReportData);
    }

    // Connect to database
    await connectToDatabase();

    // Validate and parse search parameters
    const searchParams = new URL(request.url).searchParams;
    const filters = validateSearchParams(
      searchParams,
      reportSummaryFiltersSchema
    );

    // Get report summary data
    const reportData = await getReportSummary(filters);

    return createSuccessResponse(reportData);
  } catch (error) {
    return handleApiError(error);
  }
}
