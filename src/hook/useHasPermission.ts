// hooks/useHasPermission.ts
import {
  PermissionCode,
  PermissionFeature,
  PERMISSIONS,
} from "@/features/admin/permission/lib/constants";
import { useEffect, useRef, useState } from "react";

export interface IUserSession {
  _id: string;
  email?: string;
  role?: string;
  isActive?: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  address?: string;
  id?: string;
  token?: string;
  accessToken?: string;
  first_name?: string;
  last_name?: string;
  name?: string | null;
  image?: string | null | undefined;
  phone?: string;
  admin_role?: string;
  photo?: string;
  district?: string;
  thana?: string;
  status?: string;
  lastLogin?: string | Date;
}

type UseHasPermissionReturn<T extends PermissionCode | PermissionCode[]> = {
  hasPermission: T extends PermissionCode
    ? boolean
    : Record<PermissionCode, boolean>;
  isLoading: boolean;
  error: Error | null;
};

async function checkPermission(
  session: IUserSession | null | undefined,
  actionCodes: PermissionCode | PermissionCode[]
): Promise<boolean | Record<PermissionCode, boolean>> {
  if (!session || !session.role || !session.token) {
    throw new Error("Unauthorized: No valid session provided");
  }

  const response = await fetch("/api/admin/permissions/check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({ actionCodes }),
  });

  if (!response.ok) {
    throw new Error(`Failed to check permission: ${response.statusText}`);
  }

  return response.json();
}

export function useHasPermission<T extends PermissionCode | PermissionCode[]>(
  session: IUserSession | null | undefined,
  actionCodes: T
): UseHasPermissionReturn<T> {
  const [hasPermission, setHasPermission] = useState<
    T extends PermissionCode ? boolean : Record<PermissionCode, boolean>
  >(
    (Array.isArray(actionCodes)
      ? actionCodes.reduce((acc: Record<PermissionCode, boolean>, code) => {
          acc[code] = false;
          return acc;
        }, {} as Record<PermissionCode, boolean>)
      : (false as
          | boolean
          | Record<PermissionCode, boolean>)) as T extends PermissionCode
      ? boolean
      : Record<PermissionCode, boolean>
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const cache = useRef<Map<string, { data: any; timestamp: number }>>(
    new Map()
  );
  const cacheDuration = 1000 * 60 * 5; // 5 minutes

  // ✅ Create a stable key for dependencies
  const actionKey = Array.isArray(actionCodes)
    ? actionCodes.join(",")
    : actionCodes;

  useEffect(() => {
    if (session?.role === "superadmin" || session?.role === "masteradmin") {
      setHasPermission(
        Array.isArray(actionCodes)
          ? (actionCodes.reduce(
              (acc: Record<PermissionCode, boolean>, code) => {
                acc[code] = true;
                return acc;
              },
              {} as Record<PermissionCode, boolean>
            ) as T extends PermissionCode
              ? boolean
              : Record<PermissionCode, boolean>)
          : (true as T extends PermissionCode
              ? boolean
              : Record<PermissionCode, boolean>)
      );
      setIsLoading(false);
      setError(null);
      return;
    }

    if (!session || !session.role || !session.token) {
      setHasPermission(
        Array.isArray(actionCodes)
          ? (actionCodes.reduce(
              (acc: Record<PermissionCode, boolean>, code) => {
                acc[code] = false;
                return acc;
              },
              {}
            ) as T extends PermissionCode
              ? boolean
              : Record<PermissionCode, boolean>)
          : (false as T extends PermissionCode
              ? boolean
              : Record<PermissionCode, boolean>)
      );
      setIsLoading(false);
      setError(new Error("Unauthorized: No valid session"));
      return;
    }

    const cacheKey = JSON.stringify([actionKey, session.id]);
    const cached = cache.current.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < cacheDuration) {
      setHasPermission(
        cached.data as T extends PermissionCode
          ? boolean
          : Record<PermissionCode, boolean>
      );
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    checkPermission(session, actionCodes)
      .then((data) => {
        setHasPermission(
          data as T extends PermissionCode
            ? boolean
            : Record<PermissionCode, boolean>
        );
        cache.current.set(cacheKey, { data, timestamp: Date.now() });
        setIsLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err : new Error("Unknown error"));
        setHasPermission(
          Array.isArray(actionCodes)
            ? (actionCodes.reduce(
                (acc: Record<PermissionCode, boolean>, code) => {
                  acc[code] = false;
                  return acc;
                },
                {}
              ) as T extends PermissionCode
                ? boolean
                : Record<PermissionCode, boolean>)
            : (false as T extends PermissionCode
                ? boolean
                : Record<PermissionCode, boolean>)
        );
        setIsLoading(false);
      });
  }, [session, actionKey]); // ✅ actionKey is stable

  return {
    hasPermission,
    isLoading,
    error,
  };
}

export function getFeaturePermissions(
  feature: PermissionFeature
): PermissionCode[] {
  return Object.values(PERMISSIONS[feature]) as PermissionCode[];
}
