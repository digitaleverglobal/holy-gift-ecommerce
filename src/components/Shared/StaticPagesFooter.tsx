"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FileText, ExternalLink, Clock } from "lucide-react";
import { IStaticPage } from "@/features/admin/static-page/types/static-page.types";
import { ISiteConfig } from "@/features/admin/content-management/types/navbar.types";
import { getActiveStaticPagesForFooter } from "@/lib/footer-static-pages";

export function StaticPagesFooter({
  siteConfig,
}: {
  siteConfig?: ISiteConfig | null;
}) {
  const [staticPages, setStaticPages] = useState<IStaticPage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  // Get dynamic colors from site config
  const footerTextPrimaryColor =
    siteConfig?.footer_text_primary_color || "#ffffff";
  const footerTextSecondaryColor =
    siteConfig?.footer_text_secondary_color || "#9ca3af";

  useEffect(() => {
    const fetchStaticPages = async () => {
      try {
        setError(false);
        const pages = await getActiveStaticPagesForFooter();
        setStaticPages(pages);
      } catch (error) {
        console.error("Failed to fetch static pages:", error);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStaticPages();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3
          className="font-semibold text-lg flex items-center gap-2"
          style={{ color: footerTextPrimaryColor }}
        >
          <FileText className="w-5 h-5" />
          Important Links
        </h3>
        <div className="space-y-3">
          {[...Array(5)].map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-2 rounded-lg"
              style={{ backgroundColor: `${footerTextSecondaryColor}20` }}
            >
              <div
                className="h-4 rounded animate-pulse flex-1 mr-3"
                style={{ backgroundColor: `${footerTextSecondaryColor}40` }}
              />
              <div
                className="w-3 h-3 rounded animate-pulse"
                style={{ backgroundColor: `${footerTextSecondaryColor}40` }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || staticPages.length === 0) {
    return (
      <div className="space-y-4">
        <h3
          className="font-semibold text-lg flex items-center gap-2"
          style={{ color: footerTextPrimaryColor }}
        >
          <FileText className="w-5 h-5" />
          Important Links
        </h3>
        {error ? (
          <div
            className="flex items-center gap-2 text-sm"
            style={{ color: footerTextSecondaryColor }}
          >
            <Clock className="w-4 h-4" />
            <span>Unable to load pages</span>
          </div>
        ) : (
          <p className="text-sm" style={{ color: footerTextSecondaryColor }}>
            No pages available
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3
        className="font-semibold text-lg flex items-center gap-2"
        style={{ color: footerTextPrimaryColor }}
      >
        Important Links
      </h3>
      <div className="space-y-2">
        {staticPages.slice(0, 6).map((page) => (
          <Link
            key={page._id}
            href={`/pages/${page.slug}`}
            className="block group transition-all duration-200"
          >
            <div
              className="flex items-center justify-between p-3 rounded-lg border border-transparent hover:border-opacity-50 transition-all duration-200"
              style={{
                backgroundColor: `${footerTextSecondaryColor}20`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = `${footerTextSecondaryColor}35`;
                e.currentTarget.style.borderColor = `${footerTextSecondaryColor}50`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = `${footerTextSecondaryColor}20`;
                e.currentTarget.style.borderColor = "transparent";
              }}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div
                  className="w-2 h-2 rounded-full opacity-60 group-hover:opacity-100 transition-opacity"
                  style={{ backgroundColor: footerTextPrimaryColor }}
                />
                <span
                  className="text-sm font-medium truncate group-hover:opacity-90 transition-opacity"
                  style={{ color: footerTextSecondaryColor }}
                >
                  {page.page_title}
                </span>
              </div>
              <ExternalLink
                className="w-3.5 h-3.5 flex-shrink-0 ml-2 group-hover:rotate-12 group-hover:scale-110 transition-all duration-200"
                style={{ color: `${footerTextSecondaryColor}80` }}
              />
            </div>
          </Link>
        ))}

        {staticPages.length > 6 && (
          <div
            className="pt-2 mt-3 border-t"
            style={{ borderColor: `${footerTextSecondaryColor}30` }}
          >
            <Link
              href="/pages"
              className="block text-center py-2 text-sm font-medium transition-colors group hover:opacity-80"
              style={{ color: footerTextPrimaryColor }}
            >
              <span className="flex items-center justify-center gap-2">
                View All Pages
                <ExternalLink className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
