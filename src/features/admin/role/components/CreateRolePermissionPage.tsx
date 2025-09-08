"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Save,
  ChevronDown,
  ChevronRight,
  Shield,
  CheckSquare,
  Square,
  Minus,
} from "lucide-react";
import Link from "next/link";
import { getAllPermissions } from "../server/actions";
import { createRole } from "../lib/rolesMutation";
import { toast } from "sonner";
import { MenuPermission } from "../types/roles";

// Dynamic icon import helper
const getIcon = (iconName: string) => {
  try {
    const lucideIcons = require("lucide-react");
    const IconComponent = lucideIcons[iconName];
    return IconComponent ? <IconComponent size={18} /> : <Shield size={18} />;
  } catch (error) {
    return <Shield size={18} />;
  }
};

export default function CreateRolePage() {
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(
    new Set()
  );
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());
  const [permissionsData, setPermissionsData] = useState<MenuPermission[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Transform JSON data into menuPermissions structure
  useEffect(() => {
    setIsLoading(true);
    getAllPermissions().then((data) => {
      // Transform the fetched JSON into the MenuPermission structure
      const transformedPermissions: MenuPermission[] = Object.keys(data).map(
        (featureName) => ({
          id: featureName,
          name: featureName,
          icon: featureName, // Use featureName as a fallback icon
          permissions: data[featureName].map((perm: any) => ({
            id: perm._id,
            name: perm.permission,
            description: perm.permission_code,
            module: featureName,
          })),
        })
      );
      setPermissionsData(transformedPermissions);
      setIsLoading(false);
    });
  }, []);

  // Toggle menu expansion
  const toggleMenu = (menuId: string) => {
    const newExpanded = new Set(expandedMenus);
    if (newExpanded.has(menuId)) {
      newExpanded.delete(menuId);
    } else {
      newExpanded.add(menuId);
    }
    setExpandedMenus(newExpanded);
  };

  // Toggle individual permission
  const togglePermission = (permissionId: string) => {
    const newSelected = new Set(selectedPermissions);
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId);
    } else {
      newSelected.add(permissionId);
    }
    setSelectedPermissions(newSelected);
  };

  // Toggle all permissions for a menu
  const toggleMenuPermissions = (menu: MenuPermission) => {
    const menuPermissionIds = menu.permissions.map((p) => p.id);
    const allSelected = menuPermissionIds.every((id) =>
      selectedPermissions.has(id)
    );

    const newSelected = new Set(selectedPermissions);
    if (allSelected) {
      menuPermissionIds.forEach((id) => newSelected.delete(id));
    } else {
      menuPermissionIds.forEach((id) => newSelected.add(id));
    }
    setSelectedPermissions(newSelected);
  };

  // Get menu selection state
  const getMenuSelectionState = (menu: MenuPermission) => {
    const menuPermissionIds = menu.permissions.map((p) => p.id);
    const selectedCount = menuPermissionIds.filter((id) =>
      selectedPermissions.has(id)
    ).length;

    if (selectedCount === 0) return "none";
    if (selectedCount === menuPermissionIds.length) return "all";
    return "partial";
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newRole = {
      role_name: roleName,
      permissions: Array.from(selectedPermissions), // Contains _id values
      status: "active" as "active",
    };
    try {
      const response = await createRole(newRole);

      if (response.success) {
        toast.success("Role created successfully!");
        setRoleName("");
        setRoleDescription("");
        setSelectedPermissions(new Set());
      } else {
        toast.error("Failed to create role. Please try again.");
      }
    } catch (error) {
      console.error("Error creating role:", error);
      toast.error("An error occurred while creating the role.");
    }
  };

  // Expand all menus
  const expandAll = () => {
    setExpandedMenus(new Set(permissionsData.map((menu) => menu.id)));
  };

  // Collapse all menus
  const collapseAll = () => {
    setExpandedMenus(new Set());
  };

  // Select all permissions
  const selectAll = () => {
    const allPermissions = permissionsData.flatMap((menu) =>
      menu.permissions.map((p) => p.id)
    );
    setSelectedPermissions(new Set(allPermissions));
  };

  // Clear all permissions
  const clearAll = () => {
    setSelectedPermissions(new Set());
  };

  // Preselect requested permissions
  // useEffect(() => {
  //   const permissionIds = [
  //     "689658bba7280df4b1b9bf34", // OTHERS_DASHBOARD_GRAPH
  //     "689658bca7280df4b1b9bf37", // OTHERS_DASHBOARD_PROFIT
  //     "689658bca7280df4b1b9bf3d", // OTHERS_DATA_EXPORT
  //   ];
  //   setSelectedPermissions(new Set(permissionIds));
  // }, []);

  if (isLoading) {
    return <div>Loading permissions...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create New Role
          </h1>
          <p className="text-muted-foreground">
            Define a new role and assign permissions
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Role Information */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Role Information</CardTitle>
                <CardDescription>Basic details about the role</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="roleName">Role Name *</Label>
                  <Input
                    id="roleName"
                    placeholder="Enter role name"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    required
                  />
                </div>

                {/* Permission Summary */}
                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-2">Permission Summary</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Selected Permissions:</span>
                      <Badge variant="secondary">
                        {selectedPermissions.size}
                      </Badge>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Total Available:</span>
                      <Badge variant="outline">
                        {permissionsData.reduce(
                          (sum, menu) => sum + menu.permissions.length,
                          0
                        )}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Permissions */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <CardTitle>Permissions</CardTitle>
                    <CardDescription>
                      Select permissions for this role
                    </CardDescription>
                  </div>

                  {/* Bulk Actions */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={expandAll}
                    >
                      Expand All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={collapseAll}
                    >
                      Collapse All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={selectAll}
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={clearAll}
                    >
                      Clear All
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {permissionsData.map((menu) => {
                    const isExpanded = expandedMenus.has(menu.id);
                    const selectionState = getMenuSelectionState(menu);

                    return (
                      <Collapsible
                        key={menu.id}
                        open={isExpanded}
                        onOpenChange={() => toggleMenu(menu.id)}
                      >
                        <div className="border rounded-lg">
                          {/* Menu Header */}
                          <CollapsibleTrigger asChild>
                            <div className="flex items-center justify-between p-4 hover:bg-accent/50 cursor-pointer transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="flex items-center gap-2">
                                  {isExpanded ? (
                                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                  )}
                                  {getIcon(menu.icon)}
                                </div>

                                <div>
                                  <h3 className="font-medium">{menu.name}</h3>
                                  <p className="text-sm text-muted-foreground">
                                    {menu.permissions.length} permissions
                                    available
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <Badge
                                  variant={
                                    selectionState === "all"
                                      ? "default"
                                      : "secondary"
                                  }
                                  className="text-xs"
                                >
                                  {
                                    menu.permissions.filter((p) =>
                                      selectedPermissions.has(p.id)
                                    ).length
                                  }{" "}
                                  / {menu.permissions.length}
                                </Badge>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleMenuPermissions(menu);
                                  }}
                                  className="h-8 w-8 p-0"
                                >
                                  {selectionState === "all" ? (
                                    <CheckSquare className="h-4 w-4" />
                                  ) : selectionState === "partial" ? (
                                    <Minus className="h-4 w-4" />
                                  ) : (
                                    <Square className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </div>
                          </CollapsibleTrigger>

                          {/* Menu Permissions */}
                          <CollapsibleContent>
                            <div className="border-t bg-muted/20">
                              <div className="p-4 space-y-3">
                                {menu.permissions.map((permission) => (
                                  <div
                                    key={permission.id}
                                    className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/30 transition-colors"
                                  >
                                    <Checkbox
                                      id={permission.id}
                                      checked={selectedPermissions.has(
                                        permission.id
                                      )}
                                      onCheckedChange={() =>
                                        togglePermission(permission.id)
                                      }
                                      className="mt-0.5"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <Label
                                        htmlFor={permission.id}
                                        className="text-sm font-medium cursor-pointer"
                                      >
                                        {permission.name}
                                      </Label>
                                      <p className="text-xs text-muted-foreground mt-1">
                                        {permission.description}
                                      </p>
                                      <Badge
                                        variant="outline"
                                        className="text-xs mt-2"
                                      >
                                        {permission.module}
                                      </Badge>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </CollapsibleContent>
                        </div>
                      </Collapsible>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t">
          <Link href="/roles">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            disabled={!roleName.trim() || selectedPermissions.size === 0}
          >
            <Save className="w-4 h-4 mr-2" />
            Create Role
          </Button>
        </div>
      </form>
    </div>
  );
}
