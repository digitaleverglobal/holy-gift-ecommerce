"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EmployeesStatsCards from "./EmployeesStatsCards";
import EmployeesFilters from "./EmployeesFilters";
import EmployeesDataTable from "./EmployeesDataTable";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import {
  MoreHorizontal,
  Edit,
  Trash2,
  Shield,
  Eye,
  ArrowUpDown,
  Phone,
  Mail,
  UserPlus,
  Loader2,
} from "lucide-react";
import { adminService } from "../service/adminService";
import { toast } from "sonner";
import { IAdmin } from "../../admins/types/admin.types";

export default function EmployeesListPage({ admins }: { admins: IAdmin[] }) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("name");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const router = useRouter();

  // Filter admins based on status and role
  const filteredAdmins = useMemo(() => {
    if (!admins?.length) return [];

    let filtered = admins.filter((admin) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && !!admin.isActive) ||
        (statusFilter === "inactive" && !admin.isActive);
      const matchesRole = roleFilter === "all" || admin.role === roleFilter;
      return matchesStatus && matchesRole;
    });

    // Sort admins
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return (a.name || "").localeCompare(b.name || "");
        case "role":
          return (a.role || "").localeCompare(b.role || "");
        case "created":
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
        default:
          return 0;
      }
    });

    return filtered;
  }, [admins, statusFilter, roleFilter, sortBy]);

  // Get unique roles for filter
  const uniqueRoles = Array.from(
    new Set((admins || []).map((admin) => admin.role))
  );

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

  // Define columns for DataTable
  const columns: ColumnDef<IAdmin>[] = [
    {
      accessorKey: "name",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium text-gray-700 hover:text-gray-900"
        >
          Admin Info
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border border-gray-200">
              <AvatarImage
                src={admin.image || ""}
                alt={admin.name || admin.email || "Admin"}
                className="object-cover"
              />
              {/* <AvatarFallback>
                {(admin.name || admin.email || "A")
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback> */}
            </Avatar>
            <div className="min-w-0">
              <p className="font-medium text-gray-900 truncate">{admin.name}</p>
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Mail className="h-3 w-3" />
                <span className="truncate">{admin.email}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Phone className="h-3 w-3" />
                <span>{admin.phone}</span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "admin_role",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium text-gray-700 hover:text-gray-900"
        >
          Role
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const admin = row.original as unknown as {
          admin_role: { role_name: string } | null;
        };
        return (
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-gray-400" />
            <Badge
              variant="outline"
              className="text-xs capitalize border-gray-300 text-gray-700"
            >
              {admin.admin_role ? admin.admin_role.role_name : "No Role"}
            </Badge>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-gray-100">
                <MoreHorizontal className="h-4 w-4 text-gray-500" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-white shadow-sm">
              <DropdownMenuLabel className="text-gray-700">
                Actions
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/user-management/admins/${admin._id}/activity`
                  )
                }
                className="text-gray-700 hover:bg-gray-100"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  router.push(`/admin/user-management/admins/${admin._id}/edit`)
                }
                className="text-gray-700 hover:bg-gray-100"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Admin
              </DropdownMenuItem>
              <DropdownMenuItem className="text-gray-700 hover:bg-gray-100">
                <Mail className="mr-2 h-4 w-4" />
                Send Email
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => openDeleteDialog(String(admin?._id))}
                className="text-red-600 hover:bg-red-50"
                disabled={admin.role === "superadmin" || isDeleting}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Admin
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="container mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Admin Management
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage admin users and their permissions
          </p>
        </div>
        <Link href="/admin/user-management/admins/create-admin">
          <Button className="bg-blue-600 text-white hover:bg-blue-700 rounded-md">
            <UserPlus className="w-4 h-4 mr-2" />
            Add New Admin
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <EmployeesStatsCards adminsData={admins} uniqueRoles={uniqueRoles} />

      {/* Filters Section */}
      <EmployeesFilters
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        roleFilter={roleFilter}
        setRoleFilter={setRoleFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
        uniqueRoles={uniqueRoles}
      />

      {/* DataTable */}
      <EmployeesDataTable
        columns={columns}
        data={filteredAdmins}
        filteredCount={filteredAdmins.length}
        totalCount={admins.length}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent className="bg-white rounded-lg shadow-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-semibold text-gray-900">
              Are you sure?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-gray-600">
              This action cannot be undone. This will permanently delete the
              admin account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-gray-300 text-gray-700 hover:bg-gray-100 rounded-md">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => adminToDelete && handleDelete(adminToDelete)}
              className="bg-red-600 text-white hover:bg-red-700 rounded-md"
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Confirm Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
