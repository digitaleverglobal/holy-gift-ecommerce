"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  FileText,
  Filter,
  Search,
  UserCheck,
  Clock,
  CheckCircle,
  Copy,
  XCircle,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  employeeRequestService,
  EmployeeRequest,
} from "../service/employeeRequestService";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { format } from "date-fns";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface EmployeeRequestsListPageProps {
  initialData?: {
    requests: EmployeeRequest[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}

export default function EmployeeRequestsListPage({
  initialData,
}: EmployeeRequestsListPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [requests, setRequests] = useState<EmployeeRequest[]>(
    initialData?.requests || [],
  );
  const [pagination, setPagination] = useState(
    initialData?.pagination || {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrev: false,
    },
  );
  const [isLoading, setIsLoading] = useState(false);

  // Get filters from search params
  const filters = {
    search: searchParams.get("search") || "",
    status: searchParams.get("status") || "all",
  };

  // Fetch data function
  const fetchData = async (newFilters: typeof filters) => {
    setIsLoading(true);
    try {
      const response = await employeeRequestService.getAll({
        page: 1,
        limit: 10,
        search: newFilters.search || undefined,
        status: newFilters.status === "all" ? undefined : newFilters.status,
      });

      if (response.success) {
        setRequests(response.data.requests);
        setPagination(response.data.pagination);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch requests");
    } finally {
      setIsLoading(false);
    }
  };

  // The topbar SSE client forwards domain events inside this browser tab.
  // If this page is already open, refresh the table without a manual reload.
  useEffect(() => {
    const handleNotification = (event: Event) => {
      const notification = (event as CustomEvent<{ type?: string }>).detail;
      if (notification?.type === "employee_request.created") {
        void fetchData({
          search: searchParams.get("search") || "",
          status: searchParams.get("status") || "all",
        });
      }
    };

    window.addEventListener("admin-notification", handleNotification);
    return () =>
      window.removeEventListener("admin-notification", handleNotification);
  }, [searchParams]);

  // Update URL with new search params
  const updateQuery = useCallback(
    (key: string, value: string | null | undefined) => {
      const params = new URLSearchParams(searchParams.toString());

      if (!value || value === null || value === undefined) {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      // Reset to page 1 when changing filters (except when changing page)
      if (key !== "page") {
        params.delete("page");
      }

      const newUrl = params.toString()
        ? `/admin/user-management/employee-requests?${params.toString()}`
        : "/admin/user-management/employee-requests";

      router.push(newUrl, { scroll: false });
    },
    [searchParams, router],
  );

  // Handle filter changes
  const handleFiltersChange = useCallback(
    (newFilters: typeof filters) => {
      const params = new URLSearchParams();

      Object.entries(newFilters).forEach(([key, value]) => {
        if (
          typeof value === "string" &&
          value &&
          value !== "all" &&
          value !== ""
        ) {
          params.set(key, value);
        }
      });

      startTransition(() => {
        const newUrl = params.toString()
          ? `/admin/user-management/employee-requests?${params.toString()}`
          : "/admin/user-management/employee-requests";
        router.push(newUrl, { scroll: false });
      });
    },
    [router],
  );

  const handleReset = () => {
    router.push("/admin/user-management/employee-requests", { scroll: false });
  };

  const handleCopyFormLink = async () => {
    const baseUrl = (
      process.env.NEXT_PUBLIC_BASE_URL || window.location.origin
    ).replace(/\/$/, "");
    const formUrl = `${baseUrl}/employee-registration`;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(formUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = formUrl;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        const copied = document.execCommand("copy");
        textArea.remove();

        if (!copied) throw new Error("Copy command failed");
      }

      toast.success("Employee registration form link copied");
    } catch {
      toast.error("Failed to copy the form link");
    }
  };

  // Status counts
  const statusCounts = requests.reduce(
    (acc, req) => {
      acc[req.status] = (acc[req.status] || 0) + 1;
      return acc;
    },
    { pending: 0, approved: 0, rejected: 0 },
  );

  // Handle empty state
  if (requests.length === 0 && !isLoading) {
    return (
      <div className="min-h-screen">
        <div className="w-full mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Employee Requests
              </h1>
              <p className="text-gray-600">
                Manage employee registration requests
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleCopyFormLink}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy form link
            </Button>
          </div>

          {/* Filters */}
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search by name or email..."
                      value={filters.search}
                      onChange={(e) => {
                        const value = e.target.value;
                        updateQuery("search", value || null);
                        fetchData({ ...filters, search: value });
                      }}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="w-full sm:w-48">
                  <Select
                    value={filters.status}
                    onValueChange={(value) => {
                      updateQuery("status", value === "all" ? null : value);
                      fetchData({ ...filters, status: value });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-8">
              <div className="text-center text-gray-500">
                <FileText className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium mb-2">No requests found</h3>
                <p className="text-sm">
                  Try adjusting your search criteria or filters.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="w-full mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Employee Requests
            </h1>
            <p className="text-gray-600">
              Manage employee registration requests
            </p>
          </div>
          <Button type="button" variant="outline" onClick={handleCopyFormLink}>
            <Copy className="mr-2 h-4 w-4" />
            Copy form link
          </Button>
        </div>

        {/* Status Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Clock className="h-8 w-8 text-amber-600" />
                <div>
                  <p className="text-2xl font-bold text-amber-900">
                    {statusCounts.pending}
                  </p>
                  <p className="text-sm text-amber-700">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-green-900">
                    {statusCounts.approved}
                  </p>
                  <p className="text-sm text-green-700">Approved</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <XCircle className="h-8 w-8 text-red-600" />
                <div>
                  <p className="text-2xl font-bold text-red-900">
                    {statusCounts.rejected}
                  </p>
                  <p className="text-sm text-red-700">Rejected</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="border border-gray-200 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by name or email..."
                    value={filters.search}
                    onChange={(e) => {
                      const value = e.target.value;
                      updateQuery("search", value || null);
                      fetchData({ ...filters, search: value });
                    }}
                    className="pl-10"
                    disabled={isLoading}
                  />
                </div>
              </div>
              <div className="w-full sm:w-48">
                <Select
                  value={filters.status}
                  onValueChange={(value) => {
                    updateQuery("status", value === "all" ? null : value);
                    fetchData({ ...filters, status: value });
                  }}
                  disabled={isLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Requests List */}
        <div className="space-y-4">
          {isLoading ? (
            <Card>
              <CardContent className="p-8">
                <div className="text-center text-gray-500">
                  <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-sm mt-4">Loading requests...</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            requests.map((request) => (
              <Card
                key={request._id}
                className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <Avatar className="h-12 w-12 border-2 border-gray-200">
                        <AvatarImage
                          src={request.image}
                          alt={request.fullName}
                        />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                          {request.fullName
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="font-semibold text-gray-900">
                            {request.fullName}
                          </h3>
                          <RequestStatusBadge status={request.status} />
                        </div>
                        <p className="text-sm text-gray-600">{request.email}</p>
                        <div className="flex items-center gap-4 mt-2 flex-wrap">
                          <span className="text-xs text-gray-500">
                            📱 {request.phone}
                          </span>
                          <span className="text-xs text-gray-500">
                            💼 {request.positionApplied}
                          </span>
                          <span className="text-xs text-gray-500">
                            🏢 {request.department}
                          </span>
                          <span className="text-xs text-gray-500">
                            📅{" "}
                            {format(
                              new Date(request.createdAt),
                              "MMM dd, yyyy",
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StrictUserPermissionsWrapper
                        permission={PERMISSIONS.EMPLOYEE_REQUEST.APPROVE}
                      >
                        {request.status === "pending" && (
                          <Link
                            href={`/admin/user-management/employee-requests/${request._id}/approve`}
                          >
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                            >
                              <UserCheck className="h-4 w-4 mr-1" />
                              Review
                            </Button>
                          </Link>
                        )}
                        {request.status !== "pending" && (
                          <Link
                            href={`/admin/user-management/employee-requests/${request._id}/approve`}
                          >
                            <Button size="sm" variant="outline">
                              View Details
                            </Button>
                          </Link>
                        )}
                      </StrictUserPermissionsWrapper>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrev || isLoading}
              onClick={() => {
                const newPage = pagination.page - 1;
                updateQuery("page", newPage.toString());
              }}
            >
              Previous
            </Button>
            <span className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNext || isLoading}
              onClick={() => {
                const newPage = pagination.page + 1;
                updateQuery("page", newPage.toString());
              }}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
