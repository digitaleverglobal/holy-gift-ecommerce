"use client";

import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { MenuItem as MenuItemType } from "@/types/sidebar";
import { MenuItem } from "./MenuItem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { menuData as menuItems } from "@/data/menuData";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { IUserSession } from "@/hook/useHasPermission";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUserPermissionsStore } from "@/store/user-permission-store";
import { useSession } from "next-auth/react";
import { Skeleton } from "@/components/ui/skeleton";
import { getFullUrl } from "@/lib/uploadToCloud";
import { ISiteConfig } from "@/features/admin/content-management/types/navbar.types";
import {
  collectItemIds,
  filterMenuItemsByQuery,
  findActiveBranch,
  getBranchPath,
} from "./sidebarNavigation";

/** Remembers the collapsed state and the open branch between visits. */
const SIDEBAR_STATE_KEY = "admin-sidebar-state";

interface SidebarProps {
  user: Partial<IUserSession> & { _id: string };
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  siteConfig?: ISiteConfig | null;
  hideIVRDashboard?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  isMobileOpen,
  onMobileClose,
  siteConfig,
  hideIVRDashboard = false,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  // Exactly one branch is open at a time, stored as the id trail from the root.
  // With 24 top-level groups, letting several stand open turned the sidebar
  // into a very long scroll.
  const [openBranch, setOpenBranch] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const hasRestoredState = useRef(false);

  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { permissionsMap } = useUserPermissionsStore();

  // Check if permissions are still loading
  const isLoadingPermissions =
    status === "loading" ||
    (session?.user?.role !== "superadmin" &&
      session?.user?.role !== "masteradmin" &&
      Object.keys(permissionsMap).length === 0);

  // Filter menu items based on permissions
  const filterMenuByPermissions = useCallback(
    (items: MenuItemType[]): MenuItemType[] => {
      const visibleItems = items
        .filter(
          (item) =>
            !item.superAdminOnly || session?.user?.role === "superadmin",
        )
        .map((item) =>
          item.children
            ? { ...item, children: filterMenuByPermissions(item.children) }
            : item,
        );
      // Superadmin and masteradmin see everything
      if (
        session?.user?.role === "superadmin" ||
        session?.user?.role === "masteradmin"
      ) {
        return visibleItems;
      }

      return visibleItems
        .map((item) => {
          // Check if item has children
          if (item.children) {
            // Recursively filter children
            const filteredChildren = item.children;

            // If no children have permission, hide parent
            if (filteredChildren.length === 0) {
              return null;
            }

            // Return parent with filtered children
            return {
              ...item,
              children: filteredChildren,
            };
          }

          // For items without children, check permission
          if (item.permission) {
            // If user doesn't have permission, hide item
            const requiredPermissions = Array.isArray(item.permission)
              ? item.permission
              : [item.permission];
            if (
              !requiredPermissions.some(
                (permission) => permissionsMap[permission],
              )
            ) {
              return null;
            }
          }

          return item;
        })
        .filter((item): item is MenuItemType => item !== null);
    },
    [permissionsMap, session?.user?.role],
  );

  // Apply permission filtering first, then search filtering
  const permissionFilteredMenu = useMemo(() => {
    const filtered = filterMenuByPermissions(menuItems);
    if (hideIVRDashboard) {
      return filtered.filter((item) => item.id !== "ivr-dashboard");
    }
    return filtered;
  }, [filterMenuByPermissions, hideIVRDashboard]);

  // ── Restore the previous session's sidebar state ──
  // Declared before the active-route effect below so that, on a reload, the
  // branch of the page you are actually on wins over the stored one.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SIDEBAR_STATE_KEY);
      if (!stored) return;
      const saved = JSON.parse(stored) as {
        isCollapsed?: boolean;
        openBranch?: string[];
      };
      if (typeof saved.isCollapsed === "boolean") {
        setIsCollapsed(saved.isCollapsed);
      }
      if (Array.isArray(saved.openBranch)) {
        setOpenBranch((current) =>
          current.length ? current : saved.openBranch!,
        );
      }
    } catch {
      /* unreadable or disabled storage — fall back to defaults */
    }
  }, []);

  // ── Open the branch that contains the current page ──
  useEffect(() => {
    const activeBranch = findActiveBranch(permissionFilteredMenu, pathname ?? "");
    if (activeBranch.length > 0) setOpenBranch(activeBranch);
  }, [pathname, permissionFilteredMenu]);

  // ── Remember collapsed state + open branch ──
  useEffect(() => {
    // The first pass still holds the defaults — writing them would overwrite
    // what the restore effect above is about to apply.
    if (!hasRestoredState.current) {
      hasRestoredState.current = true;
      return;
    }
    try {
      window.localStorage.setItem(
        SIDEBAR_STATE_KEY,
        JSON.stringify({ isCollapsed, openBranch }),
      );
    } catch {
      /* storage full or unavailable — state simply is not remembered */
    }
  }, [isCollapsed, openBranch]);

  // ── Ctrl/Cmd+K focuses the menu search, Escape clears it ──
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        // The search box is hidden while collapsed, so open up first
        setIsCollapsed(false);
        requestAnimationFrame(() => searchInputRef.current?.focus());
        return;
      }
      if (
        event.key === "Escape" &&
        document.activeElement === searchInputRef.current
      ) {
        setSearchQuery("");
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => !prev);
  };

  const handleToggleExpand = useCallback(
    (id: string) => {
      setOpenBranch((current) => {
        // Closing: drop this item and anything nested below it
        if (current.includes(id)) return current.slice(0, current.indexOf(id));
        // Opening: switch to this branch, which closes the previous one
        return getBranchPath(permissionFilteredMenu, id);
      });
    },
    [permissionFilteredMenu],
  );

  const handleItemClick = useCallback(
    (item: MenuItemType) => {
      if (item.href) {
        router.push(item.href);
        if (onMobileClose) {
          onMobileClose();
        }
      }
    },
    [router, onMobileClose],
  );

  const isSearching = searchQuery.trim().length > 0;

  const filteredMenuItems = useMemo(
    () => filterMenuItemsByQuery(permissionFilteredMenu, searchQuery),
    [permissionFilteredMenu, searchQuery],
  );

  // While searching every matching branch is shown open, derived from the
  // results rather than stored — so clearing the box restores the open branch
  // instead of leaving the whole tree expanded.
  const expandedItems = useMemo(
    () =>
      isSearching
        ? new Set(collectItemIds(filteredMenuItems))
        : new Set(openBranch),
    [isSearching, filteredMenuItems, openBranch],
  );

  const mobileOverlay = isMobileOpen && (
    <div
      className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-300"
      onClick={onMobileClose}
    />
  );

  return (
    <>
      {mobileOverlay}
      <div
        className={cn(
          "flex flex-col h-screen bg-card border-r border-border transition-all duration-300 ease-in-out",
          isCollapsed ? "lg:w-16" : "lg:w-72",
          "fixed lg:relative left-0 top-0 z-50 w-96 lg:w-auto",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        {/* Top Section */}
        <div className="flex flex-col flex-shrink-0 bg-[#212222] text-white">
          <div className="flex items-center justify-between p-4 bg-[#212222]">
            {!isCollapsed && (
              <div className="flex items-center gap-2 ">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Image
                    src={getFullUrl(siteConfig?.logo || "/logo.png")}
                    alt="Logo"
                    width={32}
                    height={32}
                    className="rounded object-cover"
                  />
                </div>
                <span className="font-semibold text-lg">
                  {siteConfig?.site_name || "Admin Panel"}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={onMobileClose}
                className="h-8 w-8 lg:hidden"
              >
                <X size={18} />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={handleToggleCollapse}
                className="h-8 w-8 hidden lg:flex"
              >
                {isCollapsed ? (
                  <PanelLeftOpen size={18} />
                ) : (
                  <PanelLeftClose size={18} />
                )}
              </Button>
            </div>
          </div>

          {/* Search */}
          {!isCollapsed && (
            <div className="p-4 pb-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  placeholder="Search menu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-12 h-9 bg-background text-gray-700"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    aria-label="Clear menu search"
                    onClick={() => {
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-gray-900"
                  >
                    <X size={14} />
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-gray-300 bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
                    Ctrl K
                  </kbd>
                )}
              </div>
              {isSearching && (
                <div className="mt-2 text-xs text-muted-foreground">
                  {filteredMenuItems.length} result
                  {filteredMenuItems.length !== 1 ? "s" : ""} found
                </div>
              )}
            </div>
          )}
        </div>

        {/* Menu List */}
        <div className="flex-1 overflow-y-auto scrollbar-hide bg-[#212222] text-white sidebar-container">
          <ScrollArea className="px-2 py-2">
            <div className="space-y-1 ">
              {isLoadingPermissions ? (
                // Skeleton loader while permissions are loading
                <div className="space-y-2">
                  {[...Array(12)].map((_, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 px-3 py-2"
                    >
                      <Skeleton className="h-8 w-6 rounded bg-gray-700" />
                      {!isCollapsed && (
                        <Skeleton className="h-8 flex-1 bg-gray-700" />
                      )}
                    </div>
                  ))}
                </div>
              ) : filteredMenuItems.length > 0 ? (
                filteredMenuItems.map((item) => (
                  <MenuItem
                    key={item.id}
                    item={item}
                    level={0}
                    isCollapsed={isCollapsed}
                    expandedItems={expandedItems}
                    onToggleExpand={handleToggleExpand}
                    onItemClick={handleItemClick}
                    currentPath={pathname ?? ""}
                  />
                ))
              ) : (
                !isCollapsed && (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    {searchQuery
                      ? "No menu items found"
                      : "No accessible menu items"}
                  </div>
                )
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Footer */}
        {!isCollapsed && (
          <div className="p-4 flex-shrink-0 bg-[#212222]/90 text-white">
            <div className="flex items-center gap-2">
              <Avatar className="h-7 w-7">
                <AvatarImage
                  src={user?.image ? getFullUrl(user.image) : "/noavatar.jpg"}
                  className="object-cover border-2 border-white rounded-full"
                />
                <AvatarFallback className="bg-[#3b82f6] text-white">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {user?.name ?? ""}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email ?? ""}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
