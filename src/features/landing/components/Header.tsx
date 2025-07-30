"use client";
import React, { useState } from "react";
import { Search, ShoppingCart, User, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface HeaderProps {
  isLoggedIn: boolean;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export default function Header({
  isLoggedIn,
  mobileMenuOpen,
  setMobileMenuOpen,
}: HeaderProps) {
  return (
    <header className="bg-white shadow-sm sticky top-0 z-50 ">
      <div className="max-w-7xl  mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <h1 className="text-2xl font-bold text-emerald-600">LOGO</h1>
          </div>

          {/* Search Bar - Hidden on mobile */}
          <div className="hidden md:flex flex-1 max-w-2xl mx-8">
            <div className="relative w-full">
              <Input
                type="text"
                placeholder="I am shopping for..."
                className="w-full pl-4 pr-12 py-2 rounded-full border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
              />
              <Button
                size="sm"
                className="absolute right-1 top-1 rounded-full bg-emerald-600 hover:bg-emerald-700"
              >
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Right side icons */}
          <div className="flex items-center space-x-2">
            {/* <Button
              variant="ghost"
              size="sm"
              className="relative hidden md:flex"
            >
              <ShoppingCart className="h-5 w-5" />
              <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-emerald-600 text-xs">
                3
              </Badge>
            </Button> */}

            {/* Desktop Auth Buttons */}
            <div className="hidden md:flex items-center space-x-2">
              {isLoggedIn ? (
                <Button variant="ghost" size="sm">
                  <User className="h-5 w-5 mr-2" />
                  Profile
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-emerald-600 text-emerald-600 hover:bg-emerald-50 bg-transparent"
                  >
                    Login
                  </Button>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    Register
                  </Button>
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="md:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80">
                <SheetHeader>
                  <SheetTitle className="text-emerald-600">Menu</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-4 px-4">
                  {/* Auth Section */}
                  {!isLoggedIn && (
                    <div className="space-y-2 pb-4 border-b px-3">
                      <Button className="w-full bg-emerald-600 hover:bg-emerald-700">
                        Register
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full border-emerald-600 text-emerald-600 hover:bg-emerald-50 bg-transparent"
                      >
                        Login
                      </Button>
                    </div>
                  )}

                  {/* Navigation Links */}
                  <div className="space-y-3">
                    <a
                      href="#"
                      className="block py-2 text-gray-700 hover:text-emerald-600 font-medium"
                    >
                      Home
                    </a>
                    <a
                      href="#"
                      className="block py-2 text-gray-700 hover:text-emerald-600 font-medium"
                    >
                      All Brands
                    </a>
                    <a
                      href="#"
                      className="block py-2 text-gray-700 hover:text-emerald-600 font-medium"
                    >
                      About Us
                    </a>
                    <a
                      href="#"
                      className="block py-2 text-gray-700 hover:text-emerald-600 font-medium"
                    >
                      Support
                    </a>
                    <a
                      href="#"
                      className="block py-2 text-gray-700 hover:text-emerald-600 font-medium"
                    >
                      Privacy Policy
                    </a>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="md:hidden pb-4">
          <div className="relative">
            <Input
              type="text"
              placeholder="I am shopping for..."
              className="w-full pl-4 pr-12 py-2 rounded-full border-gray-300 focus:border-emerald-500 focus:ring-emerald-500"
            />
            <Button
              size="sm"
              className="absolute right-1 top-1 rounded-full bg-emerald-600 hover:bg-emerald-700"
            >
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop Secondary Navigation */}
      <div className="bg-emerald-600 text-white hidden md:block">
        <div className="max-w-7xl mx-auto  px-4">
          <div className="flex items-center space-x-8 h-12">
            {/* <span className="font-medium">Categories</span> */}
            <a href="#" className="hover:text-emerald-200">
              Home
            </a>
            <a href="#" className="hover:text-emerald-200">
              All Brands
            </a>
            <a href="#" className="hover:text-emerald-200">
              About Us
            </a>
            <a href="#" className="hover:text-emerald-200">
              Support
            </a>
            <a href="#" className="hover:text-emerald-200">
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
