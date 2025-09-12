"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";
import Link from "next/link";

// Define TypeScript interfaces
interface Permission {
  _id: string;
  feature_name: string;
  permission: string;
  created_at: string;
  updated_at: string;
  __v: number;
}

interface RoleDetails {
  _id: string;
  role_name: string;
  permissions: Permission[];
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  slug: string;
  __v: number;
}

interface FeatureGroup {
  feature_name: string;
  permissions: Permission[];
}

// Dynamic icon import helper
const getIcon = (iconName: string) => {
  try {
    const lucideIcons = require("lucide-react");
    const IconComponent = lucideIcons[iconName];
    return IconComponent ? (
      <IconComponent size={16} className="text-gray-600" />
    ) : (
      <Shield size={16} className="text-gray-600" />
    );
  } catch (error) {
    return <Shield size={16} className="text-gray-600" />;
  }
};

interface ViewRolePageProps {
  roleDetails: RoleDetails;
}

export default function ViewRolePage({ roleDetails }: ViewRolePageProps) {
  // Group permissions by feature_name
  const groupedPermissions: FeatureGroup[] = roleDetails.permissions.reduce(
    (acc: FeatureGroup[], perm: Permission) => {
      const feature = acc.find((f) => f.feature_name === perm.feature_name);
      if (feature) {
        feature.permissions.push(perm);
      } else {
        acc.push({
          feature_name: perm.feature_name,
          permissions: [perm],
        });
      }
      return acc;
    },
    []
  );

  return (
    <div className=" mx-auto ">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-800 tracking-tight">
          View Role Details
        </h1>
        <p className=" text-sm text-gray-500">
          View details and permissions for this role
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Role Information */}
        <div className="lg:col-span-1">
          <Card className="border-none pt-0  rounded-xl overflow-hidden gap-0">
            <CardHeader className="bg-gray-50 p-6">
              <CardTitle className="text-lg font-semibold text-gray-800">
                Role Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-600">Role Name</h4>
                <p className="text-base font-medium text-gray-900">
                  {roleDetails.role_name}
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-600">Status</h4>
                <Badge
                  className={`${
                    roleDetails.status === "active"
                      ? "bg-green-100 text-green-700 hover:bg-green-200"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  } px-3 py-1 text-xs font-medium rounded-full transition-colors`}
                >
                  {roleDetails.status.charAt(0).toUpperCase() +
                    roleDetails.status.slice(1)}
                </Badge>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-600">Created</h4>
                <p className="text-sm text-gray-900">
                  {new Date(roleDetails.created_at).toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }
                  )}
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-600">
                  Last Updated
                </h4>
                <p className="text-sm text-gray-900">
                  {new Date(roleDetails.updated_at).toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }
                  )}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Permissions */}
        <div className="lg:col-span-2">
          <Card className="border-none pt-0 gap-0 rounded-xl overflow-hidden">
            <CardHeader className="bg-gray-50 p-6 flex justify-between items-center">
              <CardTitle className="text-lg font-semibold text-gray-800">
                Assigned Permissions
              </CardTitle>
              <Badge className="bg-blue-100 text-blue-700 px-3 py-1 text-xs font-medium rounded-full">
                {roleDetails.permissions.length} Permission
                {roleDetails.permissions.length !== 1 ? "s" : ""}
              </Badge>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {groupedPermissions.length === 0 ? (
                <p className="text-sm text-gray-500 italic">
                  No permissions assigned to this role.
                </p>
              ) : (
                groupedPermissions.map((feature) => (
                  <div
                    key={feature.feature_name}
                    className="border border-gray-100 rounded-lg p-5 bg-white shadow-sm hover:shadow-md transition-shadow duration-200"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      {getIcon(feature.feature_name)}
                      <h3 className="text-base font-semibold text-gray-800">
                        {feature.feature_name}
                      </h3>
                    </div>
                    <div className="grid gap-2">
                      {feature.permissions.map((permission) => (
                        <div
                          key={permission._id}
                          className="flex items-center gap-3 p-3 rounded-md bg-gray-50 hover:bg-gray-100 transition-colors duration-150"
                        >
                          <div className="flex-1 flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900">
                              {permission.permission}
                            </p>
                            <Badge
                              variant="outline"
                              className="mt-2 text-xs border-gray-200 text-gray-600 bg-white"
                            >
                              {permission.feature_name}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
        <Link href="/admin/user-management/roles-permissions">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto border-gray-300 text-gray-600 hover:bg-gray-100 rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            Back to Roles
          </Button>
        </Link>
        <Link
          href={`/admin/user-management/roles-permissions/edit/${roleDetails._id}`}
        >
          <Button
            type="button"
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            Edit Role
          </Button>
        </Link>
      </div>
    </div>
  );
}
