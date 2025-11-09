"use client";

import { useState, useEffect, Suspense, use } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { Plus, Search } from "lucide-react";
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
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  deleteSupportCategory,
  updateSupportCategory,
} from "../../lib/api/support-categories";
import { toast } from "sonner";
import { AddSupportCategoryDialog } from "./AddSupportCategoryDialog";
import { ViewSupportCategoryDialog } from "./ViewSupportCategoryDialog";
import { EditSupportCategoryDialog } from "./EditSupportCategoryDialog";
import { DeleteConfirmDialog } from "../DeleteConfirmDialog";
import SupportCategorySummary from "./SupportCategorySummary";
import { useDebounce } from "@/hook/useDebounce";
import { useRouter, useSearchParams } from "next/navigation";
import SupportCategorySummarySkeleton from "../skeletons/SupportCategorySummarySkeleton";
import {
  SupportCategoriesPartialResponse,
  SupportCategory,
  SupportCategorySummaryResponse,
} from "../../types/supportCategoryTypes";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export function SupportCategoriesTab({
  supportCategoryResponse,
  supportCategorySummaryResponse,
}: {
  supportCategoryResponse: SupportCategoriesPartialResponse;
  supportCategorySummaryResponse: Promise<SupportCategorySummaryResponse>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";
  const currentPage = Number(searchParams.get("page") || 1);

  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewCategory, setViewCategory] = useState<SupportCategory | null>(
    null
  );
  const [editCategory, setEditCategory] = useState<SupportCategory | null>(
    null
  );
  const [deleteCategory, setDeleteCategory] = useState<SupportCategory | null>(
    null
  );
  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 300);

  const categories = supportCategoryResponse.support_ticket_categories;
  const pagination = supportCategoryResponse.pagination;

  // Update query params
  const updateQuery = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    // Reset page to 1 when searching or filtering (but not when changing page itself)
    if (key !== "page") {
      params.delete("page");
    }

    router.push(`?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("search", debouncedSearch);
    }
  }, [debouncedSearch, search]);

  const handleAddCategory = () => {
    router.refresh(); // Trigger server-side re-fetch
    setIsAddDialogOpen(false);
    toast.success("Support category created successfully");
  };

  const handleEditCategory = () => {
    router.refresh();
    setEditCategory(null);
    toast.success("Support category updated successfully");
  };

  const handleToggleStatus = async (category: SupportCategory) => {
    try {
      const newStatus = category.status === "active" ? "inactive" : "active";
      await updateSupportCategory(category._id, {
        category_name: category.category_name,
        status: newStatus,
      });
      router.refresh();
      toast.success(
        `Category ${
          newStatus === "active" ? "activated" : "deactivated"
        } successfully`
      );
    } catch (error) {
      toast.error("Failed to update category status");
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    try {
      await deleteSupportCategory(categoryId);
      router.refresh();
      setDeleteCategory(null);
      toast.success("Support category deleted successfully");
    } catch (error) {
      toast.error("Failed to delete support category");
    }
  };

  const columns: ColumnDef<SupportCategory>[] = [
    {
      accessorKey: "category_name",
      header: "Category Name",
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue("category_name")}</div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        return (
          <Badge
            variant={status === "active" ? "default" : "secondary"}
            className="capitalize"
          >
            {status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: "Created",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"));
        return (
          <div className="text-sm text-muted-foreground">
            {date.toLocaleDateString()}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const category = row.original;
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
              <DropdownMenuItem onClick={() => setViewCategory(category)}>
                <Eye className="mr-2 h-4 w-4" />
                View
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleToggleStatus(category)}>
                {category.status === "active" ? (
                  <>
                    <ToggleLeft className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <ToggleRight className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setEditCategory(category)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteCategory(category)}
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
          <h2 className="text-xl font-semibold">Support Categories</h2>
          <p className="text-sm text-muted-foreground">
            Manage support ticket categories to organize customer inquiries
            effectively.
          </p>
        </div>

        <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
          <Button onClick={() => setIsAddDialogOpen(true)} className="w-fit">
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </StrictUserPermissionsWrapper>
      </div>

      {/* Stats Cards */}
      <Suspense fallback={<SupportCategorySummarySkeleton />}>
        <SupportCategorySummary
          supportCategorySummaryResponse={supportCategorySummaryResponse}
        />
      </Suspense>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search categories..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="max-w-sm"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => updateQuery("status", v)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={categories} />
          {/* Pagination */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-4">
            <div className="text-sm text-muted-foreground">
              {(() => {
                const start = (pagination.page - 1) * pagination.limit + 1;
                const end = Math.min(
                  pagination.page * pagination.limit,
                  pagination.total
                );
                return `Showing ${start} to ${end} of ${pagination.total} results`;
              })()}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => updateQuery("page", String(currentPage - 1))}
              >
                Prev
              </Button>
              <span className="text-sm font-medium">{currentPage}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= pagination.totalPages}
                onClick={() => updateQuery("page", String(currentPage + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}

      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
        <AddSupportCategoryDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
          onSuccess={handleAddCategory}
        />
      </StrictUserPermissionsWrapper>

      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
        <ViewSupportCategoryDialog
          category={viewCategory}
          open={!!viewCategory}
          onOpenChange={(open) => !open && setViewCategory(null)}
        />
      </StrictUserPermissionsWrapper>

      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
        <EditSupportCategoryDialog
          category={editCategory}
          open={!!editCategory}
          onOpenChange={(open) => !open && setEditCategory(null)}
          onSuccess={handleEditCategory}
        />
      </StrictUserPermissionsWrapper>

      <StrictUserPermissionsWrapper permission={PERMISSIONS.SUPPORT.MANAGE}>
        <DeleteConfirmDialog
          item={deleteCategory}
          itemType="support category"
          open={!!deleteCategory}
          onOpenChange={(open) => !open && setDeleteCategory(null)}
          onConfirm={() =>
            deleteCategory && handleDeleteCategory(deleteCategory._id)
          }
        />
      </StrictUserPermissionsWrapper>
    </div>
  );
}
