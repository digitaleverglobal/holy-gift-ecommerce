import React from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import IPMobileBlockedManager from "../../../../features/admin/ip-mobile-blocked/components/IPMobileBlockedManager";
import { getServerAuthSession } from "@/lib/authOptions";
import { getAllBlockedEntries } from "@/features/admin/ip-mobile-blocked/lib/blockedEntryApiServer";
import { getAllOfficeIps } from "@/features/admin/ip-mobile-blocked/lib/officeIpApiServer";
import { getAllActiveRoles } from "@/features/admin/ip-mobile-blocked/lib/roleApiServer";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import type { OfficeIpApiResponse } from "@/features/admin/ip-mobile-blocked/types/officeIpTypes";
import type { SystemSettingsData } from "@/features/admin/ip-mobile-blocked/types/systemSettingsTypes";
import type { RoleData } from "@/features/admin/ip-mobile-blocked/types/systemSettingsTypes";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { connectToDatabase } from "@/database/db";
import { SystemSettingsModel } from "@/features/admin/ip-mobile-blocked/schema/systemSettings.schema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import type { IAdmin } from "@/features/admin/admins/types/admin.types";
import { RoleModel } from "@/features/admin/role/schema/role.schema";

// Server-side function to get system settings
async function getSystemSettings(): Promise<SystemSettingsData | null> {
  try {
    await connectToDatabase();
    const settings = await SystemSettingsModel.getCurrentSettings();

    // Fetch updatedBy admin info if exists
    let updatedByInfo = undefined;
    if (settings.updatedBy) {
      const admin = await AdminModel.findById(settings.updatedBy.toString()).select("name email") as IAdmin | null;
      if (admin) {
        updatedByInfo = {
          _id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
        };
      }
    }

    // Populate role_id references for role settings
    const roleSettingsWithInfo = await Promise.all(
      (settings.role_mobile_login_settings || []).map(async (setting: any) => {
        const result: any = {
          _id: setting._id?.toString(),
          role_id: setting.role_id?.toString(),
          role: setting.role,
          enabled: setting.enabled,
        };

        // If this setting uses role_id, populate the role info
        if (setting.role_id) {
          const role = await RoleModel.findById(setting.role_id).select("role_name slug status").lean();
          if (role) {
            result.roleInfo = {
              _id: role._id.toString(),
              role_name: role.role_name,
              slug: role.slug,
              status: role.status,
            };
          }
        }

        return result;
      })
    );

    return {
      _id: settings._id.toString(),
      mobile_login_enabled: settings.mobile_login_enabled,
      use_role_based_mobile_login: settings.use_role_based_mobile_login || false,
      role_mobile_login_settings: roleSettingsWithInfo,
      updatedBy: updatedByInfo,
      createdAt: settings.createdAt.toISOString(),
      updatedAt: settings.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error("Error fetching system settings:", error);
    return null;
  }
}

export default async function IPMobileBlockedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getServerAuthSession();
  const params = await searchParams;

  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }

  let initialData = null;
  let initialOfficeIpData: OfficeIpApiResponse | null = null;
  let initialSystemSettings: SystemSettingsData | null = null;
  let initialRoles: RoleData[] = [];

  try {
    // Fetch blocked entries data
    const response = await getAllBlockedEntries({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      search: params.search as string,
      type: params.type as "ip" | "mobile",
      sortBy: (params.sortBy as "createdAt" | "type" | "value") || "createdAt",
      sortOrder: (params.sortOrder as "asc" | "desc") || "desc",
    });

    if (response.success) {
      initialData = response;
    }
  } catch (error) {
    console.error("Error fetching blocked entries:", error);
    // Initialize with empty data structure if server fetch fails
    initialData = {
      success: false,
      data: [],
      pagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        limit: 10,
      },
    };
  }

  try {
    // Fetch office IP data with URL parameters
    const officeIpResponse = await getAllOfficeIps({
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 10,
      search: params.search as string,
      is_active: params.is_active ? params.is_active === "true" : undefined,
    });
    if (officeIpResponse.success) {
      initialOfficeIpData = officeIpResponse;
    } else {
      initialOfficeIpData = {
        success: false,
        message: "Failed to load office IP data",
        data: null,
      };
    }
  } catch (error) {
    console.error("Error fetching office IP data:", error);
    // Initialize with empty data structure if server fetch fails
    initialOfficeIpData = {
      success: false,
      message: "Failed to load office IP data",
      data: null,
    };
  }

  // Fetch system settings
  initialSystemSettings = await getSystemSettings();

  // Fetch active roles for mobile login control
  try {
    const rolesResponse = await getAllActiveRoles();
    if (rolesResponse.success && rolesResponse.data) {
      initialRoles = rolesResponse.data;
    }
  } catch (error) {
    console.error("Error fetching roles:", error);
  }

  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "IP & Mobile Management", href: "/admin/ip-mobile-blocked" },
  ];

  return (
    <div className="space-y-6">
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED}
      >
        <Breadcrumbs items={breadcrumbsItems} />
        <IPMobileBlockedManager
          initialData={initialData}
          searchParams={params}
          initialOfficeIpData={initialOfficeIpData}
          initialSystemSettings={initialSystemSettings}
          initialRoles={initialRoles}
        />
      </StrictUserPermissionsWrapper>
    </div>
  );
}
