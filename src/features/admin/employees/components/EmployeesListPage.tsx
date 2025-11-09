"use client";

import { useState, useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Eye,
  Edit,
  Mail,
  MoreHorizontal,
  Shield,
  Phone,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { IAdmin } from "../../admins/types/admin.types";
import { AdminFilters } from "./AdminFilters";
import { adminService } from "../service/adminService";
import Pagination from "@/components/Shared/Pagination";
import { formatDate } from "../lib/utils";
import Link from "next/link";
import { PERMISSIONS } from "../../permission/lib/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";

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

  // Ensure rolesData is always an array
  const safeRolesData = Array.isArray(rolesData) ? rolesData : [];

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleDelete = async (id: string) => {
    setIsDeleting(true);
    try {
      const res = await adminService.delete(id);
      if (res.success) {
        toast.success("Admin deleted successfully!");
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete admin");
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
      setAdminToDelete(null);
    }
  };

  // Open delete confirmation dialog
  const openDeleteDialog = (id: string) => {
    setAdminToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const getStatusBadge = (isActive: boolean) => {
    return (
      <Badge
        variant={isActive ? "default" : "secondary"}
        className={`text-xs ${
          isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
        }`}
      >
        {isActive ? "Active" : "Inactive"}
      </Badge>
    );
  };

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
          <Link href="/admin/user-management/admins/create-admin">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Admin
            </Button>
          </Link>
        </div>
        {/* Filters */}
        <AdminFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleReset}
          roles={safeRolesData}
        />{" "}
        {/* Admin Table */}
        <Card className="shadow-sm border-0 ring-1 ring-gray-200 py-0">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <TableHead className="text-gray-800 min-w-[200px]">
                      Admin Info
                    </TableHead>
                    <TableHead className="text-gray-800 min-w-[120px]">
                      Role
                    </TableHead>
                    <TableHead className="text-gray-800 min-w-[100px]">
                      Status
                    </TableHead>
                    <TableHead className="text-gray-800 min-w-[150px]">
                      Created
                    </TableHead>
                    <TableHead className="text-gray-800 min-w-[120px]">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admins.map((admin, index) => (
                    <TableRow
                      key={admin._id?.toString() || index}
                      className={`hover:bg-blue-50 transition-all duration-200 border-b border-gray-100 ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                      }`}
                    >
                      {/* Admin Info */}
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border border-gray-200">
                            <AvatarImage
                              src={admin.image || ""}
                              alt={admin.name || admin.email || "Admin"}
                              className="object-cover"
                            />
                            <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium">
                              {(admin.name || admin.email || "A")
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .toUpperCase()
                                .slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 truncate">
                              {admin.name || "No Name"}
                            </p>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <Mail className="h-3 w-3" />
                              <span className="truncate">{admin.email}</span>
                            </div>
                            {admin.phone && (
                              <div className="flex items-center gap-1 text-xs text-gray-500">
                                <Phone className="h-3 w-3" />
                                <span>{admin.phone}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* Role */}
                      <TableCell className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-gray-400" />
                          <Badge
                            variant="outline"
                            className="text-xs capitalize border-gray-300 text-gray-700"
                          >
                            {(admin as any).admin_role
                              ? (admin as any).admin_role.role_name
                              : admin.role || "No Role"}
                          </Badge>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="py-4 px-4">
                        {getStatusBadge(admin.isActive ?? true)}
                      </TableCell>

                      {/* Created */}
                      <TableCell className="py-4 px-4">
                        <div className="text-sm text-gray-700">
                          {admin.createdAt
                            ? formatDate(admin.createdAt.toString())
                            : "N/A"}
                        </div>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="py-4 px-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            {/* <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/admin/user-management/admins/${admin._id}/activity`
                                )
                              }
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem> */}

                            <StrictUserPermissionsWrapper
                              permission={PERMISSIONS.ADMIN.MANAGE}
                            >
                              <DropdownMenuItem
                                onClick={() =>
                                  router.push(
                                    `/admin/user-management/admins/${admin._id}/edit`
                                  )
                                }
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Admin
                              </DropdownMenuItem>
                            </StrictUserPermissionsWrapper>

                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                openDeleteDialog(admin._id?.toString() || "")
                              }
                              className="text-red-600 hover:text-red-700"
                              disabled={admin.role === "superadmin"}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Admin
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="border-t-2 border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4">
              <Pagination
                pagination={pagination}
                currentPage={pagination.page}
                updateQuery={updateQuery}
              />
            </div>
          </CardContent>
        </Card>
        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the
                admin account and all associated data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => adminToDelete && handleDelete(adminToDelete)}
                className="bg-red-600 hover:bg-red-700"
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
