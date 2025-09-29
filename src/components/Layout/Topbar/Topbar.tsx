"use client";

import React, { useState } from "react";
import { useTheme } from "next-themes";
import {
  Bell,
  Search,
  Settings,
  User,
  LogOut,
  Moon,
  Sun,
  ChevronDown,
  Mail,
  HelpCircle,
  Shield,
  Activity,
  MessageSquare,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { IUserSession } from "@/hook/useHasPermission";

interface TopbarProps {
  className?: string;
  user: IUserSession;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: "info" | "warning" | "success" | "error";
  read: boolean;
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    title: "New Order Received",
    message: "Order #12345 has been placed by John Doe",
    time: "2 minutes ago",
    type: "success",
    read: false,
  },
  {
    id: "2",
    title: "Low Stock Alert",
    message: 'Product "Wireless Headphones" is running low on stock',
    time: "15 minutes ago",
    type: "warning",
    read: false,
  },
  {
    id: "3",
    title: "System Update",
    message: "System maintenance scheduled for tonight at 2 AM",
    time: "1 hour ago",
    type: "info",
    read: true,
  },
  {
    id: "4",
    title: "Payment Failed",
    message: "Payment for order #12340 has failed",
    time: "2 hours ago",
    type: "error",
    read: false,
  },
  {
    id: "5",
    title: "New User Registration",
    message: "Sarah Wilson has registered as a new customer",
    time: "3 hours ago",
    type: "info",
    read: true,
  },
];

export const Topbar: React.FC<TopbarProps> = ({ className, user }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState(mockNotifications);
  const { theme, setTheme } = useTheme();
  const router = useRouter();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "success":
        return <div className="w-2 h-2 bg-green-500 rounded-full" />;
      case "warning":
        return <div className="w-2 h-2 bg-yellow-500 rounded-full" />;
      case "error":
        return <div className="w-2 h-2 bg-red-500 rounded-full" />;
      default:
        return <div className="w-2 h-2 bg-blue-500 rounded-full" />;
    }
  };

  const handleMobileToggle = () => {
    setIsMobileOpen((prev) => !prev);
  };

  const handleSignOut = () => {
    // document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

    // // Redirect to login
    // router.replace("/admin/login");
    signOut({ callbackUrl: "/admin/login" });
  };

  return (
    <header
      className={cn(
        " border-b border-border px-4 sm:px-6 py-[14px] flex items-center justify-between bg-[#212222]/90 text-white",
        className
      )}
    >
      {/* Left Section - Title and Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={handleMobileToggle}
          className="h-9 w-9 lg:hidden flex-shrink-0"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-white">
            Dashboard
          </h1>
          {/* <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
            <span>Admin Panel</span>
            <span>/</span>
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-foreground">Overview</span>
          </div> */}
        </div>
      </div>

      {/* Center Section - Search */}
      {/* <div className="hidden md:flex flex-1 max-w-md mx-4 lg:mx-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search anything..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-white border-border/50 focus:bg-background text-black"
          />
        </div>
      </div> */}

      {/* Right Section - Actions and Profile */}
      <div className="flex items-center gap-1 sm:gap-2">
        {/* Mobile search button */}
        <Button variant="ghost" size="icon" className="h-9 w-9 md:hidden">
          <Search className="h-4 w-4" />
        </Button>

        {/* User Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-9 px-1 sm:px-2 gap-1 sm:gap-2 hover:bg-transparent"
            >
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
              <div className="hidden lg:flex flex-col items-start">
                <span className="text-sm font-medium text-white/80">
                  {user?.name ?? ""}
                </span>
                <span className="text-xs text-white/80">{user.role ?? ""}</span>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground hidden sm:block" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-fit">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{user?.name ?? ""}</p>
                <p className="text-xs text-muted-foreground">
                  {user?.email ?? ""}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/admin/profile")}>
              <User className="mr-2 h-4 w-4" />
              Profile Settings
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-red-600 focus:text-red-600"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
