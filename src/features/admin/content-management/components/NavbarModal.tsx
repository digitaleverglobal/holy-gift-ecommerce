"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  INavbarItem,
  CreateNavbarItemInput,
  UpdateNavbarItemInput,
} from "../types/navbar.types";

interface NavbarModalProps {
  isOpen: boolean;
  onClose: () => void;
  navbarItem?: INavbarItem | null;
  onSave: (savedNavbarItem: INavbarItem) => void;
}

// Predefined routes
const PREDEFINED_ROUTES = [
  { title: "Home", slug: "/" },
  { title: "Shop", slug: "/shop" },
  { title: "Categories", slug: "/categories" },
  { title: "Brands", slug: "/brands" },
  { title: "Support", slug: "/support" },
  { title: "Track My Order", slug: "/track-my-order" },
];

const NavbarModal: React.FC<NavbarModalProps> = ({
  isOpen,
  onClose,
  navbarItem,
  onSave,
}) => {
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    is_active: true,
    priority: 0,
  });
  const [selectedRoute, setSelectedRoute] = useState<string>("");
  const [isCustomRoute, setIsCustomRoute] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Update form data when navbarItem changes or modal opens
  useEffect(() => {
    if (isOpen) {
      if (navbarItem) {
        // Editing existing item
        setFormData({
          title: navbarItem.title,
          slug: navbarItem.slug,
          is_active: navbarItem.is_active,
          priority: navbarItem.priority,
        });

        // Check if it's a predefined route
        const predefinedRoute = PREDEFINED_ROUTES.find(
          (route) => route.slug === navbarItem.slug
        );

        if (predefinedRoute) {
          setSelectedRoute(predefinedRoute.slug);
          setIsCustomRoute(false);
        } else {
          setSelectedRoute("Custom");
          setIsCustomRoute(true);
        }
      } else {
        // Adding new item
        setFormData({
          title: "",
          slug: "",
          is_active: true,
          priority: 0,
        });
        setSelectedRoute("");
        setIsCustomRoute(false);
      }
    }
  }, [isOpen, navbarItem]);

  const handleRouteSelect = (routeSlug: string) => {
    setSelectedRoute(routeSlug);

    if (routeSlug === "Custom") {
      setIsCustomRoute(true);
      setFormData((prev) => ({ ...prev, slug: "" }));
    } else {
      setIsCustomRoute(false);
      const selectedRouteData = PREDEFINED_ROUTES.find(
        (route) => route.slug === routeSlug
      );
      if (selectedRouteData) {
        setFormData((prev) => ({
          ...prev,
          title: selectedRouteData.title,
          slug: selectedRouteData.slug,
        }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validate form data
      if (!formData.title.trim()) {
        toast.error("Title is required");
        return;
      }

      if (!formData.slug.trim()) {
        toast.error("Slug is required");
        return;
      }

      // Validate slug format
      if (!/^(\/[\w\-\/]*|https?:\/\/.+)$/.test(formData.slug)) {
        toast.error("Slug must be a valid path (starting with /) or URL");
        return;
      }

      const url = navbarItem
        ? `/api/admin/navbar/${navbarItem.id}`
        : "/api/admin/navbar";

      const method = navbarItem ? "PUT" : "POST";

      const requestData: CreateNavbarItemInput | UpdateNavbarItemInput = {
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        is_active: formData.is_active,
        priority: formData.priority,
      };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.message || "Failed to save navbar item");
      }

      if (responseData.status) {
        toast.success(
          navbarItem
            ? "Navbar item updated successfully"
            : "Navbar item created successfully"
        );
        onSave(responseData.data.navbar_item);
        onClose();
      } else {
        throw new Error(responseData.message || "Failed to save navbar item");
      }
    } catch (error) {
      console.error("Save navbar item error:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save navbar item"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
  };

  const suggestSlug = (title: string) => {
    const slug =
      "/" +
      title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim()
        .replace(/^-|-$/g, "");
    setFormData((prev) => ({ ...prev, slug }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {navbarItem ? "Edit Navbar Item" : "Add New Navbar Item"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!navbarItem && (
            <div className="space-y-2">
              <Label htmlFor="route">Select Route</Label>
              <Select value={selectedRoute} onValueChange={handleRouteSelect}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a predefined route or custom" />
                </SelectTrigger>
                <SelectContent>
                  {PREDEFINED_ROUTES.map((route) => (
                    <SelectItem
                      key={route.slug || "custom"}
                      value={route.slug || "Custom"}
                    >
                      {route.title}
                      {route.slug && (
                        <span className="text-muted-foreground ml-2">
                          ({route.slug})
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              type="text"
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value });
                // Auto-suggest slug when title changes (only for custom routes)
                if (isCustomRoute && e.target.value && !formData.slug) {
                  suggestSlug(e.target.value);
                }
              }}
              placeholder="Enter title (e.g., Shop Page)"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              type="text"
              value={formData.slug}
              onChange={(e) =>
                setFormData({ ...formData, slug: e.target.value })
              }
              placeholder="Enter slug (e.g., /shop)"
              required
              disabled={!navbarItem && !isCustomRoute} // Disable for predefined routes when adding
            />
            <p className="text-xs text-muted-foreground">
              {!navbarItem && !isCustomRoute
                ? "Slug is fixed for predefined routes"
                : "Must start with / for internal pages or be a full URL for external links"}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Priority</Label>
            <Input
              id="priority"
              type="number"
              min="0"
              value={formData.priority}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  priority: parseInt(e.target.value) || 0,
                })
              }
              placeholder="Enter priority (0-999)"
            />
            <p className="text-xs text-muted-foreground">
              Lower numbers appear first
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, is_active: checked })
              }
            />
            <Label htmlFor="is_active">Active</Label>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : navbarItem ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default NavbarModal;
