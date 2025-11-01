"use client";

import React, { useState, useEffect, useTransition, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import {
  Plus,
  Search,
  RotateCcw,
  Edit,
  Trash2,
  MoreHorizontal,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
import { formatDistanceToNow } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import Pagination from "@/components/Shared/Pagination";

import type {
  OfficeIpTableData,
  OfficeIpApiResponse,
} from "@/features/admin/ip-mobile-blocked/types/officeIpTypes";
import OfficeIpCreateDialog from "./OfficeIpCreateDialog";
import OfficeIpEditDialog from "./OfficeIpEditDialog";

interface OfficeIpTableProps {
  initialData?: OfficeIpApiResponse | null;
}

const OfficeIpTable: React.FC<OfficeIpTableProps> = ({
  initialData = null,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get("is_active") || "all";
  const search = searchParams.get("search") || "";

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<OfficeIpTableData | null>(
    null
  );
  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 300);
  const [isPending, startTransition] = useTransition();

  const officeIps = initialData?.data?.data || [];
  const pagination = initialData?.data?.pagination
    ? {
        page: initialData.data.pagination.currentPage,
        limit: initialData.data.pagination.limit,
        total: initialData.data.pagination.totalDocuments,
        totalPages: initialData.data.pagination.totalPages,
      }
    : {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      };

  // Helper to update query params
  const updateQuery = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      // Reset page to 1 when searching or filtering
      if (key !== "page") {
        params.delete("page");
      }

      // Preserve the tab parameter
      const currentTab = searchParams.get("tab");
      if (currentTab) {
        params.set("tab", currentTab);
      }

      startTransition(() => {
        router.push(`?${params.toString()}`, { scroll: false });
      });
    },
    [searchParams, router]
  );

  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("search", debouncedSearch);
    }
  }, [debouncedSearch, search, updateQuery]);

  const currentPage = Number(searchParams.get("page") || 1);

  const handleCreate = () => {
    setCreateDialogOpen(true);
  };

  const handleEdit = (item: OfficeIpTableData) => {
    setSelectedItem(item);
    setEditDialogOpen(true);
  };

  const handleDelete = (item: OfficeIpTableData) => {
    setSelectedItem(item);
    setDeleteDialogOpen(true);
  };

  const handleRefresh = () => {
    router.refresh();
  };

  const handleCreateSuccess = () => {
    setCreateDialogOpen(false);
    router.refresh();
  };

  const handleEditSuccess = () => {
    setEditDialogOpen(false);
    setSelectedItem(null);
    router.refresh();
  };

  const handleDeleteConfirm = async () => {
    if (!selectedItem) return;

    try {
      const response = await fetch(`/api/admin/office-ip/${selectedItem._id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (result.success) {
        setDeleteDialogOpen(false);
        setSelectedItem(null);
        router.refresh();
        toast.success("Office IP removed successfully");
      } else {
        throw new Error(result.message || "Failed to delete");
      }
    } catch (error) {
      console.error("Error deleting office IP:", error);
      toast.error("Failed to remove office IP");
    }
  };

  const columns: ColumnDef<OfficeIpTableData>[] = [
    {
      accessorKey: "ip_address",
      header: "IP Address",
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.ip_address}</span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <span className="max-w-xs truncate">
          {row.original.description || "N/A"}
        </span>
      ),
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.is_active ? "default" : "secondary"}>
          {row.original.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      accessorKey: "createdBy",
      header: "Created By",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.createdBy?.name || "N/A"}</span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDistanceToNow(new Date(row.original.createdAt), {
            addSuffix: true,
          })}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleEdit(item)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleDelete(item)}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Office IP Whitelist</h2>
          <p className="text-sm text-muted-foreground">
            Manage office IP addresses for admin access control
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isPending}
          >
            <RotateCcw
              className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`}
            />
          </Button>
          <Button onClick={handleCreate} className="w-fit">
            <Plus className="mr-2 h-4 w-4" />
            Add IP
          </Button>
        </div>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search IP address or description..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="max-w-sm"
              />
            </div>
            <div className="flex gap-2">
              <Select
                value={statusFilter}
                onValueChange={(v) => updateQuery("is_active", v)}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={officeIps} />
          {/* Pagination */}
          <Pagination
            pagination={pagination}
            currentPage={currentPage}
            updateQuery={updateQuery}
          />
        </CardContent>
      </Card>

      {/* Dialogs */}
      <OfficeIpCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSuccess={handleCreateSuccess}
      />

      {selectedItem && (
        <OfficeIpEditDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onSuccess={handleEditSuccess}
          item={selectedItem}
        />
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently remove the
              office IP address "{selectedItem?.ip_address}" from the whitelist.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OfficeIpTable;
