import Link from "next/link";
import { ArrowRight, Play, Apple } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export function Footer() {
  const topCategories = [
    { name: "Computer & Laptop", href: "/categories/computer-laptop" },
    { name: "SmartPhone", href: "/categories/smartphone" },
    { name: "Headphone", href: "/categories/headphone" },
    { name: "Accessories", href: "/categories/accessories", highlight: true },
    { name: "Camera & Photo", href: "/categories/camera-photo" },
    { name: "TV & Homes", href: "/categories/tv-homes" },
  ];

  const quickLinks = [
    { name: "Shop Product", href: "/products" },
    { name: "Shopping Cart", href: "/cart" },
    { name: "Wishlist", href: "/wishlist" },
    { name: "Compare", href: "/compare" },
    { name: "Track Order", href: "/track-order" },
    { name: "Customer Help", href: "/support" },
    { name: "About Us", href: "/about" },
  ];

  const popularTags = [
    "Game",
    "iPhone",
    "TV",
    "Asus Laptops",
    "Macbook",
    "SSD",
    "Graphics Card",
    "Power Bank",
    "Smart TV",
    "Speaker",
    "Tablet",
    "Microwave",
    "Samsung",
  ];

  return (
    <footer className="bg-slate-800 text-white">
      <div className="w-full md:max-w-11/12 mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Brand Section */}
          <div className="lg:col-span-1 space-y-6">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10  rounded flex items-center justify-center">
                <Image src="/logo.png" alt="Logo" width={36} height={36} />
              </div>
              <span className="font-bold text-xl">HOLY GIFT</span>
            </div>

            {/* Customer Support */}
            <div className="space-y-2">
              <p className="text-gray-400 text-sm">Customer Supports:</p>
              <p className="text-white font-semibold text-lg">
                +880 17 195 50005
              </p>
            </div>

            {/* Company Info */}
            <div className="space-y-2 text-gray-400 text-sm leading-relaxed">
              <p>Corporate and promotional gift item supplier in Bangladesh</p>
              <p>
                ট্রেড লাই: 500/C (ঢাকা দক্ষিণ সিটি কর্পোরেশন এলাকা), মিরপুর ঢাকা
                ১২১৬
              </p>
              <p>ট্রেড লাইসেন্স নং: TRAD/ DSCC/009284/2024</p>
            </div>
          </div>

          {/* Top Category */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">TOP CATEGORY</h3>
            <ul className="space-y-3">
              {topCategories.map((category) => (
                <li key={category.name}>
                  <Link
                    href={category.href}
                    className={`text-sm transition-colors flex items-center ${
                      category.highlight
                        ? "text-yellow-400 hover:text-yellow-300"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    {category.name}
                    {category.highlight && (
                      <span className="ml-2 w-2 h-2 bg-yellow-400 rounded-full"></span>
                    )}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/products"
                  className="text-yellow-400 hover:text-yellow-300 text-sm flex items-center group"
                >
                  Browse All Product
                  <ArrowRight className="ml-1 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">QUICK LINKS</h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Download App */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">DOWNLOAD APP</h3>
            <div className="space-y-3">
              {/* Google Play */}
              <Button
                variant="outline"
                className="w-full bg-transparent border-gray-600 text-white hover:bg-gray-700 h-auto p-3 justify-start"
                asChild
              >
                <Link href="#" className="flex items-center space-x-3">
                  <Play className="w-6 h-6 fill-current" />
                  <div className="text-left">
                    <p className="text-xs text-gray-400">Get it now</p>
                    <p className="text-sm font-medium">Google Play</p>
                  </div>
                </Link>
              </Button>

              {/* App Store */}
              <Button
                variant="outline"
                className="w-full bg-transparent border-gray-600 text-white hover:bg-gray-700 h-auto p-3 justify-start"
                asChild
              >
                <Link href="#" className="flex items-center space-x-3">
                  <Apple className="w-6 h-6" />
                  <div className="text-left">
                    <p className="text-xs text-gray-400">Get it now</p>
                    <p className="text-sm font-medium">App Store</p>
                  </div>
                </Link>
              </Button>
            </div>
          </div>

          {/* Popular Tags */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">POPULAR TAG</h3>
            <div className="flex flex-wrap gap-2">
              {popularTags.map((tag) => (
                <Link
                  key={tag}
                  href={`/search?q=${tag.toLowerCase()}`}
                  className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white text-sm rounded-md transition-colors"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-gray-700 mt-8 pt-6 text-center">
          <p className="text-gray-400 text-sm">
            HOLY GIFT © 2025. Design by SOFT-HEXIS
          </p>
        </div>
      </div>
    </footer>
  );
}
