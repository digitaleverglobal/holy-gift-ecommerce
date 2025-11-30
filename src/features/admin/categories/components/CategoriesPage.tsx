"use client";

import { useState, Suspense, use } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ImageIcon,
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
import { ViewCategoryDialog } from "./ViewCategoryDialog";
import { EditCategoryDialog } from "./EditCategoryDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { AddCategoryDialog } from "./AddCategoryDialog";
import { DataTable } from "@/components/ui/data-table";
import { toast } from "sonner";
import { ICategoriesResponse, ICategory } from "../types/categoryType";
import { Skeleton } from "@/components/ui/skeleton";
import { deleteCategoryById } from "../server/action/deleteCategory";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useRouter } from "next/navigation";
import { IUserSession, useHasPermission } from "@/hook/useHasPermission";

interface CategoriesPageProps {
  categoriesPromise: Promise<ICategoriesResponse>;
  user: IUserSession;
}

function CategoriesContent({ categoriesPromise, user }: CategoriesPageProps) {
  const categoriesResponse = use(categoriesPromise);
  const categories = categoriesResponse.data.categories || [];
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewCategory, setViewCategory] = useState<ICategory | null>(null);
  const [editCategory, setEditCategory] = useState<ICategory | null>(null);
  const [deleteCategory, setDeleteCategory] = useState<ICategory | null>(null);
  const [deleteCategoryLoading, setDeleteCategoryLoading] = useState(false);
  //multiple permissions check

  // client-side filter only
  const filteredCategories = categories.filter((category) =>
    category.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeleteCategory = async (categoryId: string) => {
    setDeleteCategoryLoading(true);
    try {
      const res = await deleteCategoryById(categoryId);
      if (!res.status) {
        toast.error(res.message || "Failed to delete category");
        setDeleteCategoryLoading(false);
        return;
      }

      toast.success("Category deleted successfully");
      setDeleteCategory(null);
      router.refresh(); // Refresh the page to get updated data
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error("Failed to delete category");
    } finally {
      setDeleteCategoryLoading(false);
    }
  };

  const columns: ColumnDef<ICategory>[] = [
    {
      accessorKey: "image_url",
      header: "Image",
      cell: ({ row }) => {
        const imageUrl = row.getValue("image_url") as string;
        return imageUrl ? (
          <img
            src={getFullUrl(imageUrl)}
            alt={row.original.title}
            className="w-12 h-12 rounded-lg object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center">
            <ImageIcon className="w-6 h-6 text-gray-400" />
          </div>
        );
      },
    },
    {
      accessorKey: "title",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Title
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue("title")}</div>
      ),
    },
    {
      accessorKey: "slug",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Slug
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => (
        <Badge variant="secondary" className="font-mono text-xs">
          {row.getValue("slug")}
        </Badge>
      ),
    },
    {
      accessorKey: "short_description",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Short Description
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const description = row.getValue("short_description") as string;
        return (
          <div className="max-w-[300px] truncate text-sm text-muted-foreground">
            {description || "No description"}
          </div>
        );
      },
    },
    {
      accessorKey: "productCount",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Total Products
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const count = row.getValue("productCount") as number;
        return (
          <div className="text-center">
            <Badge variant="outline" className="font-semibold">
              {count || 0}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Created
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("createdAt"));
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
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setViewCategory(category)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setEditCategory(category)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  if (category.productCount && category.productCount > 0) {
                    toast.error(
                      `Cannot delete category. It has ${
                        category.productCount
                      } product${
                        category.productCount > 1 ? "s" : ""
                      } associated with it.`
                    );
                    return;
                  }
                  setDeleteCategory(category);
                }}
                disabled={
                  !!(category.productCount && category.productCount > 0)
                }
                className={`cursor-pointer ${
                  category.productCount && category.productCount > 0
                    ? "opacity-50 cursor-not-allowed"
                    : "text-destructive"
                }`}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
                {category.productCount && category.productCount > 0 ? (
                  <span className="ml-auto text-xs text-muted-foreground">
                    ({category.productCount} products)
                  </span>
                ) : null}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className=" mx-auto ">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Categories
            </h1>
            <p className="text-muted-foreground">
              Manage your content categories and organize your content
              effectively.
            </p>
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="w-fit cursor-pointer"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </div>

        {/* Search and Table */}
        <Card className="gap-0">
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search categories by title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>
          </CardHeader>
          <CardContent>
            <DataTable columns={columns} data={filteredCategories} />
          </CardContent>
        </Card>
      </div>

      <AddCategoryDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      />

      <ViewCategoryDialog
        category={viewCategory}
        open={!!viewCategory}
        onOpenChange={(open) => !open && setViewCategory(null)}
      />

      <EditCategoryDialog
        category={editCategory}
        open={!!editCategory}
        onOpenChange={(open) => !open && setEditCategory(null)}
      />

      <DeleteConfirmDialog
        category={deleteCategory}
        open={!!deleteCategory}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteCategory(null);
            setDeleteCategoryLoading(false);
          }
        }}
        onConfirm={() => {
          if (deleteCategory && deleteCategory._id) {
            handleDeleteCategory(deleteCategory._id);
          }
        }}
        isLoading={deleteCategoryLoading}
      />
    </div>
  );
}

function CategoriesSkeleton() {
  return (
    <div className=" mx-auto">
      <div className="space-y-6">
        {/* Header Skeleton */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Skeleton className="h-9 w-48 mb-2" />
            <Skeleton className="h-5 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        {/* Search and Table Skeleton */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-10 w-64" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-6 gap-4">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-20" />
              </div>
              {[...Array(5)].map((_, index) => (
                <div key={index} className="grid grid-cols-6 gap-4 py-2">
                  <Skeleton className="h-12 w-12 rounded-lg" />
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-8" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function CategoriesPage({
  categoriesPromise,
  user,
}: CategoriesPageProps) {
  return (
    <Suspense fallback={<CategoriesSkeleton />}>
      <CategoriesContent categoriesPromise={categoriesPromise} user={user} />
    </Suspense>
  );
}
