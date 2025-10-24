"use client";

import React, { useState, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Link2,
  MoreHorizontal,
  ArrowUpDown,
  CheckCircle,
  X,
  Loader2,
} from "lucide-react";
import { NavbarResponse, INavbarItem } from "../types/navbar.types";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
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
import { toast } from "sonner";
import NavbarModal from "./NavbarModal";
import { useRouter } from "next/navigation";

interface NavbarPageProps {
  navbarResponse: NavbarResponse;
}

const NavbarPage: React.FC<NavbarPageProps> = ({ navbarResponse }) => {
  const [navbarItems, setNavbarItems] = useState<INavbarItem[]>(
    navbarResponse.data.navbar_items || []
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNavbarItem, setEditingNavbarItem] =
    useState<INavbarItem | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState<string | null>(null);
  const router = useRouter();
  const handleAddNew = useCallback(() => {
    setEditingNavbarItem(null);
    setIsModalOpen(true);
  }, []);

  const handleEdit = useCallback((navbarItem: INavbarItem) => {
    setEditingNavbarItem(navbarItem);
    setIsModalOpen(true);
  }, []);

  const handleDelete = useCallback(async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/admin/navbar/${itemToDelete}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete navbar item");
      }

      setNavbarItems((prev) => prev.filter((item) => item.id !== itemToDelete));
      toast.success("Navbar item deleted successfully");
      router.refresh();
    } catch (error) {
      toast.error("Failed to delete navbar item");
      console.error("Delete error:", error);
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
      setItemToDelete(null);
    }
  }, [itemToDelete, router]);

  const handleToggleActive = useCallback(
    async (item: INavbarItem) => {
      setIsTogglingStatus(item.id);
      try {
        const response = await fetch(`/api/admin/navbar/${item.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_active: !item.is_active,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to update navbar item");
        }

        const responseData = await response.json();

        if (responseData.status) {
          setNavbarItems((prev) =>
            prev.map((navItem) =>
              navItem.id === item.id
                ? { ...navItem, is_active: !navItem.is_active }
                : navItem
            )
          );
          toast.success(
            `Navbar item ${
              !item.is_active ? "activated" : "deactivated"
            } successfully`
          );
          router.refresh();
        }
      } catch (error) {
        toast.error("Failed to update navbar item");
        console.error("Toggle active error:", error);
      } finally {
        setIsTogglingStatus(null);
      }
    },
    [router]
  );

  const handleSave = useCallback(
    (savedNavbarItem: INavbarItem) => {
      if (editingNavbarItem) {
        // Update existing
        setNavbarItems((prev) =>
          prev.map((item) =>
            item.id === savedNavbarItem.id ? savedNavbarItem : item
          )
        );
      } else {
        // Add new
        setNavbarItems((prev) => [...prev, savedNavbarItem]);
      }
      setIsModalOpen(false);
      setEditingNavbarItem(null);
      router.refresh(); // Refresh to get latest data
    },
    [editingNavbarItem, router]
  );

  // Filter navbar items based on status
  const filteredNavbarItems = useMemo(() => {
    return navbarItems.filter((item) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && item.is_active) ||
        (statusFilter === "inactive" && !item.is_active);
      return matchesStatus;
    });
  }, [navbarItems, statusFilter]);

  // Define columns for DataTable
  const columns: ColumnDef<INavbarItem>[] = [
    {
      accessorKey: "priority",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Priority
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const item = row.original;
        return (
          <Badge variant="outline" className="font-mono">
            {item.priority}
          </Badge>
        );
      },
    },
    {
      accessorKey: "title",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Title
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{item.title}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "slug",
      header: "Slug/URL",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center space-x-2 max-w-[200px]">
            <code className="text-sm bg-muted px-2 py-1 rounded truncate">
              {item.slug}
            </code>
            {item.slug.startsWith("http") && (
              <ExternalLink className="w-3 h-3 text-muted-foreground flex-shrink-0" />
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <Badge
            variant={item.is_active ? "default" : "secondary"}
            className="text-xs"
          >
            {item.is_active ? "Active" : "Inactive"}
          </Badge>
        );
      },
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
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => handleEdit(item)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Item
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleToggleActive(item)}
                disabled={isTogglingStatus === item.id}
              >
                {isTogglingStatus === item.id ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {item.is_active ? "Deactivating..." : "Activating..."}
                  </>
                ) : (
                  <>
                    {item.is_active ? (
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
                  setItemToDelete(item.id);
                  setIsDeleteDialogOpen(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Item
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Navbar Management
          </h1>
          <p className="text-muted-foreground">
            Manage navigation menu items and their visibility
          </p>
        </div>
        <Button onClick={handleAddNew}>
          <Plus className="w-4 h-4 mr-2" />
          Add Navbar Item
        </Button>
      </div>

      {/* DataTable */}
      <Card>
        <CardHeader>
          <CardTitle>Navbar Items</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={filteredNavbarItems}
            searchKey="title"
            searchPlaceholder="Search navbar items..."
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
              Delete Navbar Item
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Are you sure you want to delete this navbar item? This action
              cannot be undone.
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

      {/* Modal */}
      <NavbarModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingNavbarItem(null);
        }}
        navbarItem={editingNavbarItem}
        onSave={handleSave}
      />
    </div>
  );
};

export default NavbarPage;
