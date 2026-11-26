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
  Search,
} from "lucide-react";
import Link from "next/link";
import { getAllPermissions } from "../server/actions";
import { updateRole } from "../lib/rolesMutation"; // Assumed mutation for updating roles
import { toast } from "sonner";
import { MenuPermission } from "../types/roles";
import { useRouter } from "next/navigation";
import CreateRoleSkeleton from "./CreateRoleSkeleton";

// Dynamic icon import helper
const getIcon = (iconName: string) => {
  try {
    const lucideIcons = require("lucide-react");
    const IconComponent = lucideIcons[iconName];
    return IconComponent ? <IconComponent size={16} /> : <Shield size={16} />;
  } catch (error) {
    return <Shield size={16} />;
  }
};
interface EditRolePageProps {
  roleDetails: {
    _id: string;
    role_name: string;
    permissions: { _id: string }[];
    status: "active" | "inactive";
  };
}
export default function EditRolePage({ roleDetails }: EditRolePageProps) {
  const [roleName, setRoleName] = useState(roleDetails.role_name || "");
  const [roleDescription, setRoleDescription] = useState(""); // Description not in provided data, initialize empty
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(
    new Set(roleDetails.permissions.map((perm: { _id: string }) => perm._id))
  );
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());
  const [permissionSearch, setPermissionSearch] = useState("");
  const [permissionsData, setPermissionsData] = useState<MenuPermission[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  // Transform JSON data into menuPermissions structure
  useEffect(() => {
    setIsLoading(true);
    getAllPermissions().then((data) => {
      const transformedPermissions: MenuPermission[] = Object.keys(data).map(
        (featureName) => ({
          id: featureName,
          name: featureName,
          icon: featureName,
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

    const updatedRole = {
      role_id: roleDetails._id,
      role_name: roleName,
      permissions: Array.from(selectedPermissions),
      status: roleDetails.status || "active",
    };
    try {
      const response = await updateRole(roleDetails._id, updatedRole);

      if (response.success) {
        toast.success("Role updated successfully!");
        // un comment this
        // router.push("/admin/user-management/roles-permissions");
      }
    } catch (error: any) {
      console.error("Error updating role:", error);

      // Extract error message from API response
      let errorMessage = "An error occurred while updating the role.";

      if (error?.response?.data?.error?.message) {
        errorMessage = error.response.data.error.message;
      } else if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      // Handle specific error cases for better UX
      if (
        errorMessage.toLowerCase().includes("already exists") ||
        errorMessage.toLowerCase().includes("duplicate") ||
        errorMessage.toLowerCase().includes("role_name_1 dup key")
      ) {
        errorMessage =
          "A role with this name already exists. Please choose a different name.";
      }

      toast.error(errorMessage);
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

  // Search matches the permission label, its code, or its group name.
  // Group bulk toggles then apply to the matching permissions only.
  const searchTerm = permissionSearch.trim().toLowerCase();
  const visibleMenus = searchTerm
    ? permissionsData
        .map((menu) => ({
          ...menu,
          permissions: menu.name.toLowerCase().includes(searchTerm)
            ? menu.permissions
            : menu.permissions.filter(
                (p) =>
                  p.name.toLowerCase().includes(searchTerm) ||
                  p.description.toLowerCase().includes(searchTerm),
              ),
        }))
        .filter((menu) => menu.permissions.length > 0)
    : permissionsData;

  if (isLoading) {
    return <CreateRoleSkeleton />;
  }

  return (
    <div className=" mx-auto relative">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Edit Role</h1>
        <p className="mt-2 text-sm text-gray-600">
          Modify role details and permissions
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Role Information */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4 border-none shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Role Information
                </CardTitle>
                <CardDescription className="text-sm text-gray-500">
                  Update basic details for the role
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label
                    htmlFor="roleName"
                    className="text-sm font-medium text-gray-700"
                  >
                    Role Name *
                  </Label>
                  <Input
                    id="roleName"
                    placeholder="Enter role name"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    required
                    className="border-gray-300 focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                </div>
                {/* <div className="space-y-2">
                  <Label
                    htmlFor="roleDescription"
                    className="text-sm font-medium text-gray-700"
                  >
                    Description
                  </Label>
                  <Textarea
                    id="roleDescription"
                    placeholder="Enter role description (optional)"
                    value={roleDescription}
                    onChange={(e) => setRoleDescription(e.target.value)}
                    className="border-gray-300 focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                </div> */}
                {/* Permission Summary */}
                <div className="pt-4 border-t border-gray-200">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">
                    Permission Summary
                  </h4>
                  <div className="space-y-3 text-sm text-gray-600">
                    <div className="flex justify-between items-center">
                      <span>Selected Permissions</span>
                      <Badge
                        variant="secondary"
                        className="bg-blue-100 text-blue-800"
                      >
                        {selectedPermissions.size}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Total Available</span>
                      <Badge
                        variant="outline"
                        className="border-gray-300 text-gray-600"
                      >
                        {permissionsData.reduce(
                          (sum, menu) => sum + menu.permissions.length,
                          0
                        )}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-gray-200">
                  <Link href="/admin/user-management/roles-permissions">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full sm:w-auto border-gray-300 text-gray-600 hover:bg-gray-100"
                    >
                      Cancel
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                    disabled={
                      !roleName.trim() || selectedPermissions.size === 0
                    }
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Update Role
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Permissions */}
          <div className="lg:col-span-2">
            <Card className="border-none shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <CardTitle className="text-lg font-semibold text-gray-900">
                      Permissions
                    </CardTitle>
                    <CardDescription className="text-sm text-gray-500">
                      Update permissions for this role
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={expandAll}
                      className="text-gray-600 border-gray-300 hover:bg-gray-100"
                    >
                      Expand All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={collapseAll}
                      className="text-gray-600 border-gray-300 hover:bg-gray-100"
                    >
                      Collapse All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={selectAll}
                      className="text-gray-600 border-gray-300 hover:bg-gray-100"
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={clearAll}
                      className="text-gray-600 border-gray-300 hover:bg-gray-100"
                    >
                      Clear All
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    value={permissionSearch}
                    onChange={(e) => setPermissionSearch(e.target.value)}
                    placeholder="Search permissions — e.g. payment, delete, ORDER_PRODUCT"
                    className="pl-9"
                  />
                </div>
                {searchTerm && visibleMenus.length === 0 && (
                  <p className="py-6 text-center text-sm text-gray-500">
                    No permissions match "{permissionSearch}"
                  </p>
                )}
                {visibleMenus.map((menu) => {
                  const isExpanded =
                    searchTerm !== "" || expandedMenus.has(menu.id);
                  const selectionState = getMenuSelectionState(menu);

                  return (
                    <Collapsible
                      key={menu.id}
                      open={isExpanded}
                      onOpenChange={() => toggleMenu(menu.id)}
                    >
                      <div className="border border-gray-200 rounded-lg transition-all hover:shadow-sm">
                        <CollapsibleTrigger asChild>
                          <div className="flex items-center justify-between p-4 cursor-pointer transition-colors hover:bg-gray-50">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-2">
                                {isExpanded ? (
                                  <ChevronDown className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-gray-500" />
                                )}
                                {getIcon(menu.icon)}
                              </div>
                              <div>
                                <h3 className="text-sm font-medium text-gray-900">
                                  {menu.name}
                                </h3>
                                <p className="text-xs text-gray-500">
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
                                className={
                                  selectionState === "all"
                                    ? "bg-blue-600 text-white"
                                    : "bg-gray-100 text-gray-600"
                                }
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
                                className="h-8 w-8 p-0 text-gray-500 hover:text-gray-700"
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
                        <CollapsibleContent>
                          <div className="border-t border-gray-200 bg-gray-50">
                            <div className="p-4 space-y-2">
                              {menu.permissions.map((permission) => (
                                <div
                                  key={permission.id}
                                  className="flex items-start gap-3 p-3 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                                >
                                  <Checkbox
                                    id={permission.id}
                                    checked={selectedPermissions.has(
                                      permission.id
                                    )}
                                    onCheckedChange={() =>
                                      togglePermission(permission.id)
                                    }
                                    className="mt-0.5 border-gray-300"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <Label
                                      htmlFor={permission.id}
                                      className="text-sm font-medium text-gray-900 cursor-pointer"
                                    >
                                      {permission.name}
                                    </Label>
                                    <p className="text-xs text-gray-500 mt-1">
                                      {permission.description}
                                    </p>
                                    <Badge
                                      variant="outline"
                                      className="text-xs mt-2 border-gray-300 text-gray-600"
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
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
