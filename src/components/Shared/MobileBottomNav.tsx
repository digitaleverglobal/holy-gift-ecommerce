"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ShoppingCart,
  User,
  LogOut,
  LogIn,
  Package,
  Store,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart-store";
import { Badge } from "@/components/ui/badge";
import { CartSidebar } from "@/features/client/cart/components/CartSidebar";

interface MobileBottomNavProps {
  variant?: "customer" | "home";
}

export function MobileBottomNav({ variant = "home" }: MobileBottomNavProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const router = useRouter();
  const { getItemCount, openCart } = useCartStore();
  const itemCount = getItemCount();

  const isAuthenticated = session?.user?.role === "customer";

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

  const handleCartClick = (e: React.MouseEvent) => {
    if (!isAuthenticated) {
      e.preventDefault();
      openCart();
    }
    // If authenticated, let the Link navigate normally to /customer/dashboard/cart
  };

  // Customer authenticated navigation items
  const customerNavItems = [
    {
      href: "/",
      label: "Home",
      icon: Home,
      isCart: false,
    },
    {
      href: "/customer/dashboard/profile",
      label: "Profile",
      icon: User,
      isCart: false,
    },
    {
      href: "/customer/dashboard/cart",
      label: "Cart",
      icon: ShoppingCart,
      badge: itemCount > 0 ? itemCount : null,
      isCart: true,
    },
    {
      href: "/customer/dashboard/orders",
      label: "Orders",
      icon: Package,
      isCart: false,
    },
  ];

  // Home (not authenticated) navigation items
  const homeNavItems = [
    {
      href: "/",
      label: "Home",
      icon: Home,
      isCart: false,
    },
    {
      href: "#",
      label: "Cart",
      icon: ShoppingCart,
      badge: itemCount > 0 ? itemCount : null,
      isCart: true,
    },
    {
      href: "/shop",
      label: "Shop",
      icon: Store,
      isCart: false,
    },
    {
      href: "/login",
      label: "Login",
      icon: LogIn,
      isCart: false,
    },
  ];

  // Determine which items to show based on authentication
  const navItems = isAuthenticated ? customerNavItems : homeNavItems;

  return (
    <>
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 safe-area-bottom">
        <div
          className={cn(
            "grid",
            isAuthenticated ? "grid-cols-5" : "grid-cols-4",
          )}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={item.isCart ? handleCartClick : undefined}
                className={cn(
                  "flex flex-col items-center justify-center py-3 transition-colors relative",
                  isActive ? "text-emerald-600" : "text-gray-600",
                )}
              >
                {isActive && (
                  <div className="absolute top-0 inset-x-0 h-0.5 bg-emerald-600" />
                )}
                <div className="relative">
                  <Icon className="w-5 h-5 mb-1" />
                  {item.badge && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-2 -right-2 h-4 w-4 flex items-center justify-center p-0 text-xs"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </div>
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            );
          })}

          {/* Logout button only for authenticated users */}
          {isAuthenticated && (
            <button
              onClick={handleLogout}
              className="flex flex-col items-center justify-center py-3 text-gray-600 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-5 h-5 mb-1" />
              <span className="text-xs font-medium">Logout</span>
            </button>
          )}
        </div>
      </nav>

      {/* Cart Sidebar for non-authenticated users */}
      {!isAuthenticated && <CartSidebar />}
    </>
  );
}
