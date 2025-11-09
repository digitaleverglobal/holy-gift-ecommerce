"use client";

import React, { useState, useMemo } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Users,
  Shield,
  Eye,
  Copy,
  Download,
  ArrowUpDown,
  Loader2,
  X,
} from "lucide-react";
import Link from "next/link";
import { IRole } from "../types/role.types";
import { Types } from "mongoose";
import { useRouter } from "next/navigation";
import { deleteRole, toggleRoleStatus } from "../lib/rolesMutation"; // Assuming deleteRole is moved to rolesMutation
import { toast } from "sonner";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";

type ExtendedRole = IRole & {
  usersCount?: number;
};

interface RolesListPageProps {
  roles: ExtendedRole[];
}

export default function RolesListPage({ roles }: RolesListPageProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [roleToDelete, setRoleToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState<string | null>(null);
  const router = useRouter();

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getPermissionCount = (permissions: Types.ObjectId[]) => {
    return permissions.length;
  };

  // Handle delete confirmation
  const handleDelete = async () => {
    if (!roleToDelete) return;
    setIsDeleting(true);
    try {
      const response = await deleteRole(roleToDelete);
      if (response.success) {
        toast.success("Role deleted successfully!");
        router.refresh(); // Refresh to update the list
      } else {
        toast.error(response.message || "Failed to delete role.");
      }
    } catch (error) {
      toast.error("An error occurred while deleting the role.");
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
      setRoleToDelete(null);
    }
  };

  // Handle status toggle
  const handleToggleStatus = async (roleId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    setIsTogglingStatus(roleId);
    try {
      const response = await toggleRoleStatus(roleId, newStatus);
      if (response.success) {
        toast.success(`Role status updated to ${newStatus}!`);
        router.refresh(); // Refresh to update the list
      } else {
        toast.error(response.message || "Failed to update role status.");
      }
    } catch (error) {
      toast.error("An error occurred while updating the role status.");
    } finally {
      setIsTogglingStatus(null);
    }
  };

  // Filter roles based on status only (search is handled by DataTable)
  const filteredRoles = useMemo(() => {
    return roles.filter((role) => {
      const matchesStatus =
        statusFilter === "all" || role.status === statusFilter;
      return matchesStatus;
    });
  }, [roles, statusFilter]);

  // Define columns for DataTable
  const columns: ColumnDef<ExtendedRole>[] = [
    {
      accessorKey: "role_name",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Role Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const role = row.original;
        return (
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{role.role_name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "permissions",
      header: "Permissions",
      cell: ({ row }) => {
        const role = row.original;
        return (
          <Badge variant="secondary" className="text-xs">
            {getPermissionCount(role.permissions as Types.ObjectId[])}{" "}
            permissions
          </Badge>
        );
      },
    },
    {
      accessorKey: "usersCount",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Users
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const role = row.original;
        return (
          <div className="flex items-center gap-1">
            <Users className="h-3 w-3 text-muted-foreground" />
            <span className="text-sm">{role.usersCount || 0}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const role = row.original;
        return (
          <Badge
            variant={role.status === "active" ? "default" : "secondary"}
            className={`text-xs ${
              role.status === "active"
                ? "bg-green-500 text-white"
                : "bg-red-500 text-white"
            }`}
          >
            {role.status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Created
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const role = row.original;
        return (
          <span className="text-sm text-muted-foreground">
            {formatDate(role.created_at)}
          </span>
        );
      },
    },
    {
      accessorKey: "updated_at",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Updated
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const role = row.original;
        return (
          <span className="text-sm text-muted-foreground">
            {formatDate(role.updated_at)}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const role = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/user-management/roles-permissions/view/${role._id}`
                  )
                }
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/user-management/roles-permissions/edit/${role._id}`
                  )
                }
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Role
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  handleToggleStatus(String(role._id), role.status)
                }
                disabled={isTogglingStatus === String(role._id)}
              >
                {isTogglingStatus === String(role._id) ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {role.status === "active"
                      ? "Deactivating..."
                      : "Activating..."}
                  </>
                ) : (
                  <>
                    {role.status === "active" ? (
                      <>
                        <X className="mr-2 h-4 w-4" />
                        Mark as Inactive
                      </>
                    ) : (
                      <>
                        <Shield className="mr-2 h-4 w-4" />
                        Mark as Active
                      </>
                    )}
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setRoleToDelete(String(role._id));
                  setIsDeleteDialogOpen(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Role
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Roles & Permissions
          </h1>
          <p className="text-muted-foreground">
            Manage user roles and their associated permissions
          </p>
        </div>{" "}
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.ROLE_PERMISSION.VIEW}
        >
          <Link href="/admin/user-management/roles-permissions/create-role">
            <Button className="">
              <Plus className="w-4 h-4 " />
              Add New Role
            </Button>
          </Link>
        </StrictUserPermissionsWrapper>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Roles</CardTitle>
            <Shield className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {roles.length}
            </div>
            <p className="text-xs text-muted-foreground">
              {roles.filter((r) => r.status === "active").length} active
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {roles.reduce((sum, role) => sum + (role.usersCount || 0), 0)}
            </div>
            <p className="text-xs text-muted-foreground">Across all roles</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Roles</CardTitle>
            <Badge
              variant="default"
              className="text-xs bg-purple-500 text-white"
            >
              Active
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {roles.filter((r) => r.status === "active").length}
            </div>
            <p className="text-xs text-muted-foreground">Currently in use</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500 cursor-pointer hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Permissions
            </CardTitle>
            <Eye className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {roles.length
                ? Math.round(
                    roles.reduce(
                      (sum, role) => sum + role.permissions.length,
                      0
                    ) / roles.length
                  )
                : 0}
            </div>
            <p className="text-xs text-muted-foreground">Per role</p>
          </CardContent>
        </Card>
      </div>

      {/* DataTable */}
      <Card className="gap-1">
        <CardHeader>
          <CardTitle>Roles Management</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={filteredRoles}
            searchKey="role_name"
            searchPlaceholder="Search roles..."
            customFilter={
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            }
          />
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="rounded-lg max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              Confirm Deletion
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Are you sure you want to delete this role? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              className="w-full sm:w-auto"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
