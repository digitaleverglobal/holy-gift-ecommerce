"use client";

import type React from "react";
import Link from "next/link";
import { Search, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  return (
    <>
      <nav className="bg-white border-b border-gray-200">
        <div className="container mx-auto ">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">M</span>
              </div>
              <span className="font-bold text-xl text-gray-900">
                ModernShop
              </span>
            </Link>

            {/* Search Bar - Desktop */}
            <form
              onSubmit={handleSearch}
              className="hidden md:flex items-center flex-1 max-w-2xl mx-8"
            >
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search for products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <Button
                type="submit"
                className="ml-2 bg-amber-600 hover:bg-amber-700"
              >
                Search
              </Button>
            </form>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </Button>
          </div>

          {/* Mobile Search */}
          {isMenuOpen && (
            <div className="md:hidden py-4 border-t">
              <form onSubmit={handleSearch} className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    type="text"
                    placeholder="Search for products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </form>
            </div>
          )}
        </div>
      </nav>

      <nav className="bg-gradient-to-r from-amber-50 to-amber-100  border-b border-amber-100 ">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-12">
            <div className="hidden md:flex items-center space-x-8">
              <Link
                href="/brands"
                className="text-gray-700 hover:text-emerald-600 transition-colors font-medium"
              >
                Brands
              </Link>
              <Link
                href="/about"
                className="text-gray-700 hover:text-emerald-600 transition-colors font-medium"
              >
                About Us
              </Link>
              <Link
                href="/support"
                className="text-gray-700 hover:text-emerald-600 transition-colors font-medium"
              >
                Support
              </Link>
              <Link
                href="/privacy"
                className="text-gray-700 hover:text-emerald-600 transition-colors font-medium"
              >
                Privacy Policy
              </Link>
            </div>

            {/* Mobile secondary nav */}
            {isMenuOpen && (
              <div className="md:hidden absolute top-full left-0 right-0 bg-gray-50 border-b border-gray-200 py-4">
                <div className="max-w-7xl mx-auto px-4 space-y-2">
                  <Link
                    href="/brands"
                    className="block py-2 text-gray-700 hover:text-emerald-600 transition-colors font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Brands
                  </Link>
                  <Link
                    href="/about"
                    className="block py-2 text-gray-700 hover:text-emerald-600 transition-colors font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    About Us
                  </Link>
                  <Link
                    href="/support"
                    className="block py-2 text-gray-700 hover:text-emerald-600 transition-colors font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Support
                  </Link>
                  <Link
                    href="/privacy"
                    className="block py-2 text-gray-700 hover:text-emerald-600 transition-colors font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Privacy Policy
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
