"use client";

import { useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Shield } from "lucide-react";
import Link from "next/link";
import { IAdmin } from "../../admins/types/admin.types";
import { AdminFilters } from "./AdminFilters";
import { AdminDataTable } from "./AdminDataTable";
import Pagination from "@/components/Shared/Pagination";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

interface AdminsData {
  users: IAdmin[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

interface Role {
  _id: string;
  role_name: string;
}

interface EmployeesListPageProps {
  adminsData: AdminsData;
  rolesData: Role[];
}

export default function EmployeesListPage({
  adminsData,
  rolesData = [], // Default to empty array
}: EmployeesListPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { users: admins, pagination } = adminsData;
  const [isPending, startTransition] = useTransition();

  // Transform admins data to match AdminDataTable interface
  const transformedAdmins = admins.map((admin) => ({
    _id: admin._id.toString(),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    admin_role: admin.admin_role
      ? {
          _id:
            typeof admin.admin_role === "object" &&
            "role_name" in admin.admin_role
              ? admin.admin_role._id.toString()
              : admin.admin_role.toString(),
          role_name:
            typeof admin.admin_role === "object" &&
            "role_name" in admin.admin_role
              ? admin.admin_role.role_name
              : "",
        }
      : undefined,
    isActive: admin.isActive,
    image: admin.image,
    phone: admin.phone,
    createdAt:
      admin.createdAt instanceof Date
        ? admin.createdAt.toISOString()
        : typeof admin.createdAt === "string"
        ? admin.createdAt
        : new Date(admin.createdAt).toISOString(),
    updatedAt:
      admin.updatedAt instanceof Date
        ? admin.updatedAt.toISOString()
        : typeof admin.updatedAt === "string"
        ? admin.updatedAt
        : new Date(admin.updatedAt).toISOString(),
  }));

  // Ensure rolesData is always an array
  const safeRolesData = Array.isArray(rolesData) ? rolesData : [];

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
        ? `/admin/user-management/admins?${params.toString()}`
        : "/admin/user-management/admins";

      router.push(newUrl, { scroll: false });
    },
    [searchParams, router]
  );

  // Create filters object from search params
  const filters = {
    search: searchParams.get("search") || "",
    role: searchParams.get("role") || "",
    status: searchParams.get("status") || "",
  };

  // Handle filter changes
  const handleFiltersChange = useCallback(
    (newFilters: typeof filters) => {
      const params = new URLSearchParams();

      // Add filters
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

      // Navigate with new filters
      startTransition(() => {
        const newUrl = params.toString()
          ? `/admin/user-management/admins?${params.toString()}`
          : "/admin/user-management/admins";
        router.push(newUrl, { scroll: false });
      });
    },
    [router]
  );

  const handleReset = useCallback(() => {
    router.push("/admin/user-management/admins", { scroll: false });
  }, [router]);

  // Handle empty state
  if (admins.length === 0) {
    return (
      <div className="min-h-screen">
        <div className="w-full mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Admin Management
              </h1>
              <p className="text-gray-600">Manage and monitor admin accounts</p>
            </div>

            <StrictUserPermissionsWrapper permission={PERMISSIONS.ADMIN.MANAGE}>
              <Link href="/admin/user-management/admins/create-admin">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Admin
                </Button>
              </Link>
            </StrictUserPermissionsWrapper>
          </div>

          {/* Filters */}
          <AdminFilters
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onReset={handleReset}
            roles={safeRolesData}
          />

          <Card>
            <CardContent className="py-8">
              <div className="text-center text-gray-500">
                <Shield className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium mb-2">No admins found</h3>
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Admin Management
            </h1>
            <p className="text-gray-600">Manage and monitor admin accounts</p>
          </div>
          <StrictUserPermissionsWrapper permission={PERMISSIONS.ADMIN.MANAGE}>
            <Link href="/admin/user-management/admins/create-admin">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Admin
              </Button>
            </Link>
          </StrictUserPermissionsWrapper>
        </div>

        {/* Filters */}
        <AdminFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleReset}
          roles={safeRolesData}
        />

        {/* Admin Data Table with Mass Actions */}
        <Card className="shadow-sm border-0 ring-1 ring-gray-200 py-0">
          <CardContent className="p-6">
            <AdminDataTable data={transformedAdmins} pagination={pagination} />
          </CardContent>
        </Card>

        {/* Pagination */}
        <div className="flex justify-center">
          <Pagination
            pagination={pagination}
            currentPage={pagination.page}
            updateQuery={updateQuery}
          />
        </div>
      </div>
    </div>
  );
}
