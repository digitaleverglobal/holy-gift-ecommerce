"use client";

import React from "react";
import { ChevronRight, ChevronDown } from "lucide-react";
import { MenuItemProps } from "@/types/sidebar";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Link from "next/link";

// Dynamic icon import helper
const getIcon = (iconName?: string) => {
  if (!iconName) return null;

  try {
    const lucideIcons = require("lucide-react");
    const IconComponent = lucideIcons[iconName];
    return IconComponent ? <IconComponent size={18} /> : null;
  } catch (error) {
    return null;
  }
};

export const MenuItem: React.FC<MenuItemProps & { currentPath: string }> = ({
  item,
  level = 0,
  isCollapsed = false,
  expandedItems,
  onToggleExpand,
  onItemClick,
  currentPath,
}) => {
  const hasChildren = item.children && item.children.length > 0;
  const isExpanded = expandedItems.has(item.id);
  const icon = getIcon(item.icon);
  const itemPath = item.href?.split("?")[0];
  const isActive =
    !!itemPath &&
    (item.href?.includes("?")
      ? currentPath === itemPath
      : currentPath === itemPath || currentPath.startsWith(`${itemPath}/`));

  const handleClick = (e: React.MouseEvent) => {
    if (hasChildren) {
      e.preventDefault();
      onToggleExpand(item.id);
    }
    if (onItemClick && item.href) {
      onItemClick(item);
    }
  };

  const contentClasses = cn(
    "w-full cursor-pointer justify-start h-auto py-2.5 px-3 text-left font-normal transition-all duration-200",
    "hover:bg-primary/5 hover:text-primary",
    isActive
      ? "bg-primary text-primary-foreground hover:text-primary-foreground hover:bg-primary/90"
      : "",
    !isCollapsed &&
      (level === 0
        ? "pl-4"
        : level === 1
          ? "pl-9"
          : `pl-${Math.min(9 + (level - 2) * 4, 16)}`),
    isCollapsed && level === 0 && "px-2 justify-center",
  );

  const contentInner = (
    <div className="flex items-center gap-3 w-full min-w-0">
      {icon && level <= 1 && (
        <span
          className={cn(
            "flex-shrink-0 transition-colors duration-200",
            isActive && "text-primary-foreground ",
          )}
        >
          {icon}
        </span>
      )}

      {!isCollapsed && (
        <>
          <span
            className={cn("flex-1 truncate text-sm", isActive && "font-medium")}
          >
            {item.label}
          </span>

          {item.badge && (
            <Badge
              variant={isActive ? "secondary" : "outline"}
              className="ml-auto flex-shrink-0 text-xs bg-amber-200 "
            >
              {item.badge}
            </Badge>
          )}

          {hasChildren && (
            <span className={cn("flex-shrink-0 ml-1", level > 1 ? "ml-1" : "")}>
              {isExpanded ? (
                <ChevronDown
                  size={16}
                  className="transition-transform duration-200"
                />
              ) : (
                <ChevronRight
                  size={16}
                  className="transition-transform duration-200"
                />
              )}
            </span>
          )}
        </>
      )}
    </div>
  );

  const itemContent =
    item.href && !hasChildren ? (
      <Link
        href={item.href}
        className={cn(contentClasses, "flex items-center")}
        onClick={handleClick}
      >
        {contentInner}
      </Link>
    ) : (
      <Button variant="ghost" className={contentClasses} onClick={handleClick}>
        {contentInner}
      </Button>
    );

  return (
    <div className="w-full ">
      {isCollapsed && level === 0 ? (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>{itemContent}</TooltipTrigger>
            <TooltipContent side="right" className="ml-2">
              <p>{item.label}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : (
        itemContent
      )}

      {hasChildren && isExpanded && !isCollapsed && (
        <div className="mt-1 space-y-2 overflow-hidden ">
          <div
            className={cn(
              "animate-in slide-in-from-top-2 duration-200 ",
              "border-l border-border ",
              level > 0 ? "ml-6" : "",
              level > 2 ? "ml-4" : "",
            )}
          >
            {item.children!.map((child) => (
              <MenuItem
                key={child.id}
                item={child}
                level={level + 1}
                isCollapsed={isCollapsed}
                expandedItems={expandedItems}
                onToggleExpand={onToggleExpand}
                onItemClick={onItemClick}
                currentPath={currentPath}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
