"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  User,
  ShoppingCart,
  Package,
  LogOut,
  Home,
  Settings,
} from "lucide-react";
import { getFullUrl } from "@/lib/uploadToCloud";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Redirect to login if not authenticated or not a customer
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (
      status === "authenticated" &&
      session?.user?.role !== "customer"
    ) {
      router.push("/login");
    }
  }, [status, session, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!session || session.user?.role !== "customer") {
    return null;
  }

  const customerUser = session.user;

  const handleLogout = async () => {
    try {
      await signOut({ redirect: false });
      toast.success("Logged out successfully");
      router.push("/login");
      router.refresh();
    } catch (error) {
      toast.error("Failed to logout");
    }
  };

  const navItems = [
    {
      href: "/customer/dashboard/profile",
      label: "Profile",
      icon: User,
    },
    {
      href: "/customer/dashboard/cart",
      label: "Cart",
      icon: ShoppingCart,
    },
    {
      href: "/customer/dashboard/orders",
      label: "Orders",
      icon: Package,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-20 lg:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-gray-200">
        <div className="flex-1 flex flex-col">
          {/* User Profile Section */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              {customerUser.photo ? (
                <img
                  src={getFullUrl(customerUser.photo)}
                  alt={customerUser.name || "User"}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-100"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center text-white font-semibold text-lg">
                  {customerUser.name?.charAt(0).toUpperCase() || "C"}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {customerUser.name || "Customer"}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {customerUser.email || customerUser.phone}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-0.5">
            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Home className="w-5 h-5 text-gray-400" />
              <span className="font-medium">Home</span>
            </Link>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                    isActive
                      ? "bg-emerald-50 text-emerald-700 font-medium"
                      : "text-gray-700 hover:bg-gray-50 font-medium"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5",
                      isActive ? "text-emerald-600" : "text-gray-400"
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Logout Button */}
          <div className="p-3 border-t border-gray-100">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-md w-full text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors font-medium"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="grid grid-cols-5">
          <Link
            href="/"
            className="flex flex-col items-center justify-center py-3 text-gray-600 hover:text-emerald-600 transition-colors"
          >
            <Home className="w-5 h-5 mb-1" />
            <span className="text-xs font-medium">Home</span>
          </Link>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center py-3 transition-colors relative",
                  isActive ? "text-emerald-600" : "text-gray-600"
                )}
              >
                {isActive && (
                  <div className="absolute top-0 inset-x-0 h-0.5 bg-emerald-600" />
                )}
                <Icon className="w-5 h-5 mb-1" />
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            );
          })}

          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center py-3 text-gray-600 hover:text-red-600 transition-colors"
          >
            <LogOut className="w-5 h-5 mb-1" />
            <span className="text-xs font-medium">Logout</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="lg:ml-64">
        {/* Welcome Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-5">
          <h1 className="text-xl lg:text-2xl font-semibold text-gray-900">
            Welcome back, {customerUser.name?.split(" ")[0] || "Customer"}!
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your profile, orders, and shopping cart
          </p>
        </div>
        <div className="p-4 lg:p-6">
          {/* Page Content */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
