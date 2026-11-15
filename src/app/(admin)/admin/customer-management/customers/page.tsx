import { ZodError } from "zod";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import CustomerPage from "@/features/admin/customers/components/customer-page";
import { getCustomerTagsServer } from "@/features/admin/customers/lib/api/getCustomersServer";
import {
  emptyCustomerHistory,
  getCustomerHistory,
} from "@/features/admin/customers/server/getCustomerHistory";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getServerAuthSession } from "@/lib/authOptions";
import { AppError } from "@/lib/errors/custom-errors";
import { hasPermission } from "@/lib/permissions/server";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export const maxDuration = 60;

const breadcrumbsItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Customers", href: "" },
];

function toSearchParams(
  params: Record<string, string | string[] | undefined>,
) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined && first !== "") search.set(key, first);
  }
  // Display-only param used by the filter UI; never sent to the query.
  search.delete("product_labels");
  return search;
}

function describeError(error: unknown) {
  if (error instanceof ZodError)
    return "Some filter values are invalid. Reset the filters and try again.";
  if (error instanceof AppError && error.isOperational) return error.message;
  return "Failed to load customer data. Please try again later.";
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getServerAuthSession();
  if (!session?.user) return <div className="p-4">Unauthorized</div>;

  const params = toSearchParams(await searchParams);
  const page = Number(params.get("page")) || 1;
  const limit = Number(params.get("limit")) || 10;

  const [customersResult, customerTagsResult] = await Promise.allSettled([
    (async () => {
      if (!(await hasPermission(PERMISSIONS.CUSTOMER.VIEW)))
        return emptyCustomerHistory(page, limit);
      if (await isSafeModeActive()) return emptyCustomerHistory(page, limit);
      return getCustomerHistory(params);
    })(),
    getCustomerTagsServer(),
  ]);

  let loadError: string | undefined;
  if (customersResult.status === "rejected") {
    console.error("Error fetching customers:", customersResult.reason);
    loadError = describeError(customersResult.reason);
  }
  const customersData =
    customersResult.status === "fulfilled"
      ? customersResult.value
      : emptyCustomerHistory(page, limit);
  const customerTags =
    customerTagsResult.status === "fulfilled" &&
    customerTagsResult.value?.success
      ? customerTagsResult.value.data
      : [];

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.CUSTOMER.VIEW}>
      <Breadcrumbs items={breadcrumbsItems} />
      <CustomerPage
        customersData={customersData as any}
        customerTags={customerTags}
        loadError={loadError}
      />
    </StrictUserPermissionsWrapper>
  );
}
