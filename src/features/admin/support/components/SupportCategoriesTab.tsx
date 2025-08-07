"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { Plus, Search } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  getSupportCategories,
  getSupportCategoriesSummary,
  SupportCategory,
  updateSupportCategory,
} from "../lib/api/support-categories";
import { toast } from "sonner";
import { AddSupportCategoryDialog } from "./AddSupportCategoryDialog";
import { ViewSupportCategoryDialog } from "./ViewSupportCategoryDialog";
import { EditSupportCategoryDialog } from "./EditSupportCategoryDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

export function SupportCategoriesTab() {
  const [categories, setCategories] = useState<SupportCategory[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<
    SupportCategory[]
  >([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    total_categories: 0,
    active_categories: 0,
    inactive_categories: 0,
    recent_categories: 0,
  });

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

  // Fetch data
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const [categoriesResponse, summaryResponse] = await Promise.all([
        getSupportCategories({
          page: 1,
          limit: 100,
          sort: "created_at",
          order: "desc",
        }),
        getSupportCategoriesSummary(),
      ]);

      setCategories(categoriesResponse.data.support_ticket_categories);
      setSummary(summaryResponse.data);
    } catch (error) {
      toast.error("Failed to fetch support categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Filter categories based on search term and status
  useEffect(() => {
    let filtered = categories.filter((category) =>
      category.category_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (category) => category.status === statusFilter
      );
    }

    setFilteredCategories(filtered);
  }, [searchTerm, statusFilter, categories]);

  const handleAddCategory = () => {
    fetchCategories();
    setIsAddDialogOpen(false);
    toast.success("Support category created successfully");
  };

  const handleEditCategory = () => {
    fetchCategories();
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

      fetchCategories();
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
      fetchCategories();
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">
            Loading support categories...
          </p>
        </div>
      </div>
    );
  }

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
        <Button onClick={() => setIsAddDialogOpen(true)} className="w-fit">
          <Plus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total_categories}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.active_categories}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Inactive Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.inactive_categories}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Recent Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.recent_categories}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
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
          <DataTable columns={columns} data={filteredCategories} />
        </CardContent>
      </Card>

      {/* Dialogs */}
      <AddSupportCategoryDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSuccess={handleAddCategory}
      />

      <ViewSupportCategoryDialog
        category={viewCategory}
        open={!!viewCategory}
        onOpenChange={(open) => !open && setViewCategory(null)}
      />

      <EditSupportCategoryDialog
        category={editCategory}
        open={!!editCategory}
        onOpenChange={(open) => !open && setEditCategory(null)}
        onSuccess={handleEditCategory}
      />

      <DeleteConfirmDialog
        item={deleteCategory}
        itemType="support category"
        open={!!deleteCategory}
        onOpenChange={(open) => !open && setDeleteCategory(null)}
        onConfirm={() =>
          deleteCategory && handleDeleteCategory(deleteCategory._id)
        }
      />
    </div>
  );
}
