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
  Eye,
  FileText,
  ArrowUpDown,
  Loader2,
  X,
  CheckCircle,
  Image,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IStaticPage } from "../types/static-page.types";
import { staticPageService } from "../lib/staticPageService";

interface StaticPagesListPageProps {
  staticPages: IStaticPage[];
}

export default function StaticPagesListPage({
  staticPages,
}: StaticPagesListPageProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [pageToDelete, setPageToDelete] = useState<string | null>(null);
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

  const truncateContent = (content: string, length: number = 100) => {
    // Remove HTML tags and truncate
    const plainText = content.replace(/<[^>]*>/g, "");
    return plainText.length > length
      ? `${plainText.substring(0, length)}...`
      : plainText;
  };

  // Handle delete confirmation
  const handleDelete = async () => {
    if (!pageToDelete) return;
    setIsDeleting(true);
    try {
      const response = await staticPageService.delete(pageToDelete);
      if (response.success) {
        toast.success("Static page deleted successfully!");
        router.refresh(); // Refresh to update the list
      } else {
        toast.error(response.message || "Failed to delete static page.");
      }
    } catch (error) {
      toast.error("An error occurred while deleting the static page.");
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
      setPageToDelete(null);
    }
  };

  // Handle status toggle
  const handleToggleStatus = async (pageId: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    setIsTogglingStatus(pageId);
    try {
      const response = await staticPageService.toggleStatus(pageId, newStatus);
      if (response.success) {
        toast.success(
          `Page status updated to ${newStatus ? "active" : "inactive"}!`
        );
        router.refresh(); // Refresh to update the list
      } else {
        toast.error(response.message || "Failed to update page status.");
      }
    } catch (error) {
      toast.error("An error occurred while updating the page status.");
    } finally {
      setIsTogglingStatus(null);
    }
  };

  // Filter pages based on status only (search is handled by DataTable)
  const filteredPages = useMemo(() => {
    return staticPages.filter((page) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && page.is_active) ||
        (statusFilter === "inactive" && !page.is_active);
      return matchesStatus;
    });
  }, [staticPages, statusFilter]);

  // Define columns for DataTable
  const columns: ColumnDef<IStaticPage>[] = [
    {
      accessorKey: "page_title",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Page Title
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const page = row.original;
        return (
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <div className="flex flex-col">
              <span className="font-medium">{page.page_title}</span>
              <span className="text-xs text-muted-foreground">
                /{page.slug}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "content",
      header: "Content Preview",
      cell: ({ row }) => {
        const page = row.original;
        return (
          <div className="max-w-[300px]">
            <p className="text-sm text-muted-foreground truncate">
              {truncateContent(page.content)}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "cover_image",
      header: "Media",
      cell: ({ row }) => {
        const page = row.original;
        return (
          <div className="flex items-center gap-2">
            {page.cover_image && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Image className="h-3 w-3" />
                <span>Image</span>
              </div>
            )}
            {page.video_url && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Video className="h-3 w-3" />
                <span>Video</span>
              </div>
            )}
            {!page.cover_image && !page.video_url && (
              <span className="text-xs text-muted-foreground">No media</span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const page = row.original;
        return (
          <Badge
            variant={page.is_active ? "default" : "secondary"}
            className="text-xs"
          >
            {page.is_active ? "Active" : "Inactive"}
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
        const page = row.original;
        return (
          <span className="text-sm text-muted-foreground">
            {formatDate(page.created_at)}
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
        const page = row.original;
        return (
          <span className="text-sm text-muted-foreground">
            {formatDate(page.updated_at)}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const page = row.original;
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
                    `/admin/content-management/static-pages/view/${page._id}`
                  )
                }
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/content-management/static-pages/edit/${page._id}`
                  )
                }
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Page
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  handleToggleStatus(String(page._id), page.is_active)
                }
                disabled={isTogglingStatus === String(page._id)}
              >
                {isTogglingStatus === String(page._id) ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {page.is_active ? "Deactivating..." : "Activating..."}
                  </>
                ) : (
                  <>
                    {page.is_active ? (
                      <>
                        <X className="mr-2 h-4 w-4" />
                        Mark as Inactive
                      </>
                    ) : (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Mark as Active
                      </>
                    )}
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setPageToDelete(String(page._id));
                  setIsDeleteDialogOpen(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Page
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
            Static Pages Management
          </h1>
          <p className="text-muted-foreground">
            Manage your website&apos;s static pages like About Us, Contact,
            Privacy Policy, etc.
          </p>
        </div>
        <Link href="/admin/content-management/static-pages/create">
          <Button className="">
            <Plus className="w-4 h-4 " />
            Add New Page
          </Button>
        </Link>
      </div>

      {/* DataTable */}
      <Card className="gap-1">
        <CardHeader>
          <CardTitle>Pages Management</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={filteredPages}
            searchKey="page_title"
            searchPlaceholder="Search pages..."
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
              Are you sure you want to delete this static page? This action
              cannot be undone and the page will be permanently removed from
              your website.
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
