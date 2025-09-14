"use client";
import React from "react";
import { PermissionCode } from "../lib/constants";
import { IUserSession, useHasPermission } from "@/hook/useHasPermission";
import BrandSkeleton from "../../brands/components/BrandSkeleton";
import { AccessDenied } from "./AccessDenied";
import { ErrorPermissions } from "./ErrorPermissions";
import { useRouter } from "next/navigation";

interface AccessWrapperProps {
  permissionCode: PermissionCode;
  children: React.ReactNode;
  user: IUserSession;
  loader?: React.ReactNode; // optional loader prop
}

const AccessWrapper: React.FC<AccessWrapperProps> = ({
  permissionCode,
  children,
  user,
  loader = <BrandSkeleton />, // default loader
}) => {
  const { hasPermission, isLoading, error } = useHasPermission(
    user,
    permissionCode
  );

  const router = useRouter();

  if (isLoading) return <>{loader}</>;

  if (error) {
    return (
      <ErrorPermissions
        onRetry={() => router.refresh()}
        onGoHome={() => router.push("/admin/dashboard")}
        error={error}
      />
    );
  }

  if (!hasPermission) return <AccessDenied />;

  return <>{children}</>;
};

export default AccessWrapper;
