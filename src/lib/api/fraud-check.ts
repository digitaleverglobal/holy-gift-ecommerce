// Fraud Check API Client for Frontend
// New implementation using internal fraud check API

export interface CourierData {
  total_parcels: number;
  total_delivered_parcels: number;
  total_cancelled_parcels: number;
  success_rate?: number;
  cancel_rate?: number;
}

export interface FraudCheckResult {
  mobile_number: string;
  total_parcels: number;
  total_delivered: number;
  total_cancel: number;
  success_rate?: number;
  cancel_rate?: number;
  apis: {
    Pathao: CourierData;
    Steadfast: CourierData;
    RedX: CourierData;
    Paperfly: CourierData;
  };
}

interface CourierCheckResult {
  source: string;
  total: number | null;
  success: number | null;
  failed: number | null;
  risk: "low" | "high" | null;
  error?: string;
}

interface FraudCheckResponse {
  phone: string;
  results: CourierCheckResult[];
  summary: {
    totalChecks: number;
    successful: number;
    failed: number;
  };
  overallRisk: "low" | "high" | "unknown";
}

// Cache to prevent duplicate fetches for the same phone number
const fraudCheckCache = new Map<
  string,
  {
    data: FraudCheckResult;
    timestamp: number;
  }
>();

// Track in-flight requests to prevent duplicate concurrent fetches
const inflightRequests = new Map<string, Promise<FraudCheckResult>>();

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Converts courier name to match API key format
 */
function normalizeCourierName(source: string): keyof FraudCheckResult["apis"] {
  const normalized = source.toLowerCase();
  switch (normalized) {
    case "pathao":
      return "Pathao";
    case "steadfast":
      return "Steadfast";
    case "redx":
      return "RedX";
    case "paperfly":
      return "Paperfly";
    default:
      return "Pathao"; // fallback
  }
}

/**
 * Aggregates fraud check results into the expected format
 */
function aggregateFraudCheckResults(
  response: FraudCheckResponse,
  mobileNumber: string
): FraudCheckResult {
  const apis: FraudCheckResult["apis"] = {
    Pathao: {
      total_parcels: 0,
      total_delivered_parcels: 0,
      total_cancelled_parcels: 0,
    },
    Steadfast: {
      total_parcels: 0,
      total_delivered_parcels: 0,
      total_cancelled_parcels: 0,
    },
    RedX: {
      total_parcels: 0,
      total_delivered_parcels: 0,
      total_cancelled_parcels: 0,
    },
    Paperfly: {
      total_parcels: 0,
      total_delivered_parcels: 0,
      total_cancelled_parcels: 0,
    },
  };

  let totalParcels = 0;
  let totalDelivered = 0;
  let totalCancel = 0;

  // Aggregate results from all couriers
  for (const result of response.results) {
    if (result.error || result.total === null) {
      // Skip failed checks
      continue;
    }

    const courierKey = normalizeCourierName(result.source);
    const success = result.success ?? 0;
    const failed = result.failed ?? 0;
    const total = result.total ?? 0;

    apis[courierKey] = {
      total_parcels: total,
      total_delivered_parcels: success,
      total_cancelled_parcels: failed,
    };

    totalParcels += total;
    totalDelivered += success;
    totalCancel += failed;
  }

  // Calculate rates
  const successRate = totalParcels > 0 ? (totalDelivered / totalParcels) * 100 : 0;
  const cancelRate = totalParcels > 0 ? (totalCancel / totalParcels) * 100 : 0;

  return {
    mobile_number: response.phone || mobileNumber,
    total_parcels: totalParcels,
    total_delivered: totalDelivered,
    total_cancel: totalCancel,
    success_rate: successRate,
    cancel_rate: cancelRate,
    apis,
  };
}

/**
 * Fetches fraud check data for a given mobile number using the new internal API
 * Uses caching to prevent duplicate fetches
 */
export const fetchFraudCheck = async (
  mobileNumber: string
): Promise<FraudCheckResult> => {
  try {
    // Check cache first
    const cached = fraudCheckCache.get(mobileNumber);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    // Check if there's already a request in flight for this number
    const existingRequest = inflightRequests.get(mobileNumber);
    if (existingRequest) {
      return existingRequest;
    }

    // Create new request
    const requestPromise = (async () => {
      try {
        // Call the new fraud check API
        const response = await fetch(
          `/api/fraud-check?phone=${encodeURIComponent(mobileNumber)}`,
          {
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(`API request failed with status ${response.status}`);
        }

        const result = await response.json();

        // Extract data from success response format
        const fraudCheckData = result.data || result;

        // Aggregate results into expected format
        const aggregatedData = aggregateFraudCheckResults(
          fraudCheckData,
          mobileNumber
        );

        // Cache the result
        fraudCheckCache.set(mobileNumber, {
          data: aggregatedData,
          timestamp: Date.now(),
        });

        return aggregatedData;
      } finally {
        // Remove from inflight requests when done
        inflightRequests.delete(mobileNumber);
      }
    })();

    // Store the promise to prevent duplicate requests
    inflightRequests.set(mobileNumber, requestPromise);

    return requestPromise;
  } catch (error) {
    console.error("Error fetching fraud check:", error);

    // Return fallback data in case of error
    return {
      mobile_number: mobileNumber,
      total_parcels: 0,
      total_delivered: 0,
      total_cancel: 0,
      apis: {
        Pathao: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Steadfast: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        RedX: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
        Paperfly: {
          total_parcels: 0,
          total_delivered_parcels: 0,
          total_cancelled_parcels: 0,
        },
      },
    };
  }
};

/**
 * Batch fetch fraud check data for multiple phone numbers
 * Uses controlled concurrency to avoid overwhelming the API
 */
export const fetchBatchFraudCheck = async (
  phoneNumbers: string[],
  batchSize: number = 10
): Promise<Map<string, FraudCheckResult>> => {
  const resultMap = new Map<string, FraudCheckResult>();
  const uniquePhones = Array.from(new Set(phoneNumbers.filter(Boolean)));

  for (let i = 0; i < uniquePhones.length; i += batchSize) {
    const batch = uniquePhones.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(async (phone) => {
        const data = await fetchFraudCheck(phone);
        return { phone, data };
      })
    );

    // Store successful results
    results.forEach((result) => {
      if (result.status === "fulfilled" && result.value.data) {
        resultMap.set(result.value.phone, result.value.data);
      }
    });
  }

  return resultMap;
};

/**
 * Clear the fraud check cache (useful for testing or forced refresh)
 */
export const clearFraudCheckCache = () => {
  fraudCheckCache.clear();
};

/** A cached result younger than CACHE_DURATION, without any request. */
export function getCachedFraudCheck(phone: string): FraudCheckResult | null {
  const cached = fraudCheckCache.get(phone);
  return cached && Date.now() - cached.timestamp < CACHE_DURATION
    ? cached.data
    : null;
}

/**
 * Validated, cancellable read for visible order rows. The result is cached
 * like fetchFraudCheck's, so a row scrolled back into view (or re-rendered by
 * router.refresh()) does not call the courier APIs again for 5 minutes.
 */
export async function fetchFreshFraudCheck(phone: string, signal: AbortSignal): Promise<FraudCheckResult> {
  const response = await fetch(`/api/fraud-check?phone=${encodeURIComponent(phone)}`, { cache: "no-store", signal });
  if (!response.ok) throw new Error("Unable to load courier history");
  const result = await response.json();
  const data = result.data || result;
  if (!Array.isArray(data.results)) throw new Error("Invalid courier history response");
  const aggregated = aggregateFraudCheckResults(data, phone);
  fraudCheckCache.set(phone, { data: aggregated, timestamp: Date.now() });
  return aggregated;
}
