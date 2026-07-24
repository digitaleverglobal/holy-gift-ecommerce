import api from "@/lib/api";

type IBulkSteadFastResponse = {
  success: boolean;
  message: string;
  data: {
    summary: {
      total: number;
      success: number;
      failed: number;
      skipped: number;
      retries?: number;
    };
    success: Array<{
      orderId: string;
      invoiceId: string;
      consignmentId: number;
      trackingCode: string;
    }>;
    failed: Array<{
      orderId: string;
      invoiceId: string;
      error: string;
    }>;
    skipped: Array<{
      orderId: string;
      invoiceId: string;
      reason: string;
    }>;
  };
};

export const sendBulkToSteadFast = async (
  orderIds: string[],
  accountId?: string,
  autoRetry?: boolean,
  maxRetries?: number
): Promise<IBulkSteadFastResponse> => {
  try {
    console.log(
      "🚀 [sendBulkToSteadFast] Sending",
      orderIds.length,
      "orders to Steadfast bulk API",
      "auto-retry:",
      autoRetry,
      "max retries:",
      maxRetries
    );

    const response = await api.post("/orders/steadfast/bulk", {
      orderIds,
      account_id: accountId,
      autoRetry: autoRetry,
      maxRetries: maxRetries,
    });

    console.log(
      "✅ [sendBulkToSteadFast] Bulk response:",
      JSON.stringify(response.data, null, 2)
    );

    return response.data as IBulkSteadFastResponse;
  } catch (error: any) {
    console.error("❌ [sendBulkToSteadFast] Error:", error);

    // Return error in consistent format
    return {
      success: false,
      message: error?.response?.data?.message || error?.message || "Failed to send bulk orders to Steadfast",
      data: {
        summary: { total: 0, success: 0, failed: 0, skipped: 0 },
        success: [],
        failed: [],
        skipped: [],
      },
    };
  }
};
