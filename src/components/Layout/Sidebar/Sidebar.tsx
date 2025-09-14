"use client";

import React, { useState, useCallback } from "react";
import { PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { MenuItem as MenuItemType } from "@/types/sidebar";
import { MenuItem } from "./MenuItem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { menuData as menuItems } from "@/data/menuData";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { IUserSession } from "@/hook/useHasPermission";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface SidebarProps {
  user: IUserSession;
}

export const Sidebar: React.FC<SidebarProps> = ({ user }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  const pathname = usePathname();
  const router = useRouter();

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => !prev);
  };

  const handleMobileClose = () => {
    setIsMobileOpen(false);
  };

  const handleToggleExpand = useCallback((id: string) => {
    setExpandedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, []);

  const handleItemClick = useCallback(
    (item: MenuItemType) => {
      if (item.href) {
        router.push(item.href);
        handleMobileClose();
      }
    },
    [router]
  );

  const filterMenuItems = useCallback(
    (items: MenuItemType[], query: string): MenuItemType[] => {
      if (!query.trim()) return items;

      const filtered: MenuItemType[] = [];

      for (const item of items) {
        const matchesSearch = item.label
          .toLowerCase()
          .includes(query.toLowerCase());
        const filteredChildren = item.children
          ? filterMenuItems(item.children, query)
          : [];

        if (matchesSearch || filteredChildren.length > 0) {
          const filteredItem = {
            ...item,
            children:
              filteredChildren.length > 0 ? filteredChildren : undefined,
          };

          filtered.push(filteredItem);

          setTimeout(() => {
            setExpandedItems((prev) => new Set([...prev, item.id]));
          }, 0);
        }
      }

      return filtered;
    },
    []
  );

  const filteredMenuItems = filterMenuItems(menuItems, searchQuery);

  const mobileOverlay = isMobileOpen && (
    <div
      className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-300"
      onClick={handleMobileClose}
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
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Top Section */}
        <div className="flex flex-col flex-shrink-0 bg-[#212222] text-white">
          {/* <div className="flex items-center justify-between p-4 border-b border-border"> */}
          <div className="flex items-center justify-between p-4 bg-[#212222]">
            {!isCollapsed && (
              <div className="flex items-center gap-2 ">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  {/* <span className="text-primary-foreground font-bold text-sm">
                    A
                  </span> */}
                  <Image
                    src="/logo.png"
                    alt="Logo"
                    width={32}
                    height={32}
                    className="rounded object-cover"
                  />
                </div>
                <span className="font-semibold text-lg">Admin Panel</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleMobileClose}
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
                  placeholder="Search menu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 bg-background text-gray-700"
                />
              </div>
              {searchQuery && (
                <div className="mt-2 text-xs text-muted-foreground">
                  {filteredMenuItems.length} result
                  {filteredMenuItems.length !== 1 ? "s" : ""} found
                </div>
              )}
            </div>
          )}

          {/* <Separator className="bg-amber-400" /> */}
        </div>

        {/* Menu List */}
        <div className="flex-1 overflow-y-auto scrollbar-hide bg-[#212222] text-white">
          <ScrollArea className="px-2 py-2">
            <div className="space-y-1 ">
              {filteredMenuItems.map((item) => (
                <MenuItem
                  key={item.id}
                  item={item}
                  level={0}
                  isCollapsed={isCollapsed}
                  expandedItems={expandedItems}
                  onToggleExpand={handleToggleExpand}
                  onItemClick={handleItemClick}
                  currentPath={pathname}
                />
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Footer */}
        {!isCollapsed && (
          <>
            {/* <Separator className="bg-amber-400" /> */}
            <div className="p-4 flex-shrink-0 bg-[#212222]/90 text-white">
              <div className="flex items-center gap-2">
                <Avatar className="h-7 w-7">
                  <AvatarImage
                    src={
                      user?.image ??
                      "https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=64&h=64&dpr=1"
                    }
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
          </>
        )}
      </div>
    </>
  );
};
