import Link from "next/link";
import { ArrowRight, Play, Apple } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { StaticPagesFooter } from "./StaticPagesFooter";

export function Footer() {
  const quickLinks = [
    { name: "Customer Support", href: "/support" },
    { name: "All Products", href: "/products" },
    { name: "Categories", href: "/categories" },
    { name: "Track My Order", href: "/track-my-order" },
  ];

  return (
    <footer className="bg-[#212222]/90 text-white">
      <div className="w-full md:max-w-5/6  mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Brand Section */}
          <div className="sm:col-span-2 lg:col-span-1 space-y-4 lg:space-y-6">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-bold text-lg sm:text-xl">HOLY GIFT</span>
            </div>

            {/* Customer Support */}
            <div className="space-y-2">
              <p className="text-gray-400 text-sm">Customer Supports:</p>
              <p className="text-white font-semibold text-base sm:text-lg">
                +880 17 195 50005
              </p>
            </div>

            {/* Company Info */}
            <div className="space-y-2 text-gray-400 text-xs sm:text-sm leading-relaxed">
              <p>Corporate and promotional gift item supplier in Bangladesh</p>
              <p className="hidden sm:block">
                ট্রেড লাই: 500/C (ঢাকা দক্ষিণ সিটি কর্পোরেশন এলাকা), মিরপুর ঢাকা
                ১২১৬
              </p>
              <p className="hidden sm:block">
                ট্রেড লাইসেন্স নং: TRAD/ DSCC/009284/2024
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="font-semibold text-base sm:text-lg">QUICK LINKS</h3>
            <ul className="space-y-2 sm:space-y-3">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-white text-xs sm:text-sm transition-colors block"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Download App */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="font-semibold text-base sm:text-lg">DOWNLOAD APP</h3>
            <div className="space-y-2 sm:space-y-3">
              {/* Google Play */}
              <Button
                variant="outline"
                className="w-full bg-transparent border-gray-600 text-white hover:bg-gray-700 h-auto p-2 sm:p-3 justify-start text-xs sm:text-sm"
                asChild
              >
                <Link
                  href="#"
                  className="flex items-center space-x-2 sm:space-x-3"
                >
                  <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current flex-shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-xs text-gray-400">Get it now</p>
                    <p className="text-xs sm:text-sm font-medium">
                      Google Play
                    </p>
                  </div>
                </Link>
              </Button>

              {/* App Store */}
              <Button
                variant="outline"
                className="w-full bg-transparent border-gray-600 text-white hover:bg-gray-700 h-auto p-2 sm:p-3 justify-start text-xs sm:text-sm"
                asChild
              >
                <Link
                  href="#"
                  className="flex items-center space-x-2 sm:space-x-3"
                >
                  <Apple className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-xs text-gray-400">Get it now</p>
                    <p className="text-xs sm:text-sm font-medium">App Store</p>
                  </div>
                </Link>
              </Button>
            </div>
          </div>

          {/* Static Pages */}
          <StaticPagesFooter />
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-gray-700 mt-6 sm:mt-8 pt-4 sm:pt-6 text-center">
          <p className="text-gray-400 text-xs sm:text-sm">
            HOLY GIFT © 2025. Design by SOFT-HEXIS
          </p>
        </div>
      </div>
    </footer>
  );
}
