"use client";

import React, { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { DataTable } from "@/components/ui/data-table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import Pagination from "@/components/Shared/Pagination";
import { format } from "date-fns";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { adminService } from "@/features/admin/employees/services/admin.service";

interface IAdminData {
  _id: string;
  name?: string;
  email: string;
  role: "admin" | "superadmin";
  admin_role?: {
    _id: string;
    role_name: string;
  };
  isActive: boolean;
  image?: string;
  phone?: string;
  employee_id?: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminDataTableProps {
  data: IAdminData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  updateQuery: (key: string, value: string | null | undefined) => void;
}

export function AdminDataTable({
  data,
  pagination,
  updateQuery,
}: AdminDataTableProps) {
  const router = useRouter();
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isBulkActionDialogOpen, setIsBulkActionDialogOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState<string | null>(null);
  const [bulkAction, setBulkAction] = useState<
    "activate" | "deactivate" | "delete" | null
  >(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Handle row selection
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedRows(data.map((admin) => admin._id));
    } else {
      setSelectedRows([]);
    }
  };

  const handleSelectRow = (adminId: string, checked: boolean) => {
    if (checked) {
      setSelectedRows((prev) => [...prev, adminId]);
    } else {
      setSelectedRows((prev) => prev.filter((id) => id !== adminId));
    }
  };

  const isAllSelected = selectedRows.length === data.length && data.length > 0;
  const isIndeterminate =
    selectedRows.length > 0 && selectedRows.length < data.length;

  // Handle single admin actions
  const handleSingleDelete = async (id: string) => {
    setIsProcessing(true);
    try {
      const res = await adminService.delete(id);
      if (res.success) {
        toast.success("Admin deleted successfully!");
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete admin");
    } finally {
      setIsProcessing(false);
      setIsDeleteDialogOpen(false);
      setAdminToDelete(null);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    setIsProcessing(true);
    try {
      const res = await adminService.updateStatus(id, !currentStatus);
      if (res.success) {
        toast.success(
          `Admin ${!currentStatus ? "activated" : "deactivated"} successfully!`
        );
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update admin status");
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle bulk actions
  const handleBulkAction = async () => {
    if (!bulkAction || selectedRows.length === 0) return;

    setIsProcessing(true);
    try {
      let res;
      switch (bulkAction) {
        case "activate":
          res = await adminService.bulkUpdateStatus(selectedRows, true);
          toast.success(
            `${selectedRows.length} admins activated successfully!`
          );
          break;
        case "deactivate":
          res = await adminService.bulkUpdateStatus(selectedRows, false);
          toast.success(
            `${selectedRows.length} admins deactivated successfully!`
          );
          break;
        case "delete":
          res = await adminService.bulkDelete(selectedRows);
          toast.success(`${selectedRows.length} admins deleted successfully!`);
          break;
      }

      setSelectedRows([]);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || `Failed to ${bulkAction} admins`);
    } finally {
      setIsProcessing(false);
      setIsBulkActionDialogOpen(false);
      setBulkAction(null);
    }
  };

  const openBulkActionDialog = (
    action: "activate" | "deactivate" | "delete"
  ) => {
    setBulkAction(action);
    setIsBulkActionDialogOpen(true);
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

  const columns: ColumnDef<IAdminData>[] = useMemo(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <div className="flex items-center space-x-2 cursor-pointer">
            <Checkbox
              checked={isAllSelected}
              ref={(el) => {
                if (el && el.querySelector("input")) {
                  (
                    el.querySelector("input") as HTMLInputElement
                  ).indeterminate = isIndeterminate;
                }
              }}
              onCheckedChange={handleSelectAll}
              aria-label="Select all"
              className="cursor-pointer"
            />
          </div>
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selectedRows.includes(row.original._id)}
            onCheckedChange={(checked) =>
              handleSelectRow(row.original._id, checked as boolean)
            }
            aria-label="Select row"
            className="cursor-pointer"
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: "admin",
        header: "Admin Info",
        cell: ({ row }) => {
          const admin = row.original;
          return (
            <div className="flex items-center space-x-3 min-w-[200px]">
              <Avatar className="h-10 w-10">
                <AvatarImage src={admin.image} alt={admin.name} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                  {admin.name
                    ? admin.name.charAt(0).toUpperCase()
                    : admin.email.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1">
                <p className="font-medium text-gray-900">
                  {admin.name || "No Name"}
                </p>
                {admin.employee_id && (
                  <p className="text-xs font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-100 rounded px-1.5 py-0.5 w-fit">
                    {admin.employee_id}
                  </p>
                )}
                <p className="text-sm text-gray-500">{admin.email}</p>
                {admin.phone && (
                  <p className="text-xs text-gray-400">{admin.phone}</p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "role",
        header: "Role",
        cell: ({ row }) => {
          const admin = row.original;
          return (
            <div className="min-w-[120px]">
              {admin.admin_role ? (
                <Badge variant="outline" className="text-xs">
                  {admin.admin_role.role_name}
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs capitalize">
                  {admin.role}
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "isActive",
        header: "Status",
        cell: ({ row }) => {
          const admin = row.original;
          return (
            <div className="min-w-[100px]">
              {getStatusBadge(admin.isActive)}
            </div>
          );
        },
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => {
          const admin = row.original;
          return (
            <div className="min-w-[150px]">
              <div className="text-sm text-gray-900">
                {format(new Date(admin.createdAt), "MMM dd, yyyy")}
              </div>
              <div className="text-xs text-gray-500">
                {format(new Date(admin.createdAt), "h:mm a")}
              </div>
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
            <div className="min-w-[120px]">
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.ADMIN.MANAGE}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <span className="sr-only">Open menu</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link
                        href={`/admin/user-management/admins/${admin._id}/edit`}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        handleToggleStatus(admin._id, admin.isActive)
                      }
                      disabled={isProcessing || admin.role === "superadmin"}
                    >
                      {admin.isActive ? (
                        <>
                          <UserX className="mr-2 h-4 w-4" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <UserCheck className="mr-2 h-4 w-4" />
                          Activate
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setAdminToDelete(admin._id);
                        setIsDeleteDialogOpen(true);
                      }}
                      disabled={admin.role === "superadmin"}
                      className="text-red-600"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </StrictUserPermissionsWrapper>
            </div>
          );
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [selectedRows, isAllSelected, isIndeterminate, isProcessing]
  );

  return (
    <div className="space-y-0">
      {/* Bulk Actions */}
      {selectedRows.length > 0 && (
        <div className="flex items-center justify-between p-2 bg-gradient-to-br from-amber-50 to-amber-200 border border-amber-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-amber-900">
              {selectedRows.length} admin{selectedRows.length > 1 ? "s" : ""}{" "}
              selected
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <StrictUserPermissionsWrapper permission={PERMISSIONS.ADMIN.MANAGE}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openBulkActionDialog("activate")}
                disabled={isProcessing}
                className="flex items-center"
              >
                <UserCheck className=" h-4 w-4" />
                Activate All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openBulkActionDialog("deactivate")}
                disabled={isProcessing}
                className="flex items-center"
              >
                <UserX className=" h-4 w-4" />
                Deactivate All
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => openBulkActionDialog("delete")}
                disabled={isProcessing}
                className="flex items-center"
              >
                <Trash2 className=" h-4 w-4" />
                Delete All
              </Button>
            </StrictUserPermissionsWrapper>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedRows([])}
            >
              Clear Selection
            </Button>
          </div>
        </div>
      )}

      {/* Data Table */}
      <DataTable columns={columns} data={data} />

      {/* Pagination */}
      <div className="flex justify-center  ">
        <Pagination
          pagination={pagination}
          currentPage={pagination.page}
          updateQuery={updateQuery}
        />
      </div>

      {/* Single Delete Confirmation Dialog */}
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
              onClick={() => adminToDelete && handleSingleDelete(adminToDelete)}
              className="bg-red-600 hover:bg-red-700"
              disabled={isProcessing}
            >
              {isProcessing ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Action Confirmation Dialog */}
      <AlertDialog
        open={isBulkActionDialogOpen}
        onOpenChange={setIsBulkActionDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bulkAction === "delete"
                ? "Delete Admins"
                : bulkAction === "activate"
                ? "Activate Admins"
                : "Deactivate Admins"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {bulkAction === "delete"
                ? `Are you sure you want to delete ${
                    selectedRows.length
                  } admin${
                    selectedRows.length > 1 ? "s" : ""
                  }? This action cannot be undone.`
                : `Are you sure you want to ${bulkAction} ${
                    selectedRows.length
                  } admin${selectedRows.length > 1 ? "s" : ""}?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkAction}
              className={
                bulkAction === "delete" ? "bg-red-600 hover:bg-red-700" : ""
              }
              disabled={isProcessing}
            >
              {isProcessing
                ? "Processing..."
                : bulkAction === "delete"
                ? "Delete"
                : bulkAction === "activate"
                ? "Activate"
                : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
