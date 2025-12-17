import Link from "next/link";
import { ArrowRight, Play, Apple } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { StaticPagesFooter } from "./StaticPagesFooter";
import { ISocialLink } from "@/features/admin/content-management/types/social-links.types";
import { ISiteConfig } from "@/features/admin/content-management/types/navbar.types";
import SocialIcon from "./SocialIcon";
import { getFullUrl } from "@/lib/uploadToCloud";

export function Footer({
  socialLinks,
  siteConfig,
}: {
  socialLinks?: ISocialLink[];
  siteConfig?: ISiteConfig | null;
}) {
  const quickLinks = [
    { name: "Customer Support", href: "/support" },
    { name: "All Products", href: "/products" },
    { name: "Categories", href: "/categories" },
    { name: "Track My Order", href: "/track-my-order" },
  ];

  // Get dynamic colors from site config
  const footerBgColor = siteConfig?.footer_bg_color || "#212222";
  const footerTextPrimaryColor =
    siteConfig?.footer_text_primary_color || "#ffffff";
  const footerTextSecondaryColor =
    siteConfig?.footer_text_secondary_color || "#9ca3af";

  return (
    <footer style={{ backgroundColor: footerBgColor }}>
      <div className="w-full md:max-w-5/6  mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-8">
          {/* Brand Section */}
          <div className="sm:col-span-2 lg:col-span-2 space-y-4 lg:space-y-6">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded flex items-center justify-center">
                <Image
                  src={getFullUrl(siteConfig?.logo || "/logo.png")}
                  alt="Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <span
                className="font-bold text-lg sm:text-xl"
                style={{ color: footerTextPrimaryColor }}
              >
                {siteConfig?.site_name || "HOLY GIFT"}
              </span>
            </div>

            {/* Customer Support */}
            <div className="space-y-2">
              <p
                className="text-sm"
                style={{ color: footerTextSecondaryColor }}
              >
                Customer Supports:
              </p>
              <p
                className="font-semibold text-base sm:text-lg"
                style={{ color: footerTextPrimaryColor }}
              >
                {siteConfig?.customer_support_number || ""}
              </p>
            </div>

            {/* Company Info */}
            <div
              className="space-y-2 text-xs sm:text-sm leading-relaxed"
              style={{ color: footerTextSecondaryColor }}
            >
              <p>
                {siteConfig?.footer_sub_header ||
                  "Corporate and promotional gift item supplier in Bangladesh"}
              </p>
              {siteConfig?.office_address ? (
                <div className="whitespace-pre-line">
                  {siteConfig.office_address}
                </div>
              ) : (
                <>
                  <p className="">
                    ট্রেড লাই: 500/C (ঢাকা দক্ষিণ সিটি কর্পোরেশন এলাকা), মিরপুর
                    ঢাকা ১২১৬
                  </p>
                  <p className="">ট্রেড লাইসেন্স নং: TRAD/ DSCC/009284/2024</p>
                </>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3 sm:space-y-4">
            <h3
              className="font-semibold text-base sm:text-lg"
              style={{ color: footerTextPrimaryColor }}
            >
              Quick Links
            </h3>
            <ul className="space-y-2 sm:space-y-3">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-xs sm:text-sm transition-colors block hover:opacity-80"
                    style={{ color: footerTextSecondaryColor }}
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Download App */}
          <div className="space-y-3 sm:space-y-4">
            <h3
              className="font-semibold text-base sm:text-lg"
              style={{ color: footerTextPrimaryColor }}
            >
              Follow Us
            </h3>
            <div className="flex flex-col items-start justify-start gap-2">
              {socialLinks &&
                socialLinks
                  .filter((social) => social.isActive)
                  .sort((a, b) => a.priority - b.priority)
                  .map((social) => (
                    <div className=" " key={social.id}>
                      <Link
                        key={social.platform}
                        href={social.url}
                        className="transition-colors flex items-center justify-start gap-2 hover:opacity-80"
                        style={{ color: footerTextSecondaryColor }}
                        aria-label={`Follow us on ${social.platform}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <SocialIcon name={social.platform} />
                        <span className="">{social.platform}</span>
                      </Link>
                    </div>
                  ))}
            </div>
          </div>

          {/* Static Pages */}
          <StaticPagesFooter siteConfig={siteConfig} />
        </div>

        <div className="w-full  ">
          <Image
            src="https://securepay.sslcommerz.com/public/image/SSLCommerz-Pay-With-logo-All-Size-01.png"
            alt="Payment Methods"
            width={400}
            height={40}
            className="w-full h-fit mt-6 md:rounded"
          />
        </div>

        {/* Bottom Copyright */}
        <div
          className="border-t mt-6 sm:mt-8 pt-4 sm:pt-6 text-center"
          style={{ borderColor: `${footerTextSecondaryColor}30` }}
        >
          <p
            className="text-xs sm:text-sm"
            style={{ color: footerTextSecondaryColor }}
          >
            {siteConfig?.site_name || ""} © {new Date().getFullYear()}. Develop
            by{" "}
            <Link
              href="https://softhexis.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-blue-300"
            >
              SOFT-HEXIS
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
