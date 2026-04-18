"use client";

import React, { useState, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MoreHorizontal, ArrowUpDown, Loader2 } from "lucide-react";
import { getFullUrl } from "@/lib/uploadToCloud";
import {
  NavbarResponse,
  INavbarItem,
  ISiteConfig,
  SiteConfigResponse,
} from "../types/navbar.types";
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
import SiteConfigModal from "./SiteConfigModal";
import { useRouter } from "next/navigation";
import { IoIosAddCircleOutline } from "react-icons/io";

interface NavbarPageProps {
  navbarResponse: NavbarResponse;
  siteConfigResponse: SiteConfigResponse;
}

const NavbarPage: React.FC<NavbarPageProps> = ({
  navbarResponse,
  siteConfigResponse,
}) => {
  const [navbarItems, setNavbarItems] = useState<INavbarItem[]>(
    navbarResponse.data.navbar_items || []
  );
  const [siteConfig, setSiteConfig] = useState<ISiteConfig | null>(
    siteConfigResponse.status && siteConfigResponse.data.site_config
      ? siteConfigResponse.data.site_config
      : null
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSiteConfigModalOpen, setIsSiteConfigModalOpen] = useState(false);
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

  const handleSiteConfigSave = useCallback((savedSiteConfig: ISiteConfig) => {
    setSiteConfig(savedSiteConfig);
    setIsSiteConfigModalOpen(false);
    toast.success("Site configuration updated successfully");
    // Simulate a brief loading state for visual feedback
  }, []);

  const handleOpenSiteConfig = useCallback(() => {
    setIsSiteConfigModalOpen(true);
  }, []);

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
            <div className="w-4 h-4 flex items-center justify-center text-sm">
              🔗
            </div>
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
              <div className="w-3 h-3 flex items-center justify-center text-xs">
                🌐
              </div>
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
                <div className="w-4 h-4 mr-2 flex items-center justify-center text-sm">
                  ✏️
                </div>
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
                        <div className="w-4 h-4 mr-2 flex items-center justify-center text-sm">
                          ❌
                        </div>
                        Mark as Inactive
                      </>
                    ) : (
                      <>
                        <div className="w-4 h-4 mr-2 flex items-center justify-center text-sm">
                          ✅
                        </div>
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
                <div className="w-4 h-4 mr-2 flex items-center justify-center text-sm">
                  🗑️
                </div>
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
            Manage navigation menu items and site configuration
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleOpenSiteConfig}>
            <div className="w-4 h-4  flex items-center justify-center text-sm">
              ⚙️
            </div>
            Site Configuration
          </Button>
          <Button onClick={handleAddNew}>
            <div className="w-4 h-4  flex items-center justify-center text-sm">
              <IoIosAddCircleOutline />
            </div>
            Add Navbar Item
          </Button>
        </div>
      </div>

      {/* Site Configuration Card */}
      <Card className="gap-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-5 h-5 flex items-center justify-center text-lg">
              ⚙️
            </div>
            Site Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              {siteConfig?.logo ? (
                <div className="w-8 h-8 rounded border overflow-hidden">
                  <img
                    src={getFullUrl(siteConfig.logo) || "/placeholder.svg"}
                    alt="Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-8 h-8 flex items-center justify-center text-lg">
                  🏷️
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium">
                  {siteConfig?.site_name || "Site Name"}
                </p>
                <p className="text-sm text-muted-foreground truncate">
                  {siteConfig?.logo ? "Configured" : "Not set"}
                </p>
              </div>
            </div>

            {/* Favicon */}
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              {siteConfig?.favicon ? (
                <div className="w-8 h-8 rounded border overflow-hidden">
                  <img
                    src={getFullUrl(siteConfig.favicon) || "/placeholder.svg"}
                    alt="Favicon"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-8 h-8 flex items-center justify-center text-lg">
                  ⭐
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium">Favicon</p>
                <p className="text-sm text-muted-foreground truncate">
                  {siteConfig?.favicon ? "Configured" : "Not set"}
                </p>
              </div>
            </div>

            {/* Customer Support */}
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <div className="w-8 h-8 flex items-center justify-center text-lg">
                📞
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">Support Number</p>
                <p className="text-sm text-muted-foreground truncate">
                  {siteConfig?.customer_support_number || "Not set"}
                </p>
              </div>
            </div>

            {/* WhatsApp */}
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <div className="w-8 h-8 flex items-center justify-center text-lg">
                💬
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">WhatsApp Number</p>
                <p className="text-sm text-muted-foreground truncate">
                  {siteConfig?.whatsapp_number || "Not set"}
                </p>
              </div>
            </div>

            {/* Footer Sub Header */}
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <div className="w-8 h-8 flex items-center justify-center text-lg">
                📝
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">Footer Sub Header</p>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {siteConfig?.footer_sub_header || "Not set"}
                </p>
              </div>
            </div>

            {/* Office Address */}
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <div className="w-8 h-8 flex items-center justify-center text-lg">
                📍
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">Office Address</p>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {siteConfig?.office_address || "Not set"}
                </p>
              </div>
            </div>
          </div>

          {/* Color Configuration Preview */}
          {siteConfig && (
            <div className="mt-6 space-y-4">
              <h4 className="text-lg font-medium text-gray-900">
                Color Configuration Preview
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Navbar Colors Preview */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Navbar Colors</Label>
                  <div
                    className="p-4 rounded-lg border-2"
                    style={{
                      backgroundColor: siteConfig.navbar_bg_color || "#ffffff",
                    }}
                  >
                    <div
                      className="text-sm font-medium mb-1"
                      style={{
                        color:
                          siteConfig.navbar_text_primary_color || "#000000",
                      }}
                    >
                      Primary Text
                    </div>
                    <div
                      className="text-xs"
                      style={{
                        color:
                          siteConfig.navbar_text_secondary_color || "#6b7280",
                      }}
                    >
                      Secondary Text
                    </div>
                    <div className="mt-2 text-xs text-gray-500">
                      BG: {siteConfig.navbar_bg_color || "#ffffff"}
                    </div>
                  </div>
                </div>

                {/* Top Navbar Colors Preview */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Top Navbar Colors
                  </Label>
                  <div
                    className="p-4 rounded-lg border-2"
                    style={{
                      backgroundColor:
                        siteConfig.top_navbar_bg_color || "#212222",
                    }}
                  >
                    <div
                      className="text-sm font-medium mb-1"
                      style={{
                        color: siteConfig.top_navbar_text_color || "#ffffff",
                      }}
                    >
                      Top Navbar Text
                    </div>
                    <div
                      className="text-xs"
                      style={{
                        color: siteConfig.top_navbar_text_color || "#ffffff",
                        opacity: 0.7,
                      }}
                    >
                      Contact Info
                    </div>
                    <div
                      className="mt-2 text-xs"
                      style={{
                        color: siteConfig.top_navbar_text_color || "#ffffff",
                        opacity: 0.5,
                      }}
                    >
                      BG: {siteConfig.top_navbar_bg_color || "#212222"}
                    </div>
                  </div>
                </div>

                {/* Footer Colors Preview */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Footer Colors</Label>
                  <div
                    className="p-4 rounded-lg border-2"
                    style={{
                      backgroundColor: siteConfig.footer_bg_color || "#212222",
                    }}
                  >
                    <div
                      className="text-sm font-medium mb-1"
                      style={{
                        color:
                          siteConfig.footer_text_primary_color || "#ffffff",
                      }}
                    >
                      Primary Text
                    </div>
                    <div
                      className="text-xs"
                      style={{
                        color:
                          siteConfig.footer_text_secondary_color || "#9ca3af",
                      }}
                    >
                      Secondary Text
                    </div>
                    <div
                      className="mt-2 text-xs"
                      style={{
                        color:
                          siteConfig.footer_text_secondary_color || "#9ca3af",
                        opacity: 0.7,
                      }}
                    >
                      BG: {siteConfig.footer_bg_color || "#212222"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Color Palette Overview */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Color Palette</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
                  {/* Navbar Colors */}
                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.navbar_bg_color || "#ffffff",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.navbar_bg_color || "#ffffff"}
                    </p>
                    <p className="text-xs text-gray-500">Navbar BG</p>
                  </div>

                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.navbar_text_primary_color || "#000000",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.navbar_text_primary_color || "#000000"}
                    </p>
                    <p className="text-xs text-gray-500">Navbar Primary</p>
                  </div>

                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.navbar_text_secondary_color || "#6b7280",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.navbar_text_secondary_color || "#6b7280"}
                    </p>
                    <p className="text-xs text-gray-500">Navbar Secondary</p>
                  </div>

                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.top_navbar_bg_color || "#212222",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.top_navbar_bg_color || "#212222"}
                    </p>
                    <p className="text-xs text-gray-500">Top Nav BG</p>
                  </div>

                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.top_navbar_text_color || "#ffffff",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.top_navbar_text_color || "#ffffff"}
                    </p>
                    <p className="text-xs text-gray-500">Top Nav Text</p>
                  </div>

                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.footer_bg_color || "#212222",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.footer_bg_color || "#212222"}
                    </p>
                    <p className="text-xs text-gray-500">Footer BG</p>
                  </div>

                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.footer_text_primary_color || "#ffffff",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.footer_text_primary_color || "#ffffff"}
                    </p>
                    <p className="text-xs text-gray-500">Footer Primary</p>
                  </div>

                  <div className="text-center">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-gray-200 mx-auto mb-2"
                      style={{
                        backgroundColor:
                          siteConfig.footer_text_secondary_color || "#9ca3af",
                      }}
                    />
                    <p className="text-xs text-gray-600 font-mono">
                      {siteConfig.footer_text_secondary_color || "#9ca3af"}
                    </p>
                    <p className="text-xs text-gray-500">Footer Secondary</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4">
            <Button onClick={handleOpenSiteConfig} variant="outline" size="sm">
              <div className="w-4 h-4  flex items-center justify-center text-sm">
                ⚙️
              </div>
              Edit Configuration
            </Button>
          </div>
        </CardContent>
      </Card>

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
                  <div className="w-4 h-4 mr-2 flex items-center justify-center text-sm">
                    🗑️
                  </div>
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

      {/* Site Configuration Modal */}
      <SiteConfigModal
        isOpen={isSiteConfigModalOpen}
        onClose={() => setIsSiteConfigModalOpen(false)}
        siteConfig={siteConfig}
        onSave={handleSiteConfigSave}
      />
    </div>
  );
};

export default NavbarPage;
