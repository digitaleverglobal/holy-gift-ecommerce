import { connectToDatabase } from "@/database/db";
import { unstable_cache } from "next/cache";
import { OrderModel } from "@/database/models";
import OrderPage from "@/features/admin/order-management/orders/components/OrderPage";
import {
  channelOrderSourceOptions,
  orderManagementQueryKeysName,
} from "@/features/admin/order-management/orders/utils/constant";
import {
  MAX_ORDER_PAGE_SIZE,
  ORDER_CHUNK_SIZE,
} from "@/features/admin/order-management/orders/utils/chunkedOrders";
import { redirect } from "next/navigation";
import {
  buildOrderFilterStages,
  readOrderFilterParams,
  resolveOrderAccessScope,
  resolveSearchCustomerIds,
  statusCountIndexHint,
  statusCountParams,
  statusCountStages,
} from "@/features/admin/order-management/orders/server/orderFilterPipeline";
import { getOrCreateInvoiceSettings } from "@/features/admin/invoice/lib/api/invoiceSettingsServer";
import { getCachedSiteConfig } from "@/features/admin/content-management/lib/api/navbar-server";
import {
  getCachedEmployees,
  getCachedProducts,
  getCachedOrderTags,
  getCachedOrderSources,
} from "@/lib/cache/order-cache";
import { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { cookies } from "next/headers";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Suspense } from "react";
import { OrderManagementSkeleton } from "@/features/admin/order-management/orders/components/OrderManagementSkeleton";
import { getServerAuthSession } from "@/lib/authOptions";
import { fetchCourierHistory } from "@/lib/api/courier-history";

export const metadata: Metadata = {
  title: "Order Management - Orders",
  description: "Manage and view all orders in the admin panel.",
};

// Bounded like the order table query: an abandoned count must not keep
// running on the database after the page has given up on it.
const STATUS_COUNT_MAX_TIME_MS = 25_000;
// Only for counts that read order documents (filters beyond date/assignee)
const STATUS_COUNT_CACHE_SECONDS = 30;

/**
 * Runs the status-count pipeline, on `hint` when given so the counts come from
 * index keys alone. A deployment missing that index falls back to the planner's
 * choice instead of failing the tabs; a timeout is not retried.
 */
async function aggregateStatusCounts(
  pipeline: any[],
  hint: Record<string, 1 | -1> | null,
) {
  const run = (withHint: boolean) => {
    const aggregate = OrderModel.aggregate(pipeline).option({
      maxTimeMS: STATUS_COUNT_MAX_TIME_MS,
    });
    return withHint && hint ? aggregate.hint(hint) : aggregate;
  };
  if (!hint) return run(false);
  try {
    return await run(true);
  } catch (error) {
    if (!/hint/i.test(error instanceof Error ? error.message : "")) throw error;
    console.warn("Status count index hint rejected; counting without it");
    return run(false);
  }
}

interface OrdersData {
  queryString: string;
  ordersApiData: any;
  // True when the order list request failed or timed out - shown as an
  // error with Retry, never as an empty "No data found" table.
  loadFailed: boolean;
  chunked: boolean;
  employees: { label: string; value: string }[];
  products: { label: string; value: string }[];
  orderTags: { label: string; value: string }[];
  orderSources: { label: string; value: string }[];
  orderStatusCount: { order_status: string; count: number }[];
  invoiceSettings: any;
  siteConfig: any;
}

async function fetchOrdersData(
  searchParams: Record<string, string | string[] | undefined>
): Promise<OrdersData> {
  let queryString = "";
  let chunked = false;
  try {
    // Get session to check user role
    const session = await getServerAuthSession();
    const userRole = session?.user?.role;
    const userId = session?.user?._id;

    // Connect to database
    await connectToDatabase();

    // Filter and build query parameters
    const params = Object.fromEntries(
      orderManagementQueryKeysName
        .filter((key) => searchParams[key] !== undefined)
        .map((key) => [key, searchParams[key]])
    );

    // Build query string
    queryString = Object.entries(params)
      .map(([key, value]) =>
        Array.isArray(value)
          ? value.map((v) => `${key}=${encodeURIComponent(v)}`).join("&")
          : `${key}=${encodeURIComponent(value ?? "")}`
      )
      .join("&");

    const firstValue = (value: string | string[] | undefined) =>
      Array.isArray(value) ? value[0] : value;
    const pageNumber = Math.max(Number(firstValue(searchParams.page)) || 1, 1);
    const limitNumber = Number(firstValue(searchParams.limit)) || 10;
    const progressive =
      limitNumber > 100 && process.env.ORDER_MANAGEMENT_PROGRESSIVE !== "false";
    // The courier-success-rate filter is applied per returned page (it calls
    // the courier APIs), so it cannot be split into chunks.
    const courierRateFilterActive = Boolean(
      searchParams.courierSuccessRate &&
        searchParams.courierSuccessRate !== "All",
    );
    chunked =
      progressive && limitNumber > ORDER_CHUNK_SIZE && !courierRateFilterActive;

    // Execute all queries in parallel for better performance
    // Wrap each promise with error handling to prevent Promise.all rejection issues
    const [
      apiResponse,
      employees,
      products,
      orderTags,
      orderSources,
      orderStatusCount,
      invoiceSettings,
      siteConfig,
    ] = await Promise.all([
      // API call for orders data with timeout
      (async () => {
        try {
          const cookieStore = await cookies();
          const cookieHeader = cookieStore.toString();

          const apiQuery = new URLSearchParams(queryString);
          if (progressive) apiQuery.set("view", "summary");
          // Large pages: only the first chunk here, the browser loads the rest
          // (useChunkedOrders). A single 5000-row request regularly outlived
          // the timeout below and rendered as an empty table.
          if (chunked) {
            apiQuery.set("offset", String((pageNumber - 1) * limitNumber));
            apiQuery.set("limit", String(ORDER_CHUNK_SIZE));
          }
          const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/order-management?${apiQuery}`;

          // Add timeout to prevent hanging requests
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 30000);

          const response = await fetch(apiUrl, {
            headers: {
              "Content-Type": "application/json",
              Cookie: cookieHeader,
            },
            signal: controller.signal,
            cache: "no-store",
            next: { revalidate: 0 }, // Disable caching for real-time data
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            console.error("API response not OK:", response.status);
            return null;
          }

          return await response.json();
        } catch (error) {
          console.error("Failed to fetch orders data:", error);
          return null;
        }
      })(),

      // Use cached versions for static/semi-static data - with error handling
      getCachedEmployees().catch(() => []),
      getCachedProducts().catch(() => []),
      getCachedOrderTags().catch(() => []),
      getCachedOrderSources().catch(() => []),

      // Status tab counts over EXACTLY the table's filter, minus the tab and
      // paging (statusCountParams), so a tab's count is the table's total.
      (async () => {
        const filterParams = readOrderFilterParams(searchParams);
        const countParams = statusCountParams(filterParams);
        const courierRateFilterActive = Boolean(
          searchParams.courierSuccessRate &&
            searchParams.courierSuccessRate !== "All",
        );

        const scope = await resolveOrderAccessScope({
          _id: userId as string,
          email: session?.user?.email as string | undefined,
          role: userRole as string | undefined,
        });

        // Date / status / assignee only: an existing index answers the counts
        // without reading order documents, so they can stay uncached.
        const indexHint = courierRateFilterActive
          ? null
          : statusCountIndexHint(buildOrderFilterStages(countParams, scope).stages);

        const computeStatusCounts = async () => {
          // Resolved inside the cached function so the id list stays out of
          // the cache key; the key's countParams already carries the query.
          const searchCustomerIds = await resolveSearchCustomerIds(
            countParams.query,
          );
          const filterScope = { ...scope, searchCustomerIds };
          const { stages, matchStage, customerHydrated } =
            buildOrderFilterStages(countParams, filterScope);

          const pipeline: any[] = [...stages];

        // 🎯 COURIER SUCCESS RATE FILTER
        // Needs an external courier-history call per phone number, so — exactly
        // like the order table — it is applied over the current page's phones
        // instead of inside the database query.
        if (
          searchParams.courierSuccessRate &&
          searchParams.courierSuccessRate !== "All"
        ) {
          try {
            const page = Number(
              (Array.isArray(searchParams.page)
                ? searchParams.page[0]
                : searchParams.page) || 1
            );
            const limit = Number(
              (Array.isArray(searchParams.limit)
                ? searchParams.limit[0]
                : searchParams.limit) || 10
            );

            const phonePipeline: any[] = [];
            if (Object.keys(matchStage).length > 0) {
              phonePipeline.push({ $match: matchStage });
            }
            phonePipeline.push(
              { $sort: { createdAt: -1, _id: -1 } },
              { $skip: (page - 1) * limit },
              { $limit: limit },
              {
                $lookup: {
                  from: "customers",
                  localField: "customer",
                  foreignField: "_id",
                  as: "customer",
                  pipeline: [{ $project: { phone: 1, alternative_phone: 1 } }],
                },
              },
              {
                $unwind: {
                  path: "$customer",
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $project: {
                  phone: "$customer.phone",
                  alternative_phone: "$customer.alternative_phone",
                },
              }
            );

            const phoneDocs = await OrderModel.aggregate(phonePipeline);
            const uniquePhones = Array.from(
              new Set(
                phoneDocs
                  .map((p: any) => p.phone || p.alternative_phone)
                  .filter(Boolean)
              )
            );

            const historyMap = new Map<string, any>();
            await Promise.all(
              uniquePhones.map(async (phone: string) => {
                try {
                  const history = await fetchCourierHistory(phone);
                  if (history?.mobile_number) historyMap.set(phone, history);
                } catch (err) {
                  console.warn(
                    `Failed to fetch courier history for ${phone}:`,
                    err
                  );
                }
              })
            );

            const filterValue = String(searchParams.courierSuccessRate);
            const isLowerThan = filterValue.startsWith("lower-");
            const threshold = parseFloat(
              isLowerThan ? filterValue.replace("lower-", "") : filterValue
            );

            const allowedPhones = uniquePhones.filter((phone: string) => {
              const courierHistory = historyMap.get(phone);
              if (!courierHistory) return false;
              const success = courierHistory.total_delivered || 0;
              const failed = courierHistory.total_cancel || 0;
              const total = success + failed;
              if (total === 0) return false;
              const successRate = (success / total) * 100;
              return isLowerThan
                ? successRate < threshold
                : successRate >= threshold;
            });

            if (!allowedPhones.length) {
              // Nothing on this page clears the threshold
              return [];
            }

            // `customer` is already the looked-up document when search or the
            // customer-level filter ran; otherwise it is still an ObjectId.
            if (!customerHydrated) {
              pipeline.push(
                {
                  $lookup: {
                    from: "customers",
                    localField: "customer",
                    foreignField: "_id",
                    as: "customer",
                    pipeline: [
                      { $project: { phone: 1, alternative_phone: 1 } },
                    ],
                  },
                },
                {
                  $unwind: {
                    path: "$customer",
                    preserveNullAndEmptyArrays: true,
                  },
                }
              );
            }

            pipeline.push({
              $match: {
                $or: [
                  { "customer.phone": { $in: allowedPhones } },
                  { "customer.alternative_phone": { $in: allowedPhones } },
                ],
              },
            });
          } catch (err) {
            console.warn("Failed to apply courierSuccessRate filter:", err);
            // If anything fails, fall back to unfiltered counts
          }
        }

        pipeline.push(...statusCountStages());

        try {
          const counts: { order_status: string; count: number }[] =
            await aggregateStatusCounts(pipeline, indexHint);

          // Hold Follow Up is a view of "hold" narrowed to a follow-up window,
          // not a status, so the grouping above cannot count it. Same filter
          // as that tab's table.
          if (filterParams.ref === "hold_follow_up" && !courierRateFilterActive) {
            const hold = buildOrderFilterStages(
              {
                ...countParams,
                ref: "hold_follow_up",
                ...(filterParams.holdFollowUpFrom && {
                  holdFollowUpFrom: filterParams.holdFollowUpFrom,
                }),
                ...(filterParams.holdFollowUpTo && {
                  holdFollowUpTo: filterParams.holdFollowUpTo,
                }),
              },
              filterScope,
            );
            const [row] = await OrderModel.aggregate([
              ...hold.stages,
              { $count: "count" },
            ]).option({ maxTimeMS: STATUS_COUNT_MAX_TIME_MS });
            counts.push({
              order_status: "hold_follow_up",
              count: row?.count ?? 0,
            });
          }
          return counts;
        } catch (err) {
          console.error("Order status count aggregation failed:", err);
          return [];
        }
        };

        // Uncached when an index answers it (cheap, and the tabs then always
        // match the table after an action's router.refresh()) and on the
        // courier-rate path (per-phone external results). Other filters read
        // order documents, so a short cache absorbs refresh bursts.
        if (indexHint || courierRateFilterActive) {
          return computeStatusCounts();
        }

        return unstable_cache(
          computeStatusCounts,
          [
            "order-status-counts",
            JSON.stringify(countParams),
            JSON.stringify(scope),
            filterParams.ref === "hold_follow_up"
              ? JSON.stringify([
                  filterParams.holdFollowUpFrom,
                  filterParams.holdFollowUpTo,
                ])
              : "",
          ],
          { revalidate: STATUS_COUNT_CACHE_SECONDS }
        )();
      })(),

      // Fetch invoice settings - with error handling
      getOrCreateInvoiceSettings().catch((err) => {
        console.error("Failed to fetch invoice settings:", err);
        return { success: false, data: {} as any };
      }),

      // Fetch site config - with error handling
      getCachedSiteConfig().catch((err) => {
        console.error("Failed to fetch site config:", err);
        return null;
      }),
    ]);

    // Transform data for component props
    return {
      queryString,
      ordersApiData: apiResponse,
      loadFailed: !apiResponse?.success,
      chunked,
      employees: employees,
      products: products,
      orderTags: orderTags,
      orderSources: [...orderSources, ...channelOrderSourceOptions],
      orderStatusCount: orderStatusCount || [],
      invoiceSettings: invoiceSettings.data,
      siteConfig: siteConfig || null,
    };
  } catch (error) {
    console.error("Error in fetchOrdersData:", error);

    // Return default/fallback data
    return {
      queryString,
      ordersApiData: null,
      loadFailed: true,
      chunked: false,
      employees: [],
      products: [],
      orderTags: [],
      orderSources: [],
      orderStatusCount: [],
      invoiceSettings: null,
      siteConfig: null,
    };
  }
}

// Separate component for the actual data fetching
async function OrdersContent({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  // Fetch all required data
  const {
    queryString,
    ordersApiData,
    loadFailed,
    chunked,
    employees,
    products,
    orderTags,
    orderSources,
    orderStatusCount,
    invoiceSettings,
    siteConfig,
  } = await fetchOrdersData(searchParams);

  return (
    <OrderPage
      data={ordersApiData?.data?.data || []}
      total={ordersApiData?.data?.total || 0}
      page={ordersApiData?.data?.page || 1}
      limit={
        Number(
          Array.isArray(searchParams.limit)
            ? searchParams.limit[0]
            : searchParams.limit,
        ) || 10
      }
      chunked={chunked}
      loadFailed={loadFailed}
      orderStatusCount={orderStatusCount}
      employee={employees}
      allProductOptions={products}
      allOrderTag={orderTags}
      allOrderSources={orderSources}
      invoiceSettings={invoiceSettings}
      siteConfig={siteConfig}
      queryString={queryString}
    />
  );
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Await the searchParams promise
  const resolvedSearchParams = await searchParams;

  // Old bookmarks/links may still carry limit=5000. Every reader of the page
  // size (server render, chunk loader, table) takes it from the URL, so fix
  // the URL itself rather than clamping in each place.
  const requestedLimit = Number(
    Array.isArray(resolvedSearchParams.limit)
      ? resolvedSearchParams.limit[0]
      : resolvedSearchParams.limit,
  );
  if (requestedLimit > MAX_ORDER_PAGE_SIZE) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(resolvedSearchParams)) {
      for (const v of Array.isArray(value) ? value : [value ?? ""]) {
        query.append(key, v);
      }
    }
    query.set("limit", String(MAX_ORDER_PAGE_SIZE));
    redirect(`/admin/order-management?${query}`);
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    {
      label: "All Orders",
      href: "/admin/order-management",
    },
  ];

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.ORDER.ALL}>
      <Breadcrumbs items={breadcrumbsItems} />
      <Suspense fallback={<OrderManagementSkeleton />}>
        <OrdersContent searchParams={resolvedSearchParams} />
      </Suspense>
    </StrictUserPermissionsWrapper>
  );
}
