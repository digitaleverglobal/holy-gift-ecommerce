"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Shield, ShieldAlert, Smartphone, UserCheck, Users } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import type { SystemSettingsData, RoleMobileLoginSetting, RoleData } from "../types/systemSettingsTypes";

interface MobileLoginControlProps {
  initialData?: SystemSettingsData | null;
  initialRoles?: RoleData[];
}

export default function MobileLoginControl({ initialData, initialRoles = [] }: MobileLoginControlProps) {
  const [settings, setSettings] = useState<SystemSettingsData | null>(initialData || null);
  const [roles, setRoles] = useState<RoleData[]>(initialRoles);
  const [loading, setLoading] = useState(!initialData);
  const [updating, setUpdating] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Local state for form fields
  const [localEnabled, setLocalEnabled] = useState(initialData?.mobile_login_enabled ?? true);
  const [useRoleBased, setUseRoleBased] = useState(initialData?.use_role_based_mobile_login ?? false);
  const [roleSettings, setRoleSettings] = useState<RoleMobileLoginSetting[]>(
    initialData?.role_mobile_login_settings ?? []
  );

  // Fetch settings on mount if not provided
  useEffect(() => {
    if (!initialData) {
      fetchSettings();
    } else {
      setSettings(initialData);
      setLocalEnabled(initialData.mobile_login_enabled);
      setUseRoleBased(initialData.use_role_based_mobile_login ?? false);
      setRoleSettings(initialData.role_mobile_login_settings ?? []);
    }
    setRoles(initialRoles);
  }, [initialData, initialRoles]);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const response = await api.get("/system-settings");
      if (response.data?.success) {
        const data = response.data.data;
        setSettings(data);
        setLocalEnabled(data.mobile_login_enabled);
        setUseRoleBased(data.use_role_based_mobile_login ?? false);
        setRoleSettings(data.role_mobile_login_settings ?? []);
      }
    } catch (error) {
      console.error("Error fetching system settings:", error);
      toast.error("Failed to load system settings");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChange = (checked: boolean) => {
    setLocalEnabled(checked);
    setHasChanges(true);
  };

  const handleRoleBasedToggleChange = (checked: boolean) => {
    setUseRoleBased(checked);
    // When enabling role-based mode, initialize settings for all roles if empty
    if (checked && roleSettings.length === 0) {
      const initialRoleSettings = roles.map((role) => ({
        role_id: role._id,
        enabled: true,
      }));
      setRoleSettings(initialRoleSettings);
    }
    setHasChanges(true);
  };

  const handleRoleToggleChange = (roleId: string, enabled: boolean) => {
    setRoleSettings((prev) => {
      const existing = prev.find((r) => r.role_id === roleId);
      if (existing) {
        return prev.map((r) => (r.role_id === roleId ? { ...r, enabled } : r));
      } else {
        return [...prev, { role_id: roleId, enabled }];
      }
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    setUpdating(true);
    try {
      const response = await api.put("/system-settings", {
        mobile_login_enabled: localEnabled,
        use_role_based_mobile_login: useRoleBased,
        role_mobile_login_settings: roleSettings,
      });

      if (response.data?.success) {
        setSettings(response.data.data);
        setHasChanges(false);
        toast.success("Mobile login settings have been updated");
      }
    } catch (error: any) {
      console.error("Error updating system settings:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to update system settings"
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleRefresh = () => {
    fetchSettings();
    setHasChanges(false);
  };

  // Get effective status for a role
  const getRoleEffectiveStatus = (roleId: string): boolean => {
    if (!localEnabled) return false;
    if (!useRoleBased) return true;
    return roleSettings.find((r) => r.role_id === roleId)?.enabled ?? true;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading system settings...</p>
        </div>
      </div>
    );
  }

  // Combine roles from database with any legacy settings
  const allRoles = roles.length > 0 ? roles : [
    { _id: "admin", role_name: "Admin", slug: "admin", status: "active" as const },
    { _id: "superadmin", role_name: "Super Admin", slug: "superadmin", status: "active" as const },
  ];

  return (
    <div className="space-y-6">
      {/* Main Status Card */}
      <Card className={`border-2 ${localEnabled ? "border-green-200 bg-green-50/50" : "border-red-200 bg-red-50/50"}`}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {localEnabled ? (
                <Shield className="h-8 w-8 text-green-600" />
              ) : (
                <ShieldAlert className="h-8 w-8 text-red-600" />
              )}
              <div>
                <CardTitle className="text-xl">
                  Mobile Login is{" "}
                  <span className={localEnabled ? "text-green-600" : "text-red-600"}>
                    {localEnabled ? "ENABLED" : "DISABLED"}
                  </span>
                </CardTitle>
                <CardDescription>
                  {localEnabled
                    ? useRoleBased
                      ? "Mobile login is enabled with role-based restrictions"
                      : "Admins can log in from mobile devices"
                    : "Admins cannot log in from mobile devices"}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Control Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Mobile Login Control
          </CardTitle>
          <CardDescription>
            Configure mobile login access for admin users
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Global Toggle Switch */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
            <div className="flex items-center gap-3">
              <UserCheck className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="font-medium">Allow Mobile Login</div>
                <div className="text-sm text-muted-foreground">
                  {localEnabled
                    ? "Mobile login is permitted"
                    : "All mobile logins are blocked"}
                </div>
              </div>
            </div>
            <Switch
              checked={localEnabled}
              onCheckedChange={handleToggleChange}
              disabled={updating}
            />
          </div>

          {/* Role-Based Mode Toggle */}
          {localEnabled && (
            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="font-medium">Role-Based Mobile Login</div>
                  <div className="text-sm text-muted-foreground">
                    {useRoleBased
                      ? "Different roles have different mobile login permissions"
                      : "All roles have the same mobile login access"}
                  </div>
                </div>
              </div>
              <Switch
                checked={useRoleBased}
                onCheckedChange={handleRoleBasedToggleChange}
                disabled={updating}
              />
            </div>
          )}

          {/* Role-Specific Settings */}
          {localEnabled && useRoleBased && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <div className="font-medium">Role Permissions</div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {allRoles.map((role) => {
                  const effectiveStatus = getRoleEffectiveStatus(role._id);
                  const isEnabled = roleSettings.find((r) => r.role_id === role._id)?.enabled ?? true;

                  return (
                    <div
                      key={role._id}
                      className={`p-4 border rounded-lg ${
                        effectiveStatus
                          ? "border-green-200 bg-green-50/50"
                          : "border-red-200 bg-red-50/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {effectiveStatus ? (
                            <Shield className="h-5 w-5 text-green-600" />
                          ) : (
                            <ShieldAlert className="h-5 w-5 text-red-600" />
                          )}
                          <div>
                            <Label className="font-medium">
                              {role.role_name}
                            </Label>
                            <div className="text-xs text-muted-foreground">
                              {effectiveStatus
                                ? "Can login from mobile"
                                : "Cannot login from mobile"}
                            </div>
                          </div>
                        </div>
                        <Switch
                          checked={isEnabled}
                          onCheckedChange={(checked) =>
                            handleRoleToggleChange(role._id, checked)
                          }
                          disabled={updating}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Warning when disabled */}
          {!localEnabled && (
            <div className="p-4 border border-amber-200 bg-amber-50 rounded-lg">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-medium text-amber-900">
                    Mobile Login Disabled for All
                  </div>
                  <div className="text-sm text-amber-700 mt-1">
                    When mobile login is disabled, all admins can only access the admin
                    panel from IP addresses in the Office IP Whitelist. Make sure you
                    have added your office IP addresses before disabling this feature.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Warning for role-based mode when some roles are disabled */}
          {localEnabled && useRoleBased && roleSettings.some((r) => !r.enabled) && (
            <div className="p-4 border border-amber-200 bg-amber-50 rounded-lg">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-medium text-amber-900">
                    Some Roles Have Mobile Login Disabled
                  </div>
                  <div className="text-sm text-amber-700 mt-1">
                    Admins with roles that have mobile login disabled will need to
                    access the admin panel from whitelisted office IP addresses.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <Button
              onClick={handleSave}
              disabled={!hasChanges || updating}
              className={localEnabled ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {updating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={updating}
            >
              Refresh
            </Button>
            {hasChanges && (
              <span className="text-sm text-muted-foreground">
                You have unsaved changes
              </span>
            )}
          </div>

          {/* Last Updated Info */}
          {settings?.updatedBy && (
            <div className="text-sm text-muted-foreground border-t pt-4">
              <div>
                Last updated by: <strong>{settings.updatedBy.name}</strong> (
                {settings.updatedBy.email})
              </div>
              <div>
                Last updated at:{" "}
                {new Date(settings.updatedAt).toLocaleString()}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="bg-blue-50/50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Smartphone className="h-4 w-4" />
            How Mobile Login Control Works
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            <strong>Global Enable/Disable:</strong> When disabled, all admins can
            only log in from devices with IP addresses in the{" "}
            <a
              href="/admin/ip-mobile-blocked?tab=office-ip"
              className="text-blue-600 underline hover:text-blue-800"
            >
              Office IP Whitelist
            </a>
            .
          </p>
          <p>
            <strong>Role-Based Mode:</strong> When enabled with role-based mode,
            you can control mobile login access for each role independently.
            Different roles can have different mobile login permissions.
          </p>
          <p>
            <strong>Office IP Whitelist:</strong> When mobile login is disabled
            for a role (either globally or per-role), users must log in from a
            whitelisted IP address.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
