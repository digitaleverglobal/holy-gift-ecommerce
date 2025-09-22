"use client";

import React from "react";
import { useHasPermissionNew } from "@/hook/usePermission";
import { PermissionCode } from "@/features/admin/permission/lib/constants";
import { AccessDenied } from "@/features/admin/permission/components/AccessDenied";
import { useSession } from "next-auth/react";

interface AccessWrapperNewProps {
  children: React.ReactNode;
  permissionCode: PermissionCode;
  loader?: React.ReactNode;
  fallback?: React.ReactNode;
  showLoader?: boolean;
}

export function AccessWrapperNew({
  children,
  permissionCode,
  loader,
  fallback,
  showLoader = true,
}: AccessWrapperNewProps) {
  const { data: session, status } = useSession();
  const { hasPermission, isLoading, isInitialized, error } =
    useHasPermissionNew(permissionCode);

  // Show loader while session is loading
  if (status === "loading") {
    return showLoader && loader ? <>{loader}</> : null;
  }

  // Redirect if not authenticated
  if (status === "unauthenticated") {
    return (
      <AccessDenied
        title="Authentication Required"
        description="Please log in to access this page."
        onGoBack={() => (window.location.href = "/auth/signin")}
      />
    );
  }

  // Handle superadmin - they have access to everything
  if (session?.user?.role === "superadmin") {
    return <>{children}</>;
  }

  // Show loader while permissions are being fetched
  if (isLoading || !isInitialized) {
    return showLoader && loader ? <>{loader}</> : null;
  }

  // Show error if permissions failed to load
  if (error) {
    return (
      <AccessDenied
        title="Permission Error"
        description={`Failed to load permissions: ${error}`}
        onGoBack={() => window.location.reload()}
      />
    );
  }

  // Check permission
  if (!hasPermission) {
    return fallback ? (
      <>{fallback}</>
    ) : (
      <AccessDenied
        title="Access Denied"
        description="You don't have permission to view this page. Please contact your administrator if you believe this is an error."
      />
    );
  }

  // User has permission, render children
  return <>{children}</>;
}
