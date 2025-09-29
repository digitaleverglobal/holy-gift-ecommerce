"use client";

import type React from "react";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  Search,
  Menu,
  X,
  Phone,
  Package,
  GitCompare,
  HeadphonesIcon,
  HelpCircle,
  SearchIcon,
} from "lucide-react";
import Image from "next/image";

interface NavigationLink {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PHONE_NUMBER = "+880 17 195 50005";

const NAVIGATION_LINKS: NavigationLink[] = [
  { href: "/shop", label: "Shop", icon: Menu },
  { href: "/track-order", label: "Track Order", icon: Package },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/support", label: "Customer Support", icon: HeadphonesIcon },
  { href: "/help", label: "Need Help", icon: HelpCircle },
];

const SOCIAL_LINKS = [
  { href: "#", name: "Twitter" },
  { href: "#", name: "Facebook" },
  { href: "#", name: "Pinterest" },
  { href: "#", name: "Reddit" },
  { href: "#", name: "YouTube" },
  { href: "#", name: "Instagram" },
];

function SocialIcon({ name }: { name: string }) {
  const iconProps = { width: "16", height: "16", fill: "currentColor" };

  switch (name) {
    case "Twitter":
      return (
        <svg {...iconProps} viewBox="0 0 16 16">
          <path d="M5.03184 14.5024C11.0699 14.5024 14.3718 9.49712 14.3718 5.15672C14.3718 5.01457 14.3689 4.87307 14.3625 4.73216C15.005 4.26698 15.5595 3.69102 16 3.03127C15.4118 3.29293 14.7789 3.46903 14.1149 3.54843C14.7926 3.1418 15.3129 2.49849 15.5584 1.73168C14.914 2.11417 14.2091 2.38381 13.4739 2.52897C12.8749 1.89051 12.0221 1.4912 11.0778 1.4912C9.26494 1.4912 7.79489 2.96218 7.79489 4.77539C7.79489 5.03317 7.82374 5.28383 7.88006 5.52435C5.15177 5.38698 2.73252 4.07994 1.11343 2.09251C0.821818 2.59378 0.668434 3.16348 0.668943 3.74344C0.668943 4.88302 1.24846 5.88902 2.12976 6.47758C1.60846 6.46165 1.0986 6.32076 0.643057 6.06675C0.642569 6.08054 0.642569 6.09398 0.642569 6.10871C0.642569 7.69943 1.77408 9.02758 3.27613 9.32853C2.99402 9.4054 2.70292 9.44427 2.41054 9.4441C2.19938 9.4441 1.99359 9.42332 1.79359 9.3849C2.21151 10.69 3.42335 11.6397 4.86013 11.6663C3.73659 12.5474 2.32127 13.0722 0.783024 13.0722C0.521349 13.0725 0.259888 13.0573 0 13.0267C1.45281 13.9585 3.17789 14.5022 5.032 14.5022" />
        </svg>
      );
    case "Facebook":
      return (
        <svg {...iconProps} viewBox="0 0 16 16">
          <path
            fillRule="evenodd"
            d="M8 0C12.4183 0 16 3.58173 16 8C16 12.4183 12.4183 16 8 16C3.58173 16 0 12.4183 0 8C0 3.58173 3.58173 0 8 0Z"
          />
          <path
            d="M9.04144 15.9328V9.75225H10.7849L11.016 7.57698H9.04144L9.04437 6.48815C9.04437 5.92079 9.0983 5.61693 9.91372 5.61693H11.0038V3.44129H9.25992C7.16524 3.44129 6.42808 4.49647 6.42808 6.27124V7.57714H5.12231V9.75262H6.42808V15.8452C6.93677 15.9465 7.46267 16 8.00114 16C8.34899 16 8.69648 15.9776 9.04144 15.9328Z"
            fill="#34514F"
          />
        </svg>
      );
    case "Pinterest":
      return (
        <svg width="14" height="16" fill="currentColor" viewBox="0 0 14 16">
          <path d="M6.02418 0.0531158C3.36532 0.349933 0.715837 2.50108 0.606483 5.57391C0.537747 7.45011 1.07046 8.85765 2.85605 9.25288C3.63089 7.88596 2.60609 7.58446 2.44675 6.59559C1.79219 2.54325 7.12084 -0.220268 9.90936 2.60887C11.8387 4.56786 10.5686 10.5948 7.45671 9.96837C4.47604 9.37004 8.9158 4.57255 6.53658 3.63054C4.60258 2.86507 3.57466 5.97227 4.49167 7.51572C3.95427 10.1699 2.79668 12.671 3.26534 16C4.78536 14.8971 5.29776 12.785 5.71799 10.5823C6.4819 11.0463 6.88964 11.529 7.86445 11.604C11.4591 11.8821 13.4665 8.01562 12.976 4.44913C12.5401 1.28725 9.38446 -0.321811 6.02418 0.0531158Z" />
        </svg>
      );
    case "YouTube":
      return (
        <svg width="16" height="12" fill="currentColor" viewBox="0 0 16 12">
          <path d="M8.35392 11.5023L5.07659 11.4424C4.01547 11.4215 2.9517 11.4632 1.91138 11.2469C0.328813 10.9237 0.216699 9.33902 0.0993827 8.00977C-0.062267 6.14102 0.000312411 4.23835 0.305366 2.38519C0.477579 1.34538 1.15531 0.724916 2.20339 0.657397C5.74144 0.412363 9.30301 0.441402 12.8332 0.55572C13.2061 0.566199 13.5814 0.623478 13.9491 0.688676C15.7638 1.00667 15.808 2.80246 15.9257 4.31419C16.043 5.84151 15.9935 7.37667 15.7692 8.89359C15.5893 10.1496 15.2452 11.2028 13.7926 11.3045C11.9727 11.4375 10.1946 11.5445 8.36952 11.5104C8.3696 11.5023 8.35912 11.5023 8.35392 11.5023ZM6.42717 8.32257C7.79863 7.53539 9.14392 6.76133 10.5075 5.97943C9.13352 5.19225 7.79079 4.41818 6.42717 3.63628V8.32257Z" />
        </svg>
      );
    case "Instagram":
      return (
        <svg {...iconProps} viewBox="0 0 16 16">
          <path d="M5.60062 8C5.60062 6.67457 6.67485 5.59981 8.00034 5.59981C9.32582 5.59981 10.4006 6.67457 10.4006 8C10.4006 9.32543 9.32582 10.4002 8.00034 10.4002C6.67485 10.4002 5.60062 9.32543 5.60062 8ZM4.30308 8C4.30308 10.0419 5.95833 11.6971 8.00034 11.6971C10.0423 11.6971 11.6976 10.0419 11.6976 8C11.6976 5.95808 10.0423 4.30289 8.00034 4.30289C5.95833 4.30289 4.30313 5.95796 4.30313 8H4.30308Z" />
        </svg>
      );
    default:
      return (
        <svg {...iconProps} viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="8" />
        </svg>
      );
  }
}

interface SearchSuggestion {
  id: string;
  title: string;
  category?: string;
  price?: number;
  image?: string;
  slug?: string;
}

export function Navigation() {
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
        `/api/admin/products?search=${encodeURIComponent(
          query
        )}&limit=5&status=active`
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
            })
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

  const handleMobileNavClick = () => {
    setIsMenuOpen(false);
  };

  return (
    <>
      <TopHeaderBar />

      <MainNavigation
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

      {/* <SecondaryNavigation
        isMenuOpen={isMenuOpen}
        onMobileNavClick={handleMobileNavClick}
      /> */}
    </>
  );
}

function TopHeaderBar() {
  return (
    <div className="bg-slate-700 text-white py-2">
      <div className=" w-full md:max-w-5/6 mx-auto md:px-0 px-4">
        <div className="flex items-center justify-between text-sm">
          {/* Welcome Message */}
          <div className="flex items-center space-x-4">
            <span>
              Need any help?{" "}
              <Link href="/support" className="text-amber-400 underline">
                Contact support
              </Link>
            </span>
          </div>

          {/* Social Links */}
          <div className="flex items-center space-x-4">
            <span>Follow us:</span>
            <div className="flex items-center space-x-2">
              {SOCIAL_LINKS.map((social) => (
                <Link
                  key={social.name}
                  href={social.href}
                  className="hover:text-gray-300 transition-colors"
                  aria-label={`Follow us on ${social.name}`}
                >
                  <SocialIcon name={social.name} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface MainNavigationProps {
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
  return (
    <nav className="bg-white w-full  md:max-w-5/6 mx-auto shadow-none border-b border-gray-100">
      <div className="  px-4 md:px-0">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Logo />

          <DesktopSearchBar
            searchQuery={searchQuery}
            handleSearchInput={handleSearchInput}
            handleSearch={handleSearch}
            suggestions={suggestions}
            showSuggestions={showSuggestions}
            isLoadingSuggestions={isLoadingSuggestions}
            onSuggestionClick={onSuggestionClick}
          />

          <MobileMenuButton
            isMenuOpen={isMenuOpen}
            setIsMenuOpen={setIsMenuOpen}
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
      </div>
    </nav>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center space-x-3">
      <div className="flex items-center">
        <div className="w-10 h-10  rounded flex items-center justify-center mr-2">
          <Image src="/logo.png" alt="Logo" width={36} height={36} />
        </div>
        <span className="font-bold text-2xl text-gray-900">HOLY GIFT</span>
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
    <div className="hidden md:flex items-center justify-end flex-1 max-w-lg ">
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
            className="w-full h-10 pl-10 pr-12 text-sm bg-white border border-gray-200 rounded-lg shadow-none hover:border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary/10 transition-all duration-200 placeholder:text-gray-400"
          />
          <div className="absolute inset-y-0 right-0 flex items-center">
            <Button
              type="submit"
              size="sm"
              onMouseDown={(e) => {
                // Prevent input from losing focus when clicking search button
                e.preventDefault();
              }}
              className="mr-1 h-8 w-8 bg-primary hover:bg-primary/90 text-white rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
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
                                  src={suggestion.image}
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
                                  <p className="text-sm font-bold text-primary ml-2">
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
}

function MobileMenuButton({
  isMenuOpen,
  setIsMenuOpen,
}: MobileMenuButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="md:hidden"
      onClick={() => setIsMenuOpen(!isMenuOpen)}
      aria-label={isMenuOpen ? "Close menu" : "Open menu"}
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
                                  src={suggestion.image}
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
                                  <p className="text-sm font-bold text-primary ml-2">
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

interface SecondaryNavigationProps {
  isMenuOpen: boolean;
  onMobileNavClick: () => void;
}

function SecondaryNavigation({
  isMenuOpen,
  onMobileNavClick,
}: SecondaryNavigationProps) {
  return (
    <nav className="bg-white border-b border-gray-200 relative">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <DesktopNavigationLinks />

          <ContactInfo />

          <MobileNavigationMenu
            isMenuOpen={isMenuOpen}
            onNavClick={onMobileNavClick}
          />
        </div>
      </div>
    </nav>
  );
}

function DesktopNavigationLinks() {
  return (
    <div className="hidden md:flex items-center space-x-8">
      {NAVIGATION_LINKS.map(({ href, label, icon: Icon }, index) => (
        <Link
          key={href}
          href={href}
          className={`flex items-center space-x-2 px-4 py-2 rounded transition-colors font-medium ${
            index === 0
              ? "bg-slate-600 text-white hover:bg-slate-700"
              : "text-gray-700 hover:text-emerald-600"
          }`}
        >
          <Icon className="w-4 h-4" />
          <span>{label}</span>
        </Link>
      ))}
    </div>
  );
}

function ContactInfo() {
  return (
    <div className="flex items-center space-x-2 text-gray-900 font-semibold">
      <Phone className="w-4 h-4" />
      <span>{PHONE_NUMBER}</span>
    </div>
  );
}

interface MobileNavigationMenuProps {
  isMenuOpen: boolean;
  onNavClick: () => void;
}

function MobileNavigationMenu({
  isMenuOpen,
  onNavClick,
}: MobileNavigationMenuProps) {
  if (!isMenuOpen) return null;

  return (
    <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-gray-200 py-4 z-50 shadow-lg">
      <div className="container mx-auto px-4 space-y-3">
        {NAVIGATION_LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center space-x-2 py-2 text-gray-700 hover:text-emerald-600 transition-colors font-medium"
            onClick={onNavClick}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </Link>
        ))}

        <div className="flex items-center space-x-2 py-2 text-gray-900 font-semibold border-t pt-3">
          <Phone className="w-4 h-4" />
          <span>{PHONE_NUMBER}</span>
        </div>
      </div>
    </div>
  );
}
