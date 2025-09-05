import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { getEmployeeActivityLogs } from "@/features/admin/EmployeeActivityLog/lib/api/getEmployeeActivityLogs";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  const logsResponse = await getEmployeeActivityLogs({
    page: Number(params.page) || 1,
    limit: Number(params.limit) || 10,
    sort: (params.sort as string) || "created_at",
    order: (params.order as "asc" | "desc") || "desc",
    admin_id: params.admin_id as string,
    start_date: params.start_date as string,
    end_date: params.end_date as string,
  });

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Employee Activity Logs", href: "/admin/employee-activity-logs" },
  ];

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <div className="p-4">
        <h1 className="text-xl font-semibold mb-4">Employee Activity Logs</h1>
        <pre className="bg-gray-100 p-3 rounded text-sm">
          {JSON.stringify(logsResponse.data, null, 2)}
        </pre>
      </div>
    </>
  );
}
