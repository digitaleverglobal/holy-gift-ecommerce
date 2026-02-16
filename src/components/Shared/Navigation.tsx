"use client";

import type React from "react";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import { ISocialLink } from "@/features/admin/content-management/types/social-links.types";
import { INavbarItem } from "@/features/admin/content-management/types/navbar.types";
import { ISiteConfig } from "@/features/admin/content-management/types/navbar.types";
import SocialIcon from "@/components/Shared/SocialIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useSession, signOut } from "next-auth/react";

import {
  Search,
  Menu,
  X,
  Package,
  SearchIcon,
  User,
  LogOut,
  ShoppingCart,
} from "lucide-react";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useCartStore } from "@/store/cart-store";
import { CartSidebar } from "@/features/client/cart/components/CartSidebar";
import { Badge } from "@/components/ui/badge";

interface SearchSuggestion {
  id: string;
  title: string;
  category?: string;
  price?: number;
  image?: string;
  slug?: string;
}

interface NavigationProps {
  socialLinks?: ISocialLink[];
  navbarItems?: INavbarItem[];
  siteConfig?: ISiteConfig | null;
}

export function Navigation({
  socialLinks = [],
  navbarItems = [],
  siteConfig = null,
}: NavigationProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const router = useRouter();

  // Use debounced search query
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Fetch search suggestions
  const fetchSuggestions = async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsLoadingSuggestions(false);
      return;
    }

    setIsLoadingSuggestions(true);
    try {
      const response = await fetch(
        `/api/products?search=${encodeURIComponent(
          query,
        )}&limit=5&status=active`,
      );

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data.products) {
          const searchSuggestions: SearchSuggestion[] = data.data.products.map(
            (product: any) => ({
              id: product._id,
              title: product.title,
              category: product.category_id?.title,
              price: product.special_price || product.regular_price,
              image: product.images?.[0],
              slug: product.slug,
            }),
          );
          setSuggestions(searchSuggestions);
          setShowSuggestions(true);
        } else {
          // Handle case when no products found
          setSuggestions([]);
          setShowSuggestions(true);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error("Error fetching suggestions:", error);
      setSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  // Effect to trigger search when debounced query changes
  useEffect(() => {
    if (debouncedSearchQuery !== searchQuery) {
      // Show loading state when user is still typing
      if (searchQuery.length >= 2) {
        setIsLoadingSuggestions(true);
        setShowSuggestions(true);
      }
    } else {
      // Debounced query matches current query, perform search
      fetchSuggestions(debouncedSearchQuery);
    }
  }, [debouncedSearchQuery, searchQuery]);

  // Handle search input changes
  const handleSearchInput = (value: string) => {
    setSearchQuery(value);

    if (value.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsLoadingSuggestions(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuery = searchQuery.trim();

    if (trimmedQuery) {
      router.push(`/search?q=${encodeURIComponent(trimmedQuery)}`);
      setSearchQuery("");
      setShowSuggestions(false);
      setIsMenuOpen(false);
    }
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    if (suggestion.slug) {
      router.push(`/products/${suggestion.slug}`);
    } else {
      router.push(`/search?q=${encodeURIComponent(suggestion.title)}`);
    }
    setSearchQuery("");
    setShowSuggestions(false);
    setIsMenuOpen(false);
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowSuggestions(false);
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  return (
    <>
      <TopHeaderBar socialLinks={socialLinks} siteConfig={siteConfig} />

      <MainNavigation
        navbarItems={navbarItems}
        siteConfig={siteConfig}
        searchQuery={searchQuery}
        handleSearchInput={handleSearchInput}
        handleSearch={handleSearch}
        suggestions={suggestions}
        showSuggestions={showSuggestions}
        isLoadingSuggestions={isLoadingSuggestions}
        onSuggestionClick={handleSuggestionClick}
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
      />

      <CartSidebar />

      {/* <SecondaryNavigation
        isMenuOpen={isMenuOpen}
        onMobileNavClick={handleMobileNavClick}
      /> */}
    </>
  );
}

function TopHeaderBar({
  socialLinks,
  siteConfig,
}: {
  socialLinks: ISocialLink[];
  siteConfig?: ISiteConfig | null;
}) {
  const topNavbarBgColor = siteConfig?.top_navbar_bg_color || "#212222";
  const topNavbarTextColor = siteConfig?.top_navbar_text_color || "#ffffff";

  return (
    <div
      className="py-2 overflow-x-auto"
      style={{
        backgroundColor: topNavbarBgColor,
        color: topNavbarTextColor,
      }}
    >
      <div className="w-full md:max-w-5/6 mx-auto md:px-0 px-4">
        {/* Mobile Layout (simplified - single row) */}
        <div className="flex items-center justify-between sm:hidden text-xs py-1">
          {/* Call Button */}
          {siteConfig?.customer_support_number && (
            <a
              href={`tel:${siteConfig.customer_support_number}`}
              className=" hover:text-amber-300 flex items-center gap-1"
            >
              📞 Call
            </a>
          )}

          {/* Track Order */}
          <Link
            href="/track-my-order"
            className="text-amber-400 hover:text-amber-300 flex items-center gap-1"
          >
            🚚 Track order
          </Link>

          {/* Follow with Social Links */}
          {socialLinks && socialLinks.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span>Follow:</span>
              <div className="flex items-center gap-1">
                {socialLinks
                  .filter((social) => social.isActive)
                  .sort((a, b) => a.priority - b.priority)
                  .slice(0, 2)
                  .map((social) => (
                    <Link
                      key={social.platform}
                      href={social.url}
                      className="hover:text-amber-400 transition-colors"
                      aria-label={`Follow us on ${social.platform}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <SocialIcon name={social.platform} />
                    </Link>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Tablet and Desktop Layout */}
        <div className="hidden sm:flex items-center justify-between text-sm">
          {/* Welcome Message */}
          <div className="flex items-center space-x-2 lg:space-x-4">
            <span className="whitespace-nowrap text-xs lg:text-sm">
              Need any help?{" "}
              {siteConfig?.customer_support_number && (
                <>
                  <a
                    href={`tel:${siteConfig?.customer_support_number}`}
                    className=" hover:no-"
                  >
                    Call: {siteConfig?.customer_support_number}
                  </a>
                  <span className="px-1 lg:px-2"> or</span>
                </>
              )}
              <Link href="/support" className="text-amber-400  hover:no-">
                Contact support
              </Link>
              🎧
            </span>
          </div>

          {/* Social Links */}
          {socialLinks && socialLinks.length > 0 && (
            <div className="flex items-center space-x-2 lg:space-x-4">
              <div className="flex items-center space-x-2 lg:space-x-4">
                <span className="whitespace-nowrap text-xs lg:text-sm">
                  🚚
                  <Link
                    href="/track-my-order"
                    className="text-amber-400  hover:no- ml-1"
                  >
                    Track your order
                  </Link>
                </span>
              </div>
              <div className="flex items-center space-x-2 lg:space-x-4">
                <span className="whitespace-nowrap text-xs lg:text-sm">
                  Follow us:
                </span>
                <div className="flex items-center space-x-1 lg:space-x-2">
                  {socialLinks
                    .filter((social) => social.isActive)
                    .sort((a, b) => a.priority - b.priority)
                    .map((social) => (
                      <Link
                        key={social.platform}
                        href={social.url}
                        className="hover:text-gray-300 transition-colors"
                        aria-label={`Follow us on ${social.platform}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <SocialIcon name={social.platform} />
                      </Link>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface MainNavigationProps {
  navbarItems: INavbarItem[];
  siteConfig?: ISiteConfig | null;
  searchQuery: string;
  handleSearchInput: (query: string) => void;
  handleSearch: (e: React.FormEvent) => void;
  suggestions: SearchSuggestion[];
  showSuggestions: boolean;
  isLoadingSuggestions: boolean;
  onSuggestionClick: (suggestion: SearchSuggestion) => void;
  isMenuOpen: boolean;
  setIsMenuOpen: (isOpen: boolean) => void;
}

function MainNavigation({
  navbarItems,
  siteConfig,
  searchQuery,
  handleSearchInput,
  handleSearch,
  suggestions,
  showSuggestions,
  isLoadingSuggestions,
  onSuggestionClick,
  isMenuOpen,
  setIsMenuOpen,
}: MainNavigationProps) {
  // Filter and sort active navbar items
  const activeNavbarItems = navbarItems
    .filter((item) => item.is_active)
    .sort((a, b) => a.priority - b.priority);

  const pathname = usePathname();

  // Get dynamic colors from site config
  const navbarBgColor = siteConfig?.navbar_bg_color || "#ffffff";
  const navbarTextPrimaryColor =
    siteConfig?.navbar_text_primary_color || "#000000";
  const navbarTextSecondaryColor =
    siteConfig?.navbar_text_secondary_color || "#6b7280";

  return (
    <nav
      className="w-full shadow-2xl"
      style={{ backgroundColor: navbarBgColor }}
    >
      <div className="w-full md:max-w-5/6 mx-auto shadow-none ">
        <div className="  px-4 md:px-0">
          <div className="flex items-center justify-between h-16 sm:h-20">
            <Logo siteConfig={siteConfig} />

            {/* Desktop Navbar Items */}
            <div className="hidden md:flex items-center space-x-3 flex-1 justify-center">
              {activeNavbarItems.map((item) => {
                const isActive =
                  pathname === item.slug ||
                  (item.slug !== "/" && pathname?.startsWith(item.slug));

                return (
                  <Link
                    key={item.id}
                    href={item.slug}
                    className={`transition-colors font-medium px-3 py-2 rounded-md hover:opacity-80`}
                    style={{
                      color: isActive
                        ? navbarTextPrimaryColor
                        : navbarTextSecondaryColor,
                      backgroundColor: isActive
                        ? "rgba(255,255,255,0.1)"
                        : "transparent",
                    }}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </div>

            <DesktopSearchBar
              searchQuery={searchQuery}
              handleSearchInput={handleSearchInput}
              handleSearch={handleSearch}
              suggestions={suggestions}
              showSuggestions={showSuggestions}
              isLoadingSuggestions={isLoadingSuggestions}
              onSuggestionClick={onSuggestionClick}
            />

            <CartIconButton />

            <CustomerAuthButtons
              siteConfig={siteConfig}
              navbarTextPrimaryColor={navbarTextPrimaryColor}
              navbarTextSecondaryColor={navbarTextSecondaryColor}
            />

            <MobileMenuButton
              isMenuOpen={isMenuOpen}
              setIsMenuOpen={setIsMenuOpen}
              siteConfig={siteConfig}
            />
          </div>

          <MobileSearch
            isMenuOpen={isMenuOpen}
            searchQuery={searchQuery}
            handleSearchInput={handleSearchInput}
            handleSearch={handleSearch}
            suggestions={suggestions}
            showSuggestions={showSuggestions}
            isLoadingSuggestions={isLoadingSuggestions}
            onSuggestionClick={onSuggestionClick}
          />

          {/* Mobile Navbar Items */}
          {isMenuOpen && (
            <div
              className="md:hidden py-3 border-t"
              style={{
                borderColor: `${navbarTextSecondaryColor}30`,
                backgroundColor: navbarBgColor,
              }}
            >
              <div className="space-y-1">
                {activeNavbarItems.map((item) => {
                  const isActive =
                    pathname === item.slug ||
                    (item.slug !== "/" && pathname?.startsWith(item.slug));

                  return (
                    <Link
                      key={item.id}
                      href={item.slug}
                      className={`block px-3 py-2 rounded-md transition-colors font-medium hover:opacity-80`}
                      style={{
                        color: isActive
                          ? navbarTextPrimaryColor
                          : navbarTextSecondaryColor,
                        backgroundColor: isActive
                          ? "rgba(255,255,255,0.1)"
                          : "transparent",
                      }}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.title}
                    </Link>
                  );
                })}

                {/* Mobile Auth Buttons */}
                <CustomerAuthButtons
                  siteConfig={siteConfig}
                  navbarTextPrimaryColor={navbarTextPrimaryColor}
                  navbarTextSecondaryColor={navbarTextSecondaryColor}
                  isMobile={true}
                  onMobileNavClick={() => setIsMenuOpen(false)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

function Logo({ siteConfig }: { siteConfig?: ISiteConfig | null }) {
  const navbarTextPrimaryColor =
    siteConfig?.navbar_text_primary_color || "#000000";

  return (
    <Link href="/" className="flex items-center space-x-3">
      <div className="flex items-center">
        <div className="w-10 h-10 rounded flex items-center justify-center mr-2">
          <Image
            src={getFullUrl(siteConfig?.logo || "/logo.png")}
            alt="Logo"
            width={36}
            height={36}
            className="w-full h-full object-contain"
          />
        </div>
        <span
          className="font-bold text-2xl"
          style={{ color: navbarTextPrimaryColor }}
        >
          {siteConfig?.site_name || "HOLY GIFT"}
        </span>
      </div>
    </Link>
  );
}

interface SearchBarProps {
  searchQuery: string;
  handleSearchInput: (query: string) => void;
  handleSearch: (e: React.FormEvent) => void;
  suggestions: SearchSuggestion[];
  showSuggestions: boolean;
  isLoadingSuggestions: boolean;
  onSuggestionClick: (suggestion: SearchSuggestion) => void;
}

function DesktopSearchBar({
  searchQuery,
  handleSearchInput,
  handleSearch,
  suggestions,
  showSuggestions,
  isLoadingSuggestions,
  onSuggestionClick,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="hidden md:flex items-center justify-end flex-1 max-w-sm ">
      <form onSubmit={handleSearch} className="w-full relative">
        <div className="relative group ">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400 group-focus-within:text-primary transition-colors" />
          </div>
          <Input
            ref={inputRef}
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => handleSearchInput(e.target.value)}
            onFocus={() => {
              // Maintain focus and show suggestions if available
              if (searchQuery.length >= 2) {
                // Re-trigger search to show suggestions
              }
            }}
            onKeyDown={(e) => {
              // Prevent losing focus on backspace
              if (e.key === "Backspace" || e.key === "Delete") {
                e.stopPropagation();
              }
            }}
            className="w-full h-10 pl-10 pr-12 text-sm bg-white border border-gray-200 rounded-lg shadow-none placeholder:text-gray-400 
             focus-visible:!ring-0 focus-visible:!ring-transparent focus-visible:!border-gray-200 focus:!outline-none"
          />
          <div className="absolute inset-y-0 right-0 flex items-center">
            <Button
              type="submit"
              size="sm"
              onMouseDown={(e) => {
                // Prevent input from losing focus when clicking search button
                e.preventDefault();
              }}
              className="mr-1 h-8 w-8 bg-[#333333]/80 hover:bg-primary/90 text-white rounded-md transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <SearchIcon className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Desktop Suggestions */}
        <Popover open={showSuggestions}>
          <PopoverTrigger asChild>
            <div className="absolute inset-0 pointer-events-none" />
          </PopoverTrigger>
          <PopoverContent
            className="w-[var(--radix-popover-trigger-width)] p-0 border-0 shadow-xl rounded-xl mt-2"
            align="start"
            sideOffset={8}
            avoidCollisions={true}
            onOpenAutoFocus={(e) => {
              // Prevent popover from stealing focus from input
              e.preventDefault();
              inputRef.current?.focus();
            }}
            onCloseAutoFocus={(e) => {
              // Prevent popover from stealing focus when closing
              e.preventDefault();
              inputRef.current?.focus();
            }}
          >
            <div
              className="bg-white rounded-xl shadow-xl border border-gray-100 max-h-96 overflow-hidden"
              onMouseDown={(e) => {
                // Prevent clicks on suggestions from stealing focus
                e.preventDefault();
              }}
            >
              {isLoadingSuggestions ? (
                <div className="flex items-center justify-center py-6">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
                  <span className="ml-3 text-sm text-gray-600 font-medium">
                    Searching...
                  </span>
                </div>
              ) : (
                <div className="overflow-y-auto max-h-96">
                  {suggestions.length > 0 ? (
                    <>
                      <div className="px-4 py-2 border-b border-gray-100 bg-gray-50">
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                          Products ({suggestions.length})
                        </p>
                      </div>
                      {suggestions.map((suggestion, index) => (
                        <button
                          key={suggestion.id}
                          onMouseDown={(e) => {
                            // Prevent button from stealing focus
                            e.preventDefault();
                            onSuggestionClick(suggestion);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-blue-50 focus:bg-blue-50 focus:outline-none transition-all duration-150 group border-b border-gray-50 last:border-b-0"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="flex-shrink-0">
                              {suggestion.image ? (
                                <img
                                  src={getFullUrl(suggestion.image)}
                                  alt={suggestion.title}
                                  className="w-12 h-12 object-cover rounded-lg shadow-sm group-hover:shadow-md transition-shadow"
                                />
                              ) : (
                                <div className="w-12 h-12 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center group-hover:from-gray-200 group-hover:to-gray-300 transition-colors">
                                  <Package className="w-6 h-6 text-gray-400" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-primary transition-colors">
                                {suggestion.title}
                              </p>
                              <div className="flex items-center justify-between mt-1">
                                {suggestion.category && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                                    {suggestion.category}
                                  </span>
                                )}
                                {suggestion.price && (
                                  <p className="text-sm  text-primary ml-2">
                                    ৳{suggestion.price.toLocaleString()}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </>
                  ) : (
                    searchQuery.length >= 2 && (
                      <div className="px-4 py-6 text-center">
                        <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm font-medium text-gray-600">
                          No products found
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Try searching with different keywords
                        </p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </form>
    </div>
  );
}

interface MobileMenuButtonProps {
  isMenuOpen: boolean;
  setIsMenuOpen: (isOpen: boolean) => void;
  siteConfig?: ISiteConfig | null;
}

function MobileMenuButton({
  isMenuOpen,
  setIsMenuOpen,
  siteConfig,
}: MobileMenuButtonProps) {
  const navbarTextPrimaryColor =
    siteConfig?.navbar_text_primary_color || "#000000";

  return (
    <Button
      variant="ghost"
      size="icon"
      className="md:hidden"
      onClick={() => setIsMenuOpen(!isMenuOpen)}
      aria-label={isMenuOpen ? "Close menu" : "Open menu"}
      style={{ color: navbarTextPrimaryColor }}
    >
      {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
    </Button>
  );
}

interface MobileSearchProps extends SearchBarProps {
  isMenuOpen: boolean;
}

function MobileSearch({
  isMenuOpen,
  searchQuery,
  handleSearchInput,
  handleSearch,
  suggestions,
  showSuggestions,
  isLoadingSuggestions,
  onSuggestionClick,
}: MobileSearchProps) {
  const mobileInputRef = useRef<HTMLInputElement>(null);

  if (!isMenuOpen) return null;

  return (
    <div className="md:hidden py-3 px-2 border-t border-gray-100 ">
      <form onSubmit={handleSearch} className="mb-2">
        <div className="relative">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400 group-focus-within:text-primary transition-colors" />
            </div>
            <Input
              ref={mobileInputRef}
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={(e) => {
                // Prevent losing focus on backspace
                if (e.key === "Backspace" || e.key === "Delete") {
                  e.stopPropagation();
                }
              }}
              className="w-full h-10 pl-10 pr-4 text-sm bg-white border border-gray-200 rounded-full shadow-sm hover:border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all duration-200 placeholder:text-gray-400"
            />
          </div>

          {/* Mobile Suggestions */}
          {showSuggestions && (
            <div
              className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 max-h-80 overflow-hidden z-50"
              onMouseDown={(e) => {
                // Prevent clicks on suggestions from stealing focus
                e.preventDefault();
              }}
            >
              {isLoadingSuggestions ? (
                <div className="flex items-center justify-center py-6">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
                  <span className="ml-3 text-sm text-gray-600 font-medium">
                    Searching...
                  </span>
                </div>
              ) : (
                <div className="overflow-y-auto max-h-80">
                  {suggestions.length > 0 ? (
                    <>
                      <div className="px-4 py-2 border-b border-gray-100 bg-gray-50">
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                          Products ({suggestions.length})
                        </p>
                      </div>
                      {suggestions.map((suggestion, index) => (
                        <button
                          key={suggestion.id}
                          onMouseDown={(e) => {
                            // Prevent button from stealing focus
                            e.preventDefault();
                            onSuggestionClick(suggestion);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-blue-50 focus:bg-blue-50 focus:outline-none transition-all duration-150 group border-b border-gray-50 last:border-b-0"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="flex-shrink-0">
                              {suggestion.image ? (
                                <img
                                  src={getFullUrl(suggestion.image)}
                                  alt={suggestion.title}
                                  className="w-11 h-11 object-cover rounded-lg shadow-sm group-hover:shadow-md transition-shadow"
                                />
                              ) : (
                                <div className="w-11 h-11 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center group-hover:from-gray-200 group-hover:to-gray-300 transition-colors">
                                  <Package className="w-5 h-5 text-gray-400" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-primary transition-colors leading-tight">
                                {suggestion.title}
                              </p>
                              <div className="flex items-center justify-between mt-1.5">
                                {suggestion.category && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                                    {suggestion.category}
                                  </span>
                                )}
                                {suggestion.price && (
                                  <p className="text-sm  text-primary ml-2">
                                    ৳{suggestion.price.toLocaleString()}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </>
                  ) : (
                    searchQuery.length >= 2 && (
                      <div className="px-4 py-6 text-center">
                        <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm font-medium text-gray-600">
                          No products found
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Try different keywords
                        </p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* Empty state hint */}
          {/* {!showSuggestions && searchQuery.length === 0 && (
            <div className="absolute top-full left-0 right-0 my-2 text-center py-2">
              <p className="text-xs text-gray-400">
                Start typing to search products
              </p>
            </div>
          )} */}
        </div>
      </form>
    </div>
  );
}

interface CustomerAuthButtonsProps {
  siteConfig?: ISiteConfig | null;
  navbarTextPrimaryColor: string;
  navbarTextSecondaryColor: string;
  isMobile?: boolean;
  onMobileNavClick?: () => void;
}

function CustomerAuthButtons({
  siteConfig,
  navbarTextPrimaryColor,
  navbarTextSecondaryColor,
  isMobile = false,
  onMobileNavClick,
}: CustomerAuthButtonsProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const navbarBgColor = siteConfig?.navbar_bg_color || "#ffffff";

  // Get customer user from session if role is customer
  const customerUser = session?.user?.role === "customer" ? session.user : null;
  const isLoading = status === "loading";

  // Handle logout
  const handleLogout = async () => {
    setShowProfileMenu(false);
    await signOut({ redirect: false });
    router.push("/");
    router.refresh();
  };

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    };

    if (showProfileMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showProfileMenu]);

  // Mobile version
  if (isMobile) {
    if (isLoading) {
      return (
        <div
          className="pt-3 border-t mt-3 flex justify-center"
          style={{ borderColor: `${navbarTextSecondaryColor}30` }}
        >
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-gray-600"></div>
        </div>
      );
    }

    return (
      <div
        className="pt-3 border-t mt-3"
        style={{ borderColor: `${navbarTextSecondaryColor}30` }}
      >
        {customerUser ? (
          <div className="space-y-2">
            <div className="flex items-center space-x-3 px-3 py-2">
              {customerUser.photo ? (
                <Image
                  src={getFullUrl(customerUser.photo)}
                  alt={customerUser.name || "Profile"}
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${navbarTextPrimaryColor}20` }}
                >
                  <User
                    className="w-4 h-4"
                    style={{ color: navbarTextPrimaryColor }}
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div
                  className="font-medium text-sm truncate"
                  style={{ color: navbarTextPrimaryColor }}
                >
                  {customerUser.name || "Customer"}
                </div>
                {customerUser.phone && (
                  <div
                    className="text-xs opacity-75 truncate"
                    style={{ color: navbarTextPrimaryColor }}
                  >
                    {customerUser.phone}
                  </div>
                )}
              </div>
            </div>
            <Link
              href="/customer/dashboard/profile"
              onClick={onMobileNavClick}
              className="w-full text-left px-3 py-2 rounded-md transition-colors font-medium hover:opacity-80 flex items-center space-x-2"
              style={{
                color: navbarTextSecondaryColor,
              }}
            >
              <User className="w-4 h-4" />
              <span>Profile</span>
            </Link>
            <button
              onClick={() => {
                handleLogout();
                onMobileNavClick?.();
              }}
              className="w-full text-left px-3 py-2 rounded-md transition-colors font-medium hover:opacity-80 flex items-center space-x-2"
              style={{
                color: navbarTextSecondaryColor,
              }}
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <Link
              href="/login"
              className="block px-3 py-2 rounded-md transition-colors font-medium hover:opacity-80 text-center"
              style={{
                color: navbarTextPrimaryColor,
                backgroundColor: `${navbarTextPrimaryColor}10`,
              }}
              onClick={onMobileNavClick}
            >
              Login
            </Link>
            <Link
              href="/registration"
              className="block px-3 py-2 rounded-md transition-colors font-medium hover:opacity-80 text-center"
              style={{
                color: navbarTextSecondaryColor,
                border: `1px solid ${navbarTextSecondaryColor}50`,
              }}
              onClick={onMobileNavClick}
            >
              Register
            </Link>
          </div>
        )}
      </div>
    );
  }

  // Desktop version
  if (isLoading) {
    return (
      <div className="hidden md:flex items-center space-x-3 ml-4">
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-gray-600"></div>
      </div>
    );
  }

  return (
    <div className="hidden md:flex items-center space-x-3 ml-4">
      {customerUser ? (
        <div className="relative" ref={profileMenuRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center space-x-2 px-3 py-2 rounded-md transition-colors hover:opacity-80"
            style={{
              color: navbarTextPrimaryColor,
              backgroundColor: `${navbarTextPrimaryColor}10`,
            }}
          >
            {customerUser.photo ? (
              <Image
                src={getFullUrl(customerUser.photo)}
                alt={customerUser.name || "Profile"}
                width={32}
                height={32}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${navbarTextPrimaryColor}20` }}
              >
                <User
                  className="w-4 h-4"
                  style={{ color: navbarTextPrimaryColor }}
                />
              </div>
            )}
            <div className="hidden lg:block text-left">
              <div className="font-medium text-sm leading-tight">
                {customerUser.name || "Customer"}
              </div>
              {customerUser.phone && (
                <div className="text-xs opacity-75 leading-tight">
                  {customerUser.phone}
                </div>
              )}
            </div>
          </button>

          {showProfileMenu && (
            <div
              className="absolute right-0 mt-2 w-56 rounded-md shadow-lg z-50 py-1"
              style={{
                backgroundColor: navbarBgColor,
                border: `1px solid ${navbarTextSecondaryColor}30`,
              }}
            >
              <div
                className="px-4 py-3 border-b"
                style={{ borderColor: `${navbarTextSecondaryColor}30` }}
              >
                <p
                  className="text-sm font-medium"
                  style={{ color: navbarTextPrimaryColor }}
                >
                  {customerUser.name || "Customer"}
                </p>
                {customerUser.phone && (
                  <p
                    className="text-xs mt-1"
                    style={{ color: navbarTextSecondaryColor }}
                  >
                    {customerUser.phone}
                  </p>
                )}
                {customerUser.email && (
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: navbarTextSecondaryColor }}
                  >
                    {customerUser.email}
                  </p>
                )}
              </div>
              <Link
                href="/customer/dashboard/profile"
                onClick={() => setShowProfileMenu(false)}
                className="w-full text-left px-4 py-2 text-sm transition-colors hover:opacity-80 flex items-center space-x-2 hover:bg-gray-50"
                style={{ color: navbarTextSecondaryColor }}
              >
                <User className="w-4 h-4" />
                <span>Profile</span>
              </Link>
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-sm transition-colors hover:opacity-80 flex items-center space-x-2 hover:bg-gray-50"
                style={{ color: navbarTextSecondaryColor }}
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <Link
            href="/login"
            className="px-4 py-2 rounded-md transition-colors font-medium hover:opacity-80"
            style={{
              color: navbarTextPrimaryColor,
              backgroundColor: `${navbarTextPrimaryColor}10`,
            }}
          >
            Login
          </Link>
          <Link
            href="/registration"
            className="px-4 py-2 rounded-md transition-colors font-medium hover:opacity-80"
            style={{
              color: navbarTextSecondaryColor,
              border: `1px solid ${navbarTextSecondaryColor}50`,
            }}
          >
            Register
          </Link>
        </>
      )}
    </div>
  );
}

function CartIconButton() {
  const { getItemCount, openCart } = useCartStore();
  const itemCount = getItemCount();

  return (
    <button
      onClick={openCart}
      className="hidden lg:flex relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
      aria-label="Shopping Cart"
    >
      <ShoppingCart className="h-5 w-5" />
      {itemCount > 0 && (
        <Badge
          variant="destructive"
          className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
        >
          {itemCount}
        </Badge>
      )}
    </button>
  );
}
