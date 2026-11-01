"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Search, User, LogOut, ChevronDown, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { IUserSession } from "@/hook/useHasPermission";
import { Sidebar } from "../Sidebar/Sidebar";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useDebounce } from "@/hook/useDebounce";
import { ISiteConfig } from "@/features/admin/content-management/types/navbar.types";
import { NotificationBell } from "@/features/admin/notifications/components/NotificationBell";
import { WooWebhookHealthIndicator } from "@/features/admin/integrations/components/WooWebhookHealthIndicator";

interface TopbarProps {
  className?: string;
  user: Partial<IUserSession> & { _id: string };
  siteConfig?: ISiteConfig | null;
  hideIVRDashboard?: boolean;
}

interface QuickSearchResult {
  type: "order" | "incomplete";
  _id: string;
  // Present for type === "order"
  invoice_id?: string;
  order_status?: string;
  createdAt?: string;
  // Present for type === "incomplete"
  phone?: string;
  status?: string;
  customer: { name: string; phone?: string };
}

export const Topbar: React.FC<TopbarProps> = ({
  className,
  user,
  siteConfig,
  hideIVRDashboard = false,
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { data: session } = useSession();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 450);
  const [searchResults, setSearchResults] = useState<QuickSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [totalResults, setTotalResults] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [resultSource, setResultSource] = useState<
    "invoice" | "order" | "incomplete" | "none"
  >("none");
  const [showDropdown, setShowDropdown] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  // Guards against an older, slower request overwriting a newer one's
  // results, and lets us cancel in-flight requests on a new keystroke.
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleMobileToggle = () => setIsMobileOpen((prev) => !prev);
  const handleMobileClose = () => setIsMobileOpen(false);

  const handleSignOut = async () => {
    try {
      // Log the logout activity first
      await fetch("/api/admin/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      console.error("Failed to log logout activity:", error);
      // Continue with logout even if logging fails
    } finally {
      // Always proceed with NextAuth signOut
      // Use window.location.origin to ensure it redirects to the current domain
      // const callbackUrl = `${window.location.origin}/admin/login`;
      await signOut({
        callbackUrl: `/admin/login`,
        redirect: true,
      });
    }
  };

  // Fetches a specific page for a specific term. Pagination (Prev/Next)
  // calls this directly instead of going through a `page`-keyed effect, so a
  // new search term only ever triggers exactly one request instead of two
  // (one for the stale page, one after page resets to 1).
  const fetchResults = useCallback(
    async (term: string, targetPage: number) => {
      const trimmed = term.trim();
      if (trimmed.length < 2) {
        abortControllerRef.current?.abort();
        setSearchResults([]);
        setShowDropdown(false);
        setTotalResults(0);
        setResultSource("none");
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestId = ++requestIdRef.current;

      setSearchLoading(true);
      try {
        const q = encodeURIComponent(trimmed);
        const res = await fetch(
          `/api/admin/order-management/quick-search?query=${q}&page=${targetPage}&limit=${limit}`,
          { signal: controller.signal },
        );
        const json = await res.json();
        // A newer request has already started - ignore this stale response.
        if (requestId !== requestIdRef.current) return;

        // API wraps payload in `data` property
        const payload = json?.data;
        const results: QuickSearchResult[] = payload?.results ?? [];
        const total = payload?.total ?? 0;
        const respPage = payload?.page ?? targetPage;
        const respLimit = payload?.limit ?? limit;
        const source = payload?.source ?? "none";

        setSearchResults(results);
        setTotalResults(total);
        setPage(respPage);
        setLimit(respLimit);
        setResultSource(source);
        setShowDropdown(results.length > 0);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        console.error("Order search failed:", err);
        if (requestId === requestIdRef.current) {
          setSearchResults([]);
          setShowDropdown(false);
          setResultSource("none");
        }
      } finally {
        if (requestId === requestIdRef.current) setSearchLoading(false);
      }
    },
    [limit],
  );

  // A new search term always starts from page 1.
  useEffect(() => {
    setPage(1);
    fetchResults(debouncedQuery, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  // Cancel any in-flight request when the component unmounts.
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      className={cn(
        "border-b border-border px-4 sm:px-6 py-[14px] flex items-center justify-between bg-[#212222]/90 text-white",
        className,
      )}
    >
      {/* Left Section */}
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

        {/* Sidebar controlled here */}
        <div className="md:hidden">
          <Sidebar
            user={session?.user!}
            isMobileOpen={isMobileOpen}
            onMobileClose={handleMobileClose}
            siteConfig={siteConfig}
            hideIVRDashboard={hideIVRDashboard}
          />
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-white">
            Dashboard
          </h1>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-1 sm:gap-2">
        {/* Search (desktop) */}
        <div ref={wrapperRef} className="relative hidden md:block">
          <div className="flex items-center bg-white/10 hover:bg-white/20 transition-colors rounded px-2 py-1 h-9 mr-2 w-80">
            <Search className="h-4 w-4 text-white/80 mr-2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (searchResults.length) setShowDropdown(true);
              }}
              placeholder="Search order by invoice or phone..."
              className="bg-transparent outline-none placeholder:text-white/60 text-sm text-white w-full"
            />
            {searchLoading && (
              <div className="text-xs text-white/60 ml-2">...</div>
            )}
          </div>

          {showDropdown && (
            <div className="absolute right-0 left-0 mt-1 bg-slate-500 backdrop-blur-md border border-white/10 rounded shadow-lg z-50 max-h-96 overflow-auto">
              {resultSource === "incomplete" && searchResults.length > 0 && (
                <div className="px-3 py-1.5 text-[11px] uppercase tracking-wide text-amber-200 bg-amber-500/20 border-b border-white/10">
                  No matching order — showing Incomplete Orders
                </div>
              )}
              {resultSource === "invoice" && totalResults > 1 && (
                <div className="px-3 py-1.5 text-[11px] uppercase tracking-wide text-red-100 bg-red-500/30 border-b border-white/10">
                  {totalResults} orders share this invoice number — check the
                  customer and date
                </div>
              )}
              {searchResults.map((o) =>
                o.type === "incomplete" ? (
                  <button
                    key={o._id}
                    onClick={() => {
                      setShowDropdown(false);
                      setSearchQuery("");
                      router.push(
                        `/admin/order-management/orders/incomplete-orders?query=${encodeURIComponent(
                          o.phone ?? "",
                        )}&status=all&scope=search`,
                      );
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/10 flex flex-col cursor-pointer border-b-2 border-gray-200"
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {o.customer?.name ?? "Unknown"}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide bg-amber-500/30 text-amber-100 px-1.5 py-0.5 rounded">
                        Incomplete Order
                      </span>
                    </span>
                    <span className="text-xs text-white/70">{o.phone ?? "-"}</span>
                    <span className="capitalize text-xs text-white/60">
                      {(o.status ?? "").replace("_", " ")}
                    </span>
                  </button>
                ) : (
                  <button
                    key={o._id}
                    onClick={() => {
                      setShowDropdown(false);
                      setSearchQuery("");
                      router.push(`/admin/order-management/${o._id}`);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/10 flex flex-col cursor-pointer border-b-2 border-gray-200"
                  >
                    <span className="text-sm font-medium text-white">
                      {o.invoice_id ?? "#"}
                    </span>
                    <span className="text-xs text-white/70">
                      {o.customer?.name ?? "Unknown"} • {o.customer?.phone ?? "-"}
                      {o.createdAt &&
                        ` • ${new Date(o.createdAt).toLocaleDateString("en-GB")}`}
                    </span>
                    <span className="capitalize">
                      {(o.order_status ?? "").replace("_", " ")}
                    </span>
                  </button>
                ),
              )}
              {searchResults.length === 0 && (
                <div className="px-3 py-2 text-sm text-white/60">
                  No results
                </div>
              )}
              {/* Footer: total + pagination */}
              <div className="px-3 py-2 text-sm text-white/80 border-t border-white/10 bg-black sticky bottom-0">
                <div className="flex items-center justify-between">
                  <div>
                    Showing {searchResults.length} of {totalResults} results
                    {totalResults > 0 && (
                      <span className="ml-2 text-xs text-white/60">
                        (page {page})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={page <= 1}
                      onClick={() => {
                        const newPage = Math.max(1, page - 1);
                        setPage(newPage);
                        fetchResults(debouncedQuery, newPage);
                      }}
                      className="px-2 py-1 bg-white/10 rounded disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      disabled={page * limit >= totalResults}
                      onClick={() => {
                        const newPage = page + 1;
                        setPage(newPage);
                        fetchResults(debouncedQuery, newPage);
                      }}
                      className="px-2 py-1 bg-white/10 rounded disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Order Management Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            router.push(
              `/admin/order-management?from=${
                new Date(new Date().setDate(new Date().getDate() - 30))
                  .toISOString()
                  .split("T")[0]
              }+00%3A00%3A00&to=${
                new Date().toISOString().split("T")[0]
              }+23%3A59%3A59&page=1`,
            )
          }
          className="hidden sm:flex h-9 px-3 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 transition-colors duration-200"
        >
          🛒 All Orders
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/admin/order-management/create`)}
          className="hidden sm:flex h-9 px-3 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 transition-colors duration-200"
        >
          ⌯⌲ Create Order
        </Button>

        {/* Mobile search button */}
        <Button variant="ghost" size="icon" className="h-9 w-9 md:hidden">
          <Search className="h-4 w-4" />
        </Button>

        <WooWebhookHealthIndicator />
        <NotificationBell />

        {/* User Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-9 px-1 sm:px-2 gap-1 sm:gap-2 hover:bg-transparent"
            >
              <Avatar className="h-9 w-9">
                <AvatarImage
                  src={user?.image ? getFullUrl(user.image) : "/noavatar.jpg"}
                  className="object-cover border-2 border-white rounded-full"
                />
                <AvatarFallback className="bg-[#3b82f6] text-white">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                </AvatarFallback>
              </Avatar>
              <div className="hidden lg:flex flex-col items-start">
                <span className="text-sm font-medium text-white/80">
                  {user?.name ?? ""}
                </span>
                <span className="text-xs text-white/80 bg-emerald-600 px-2 py-0.5 rounded">
                  {user.role === "superadmin" ? "Admin" : "Employee"}
                </span>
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
