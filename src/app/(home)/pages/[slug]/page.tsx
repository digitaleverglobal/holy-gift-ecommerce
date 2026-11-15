import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Calendar } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StaticPageImage } from "@/components/Shared/StaticPageImage";
import { getVideoEmbedUrl } from "@/lib/video-utils";
import { getFullUrl } from "@/lib/uploadToCloud";
import { siteUrl } from "@/config/site";
import { getSiteSettings } from "@/lib/site-settings/server";
export const dynamic = "force-dynamic";
async function getStaticPageBySlug(slug: string) {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    const response = await fetch(
      `${baseUrl}/static-pages?search=${slug}&limit=1`,
      {
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        method: "GET",
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const pages = data.data?.static_pages || [];

    const page = pages.find((p: any) => p.slug === slug && p.is_active);
    return page || null;
  } catch (error) {
    console.error("Error fetching static page:", error);
    return null;
  }
}

interface StaticPageProps {
  params: Promise<{ slug: string }>;
}

export default async function StaticPageView({ params }: StaticPageProps) {
  const resolvedParams = await params;
  const page = await getStaticPageBySlug(resolvedParams.slug);

  if (!page) {
    notFound();
  }

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: page.page_title, href: `/pages/${page.slug}` },
  ];

  const formatDate = (dateString: string) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-[url('/bg1.jpg')]  bg-cover bg-center bg-fixed">
      <div className="bg-gradient-to-l from-white/70 to-white/90 ">
        <div className="w-full md:max-w-5/6 mx-auto py-4 px-2 md:px-0 ">
          <Breadcrumbs items={breadcrumbItems} />

          <article className="space-y-6">
            {
              <div className="space-y-4 px-2 md:px-0">
                <h1 className="text-4xl sm:text-5xl lg:text-5xl font-bold text-gray-900 leading-tight font-bengali">
                  {page.page_title}
                </h1>
                {(page.created_at || page.updated_at) && (
                  <div className="flex flex-wrap gap-4 text-gray-600 text-sm">
                    {page.created_at && (
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(page.created_at)}</span>
                      </div>
                    )}
                  </div>
                )}
                <div className="w-24 h-1 bg-gradient-to-r from-gray-900 to-gray-400 rounded-full" />
              </div>
            }

            <div className="bg-white rounded-md shadow-none border border-gray-100 overflow-hidden">
              <div className="p-8 ">
                <div
                  className="prose prose-lg prose-gray max-w-none font-bengali
                  prose-headings:font-bold prose-headings:text-gray-900 prose-headings:font-bengali
                  prose-h1:text-4xl prose-h1:mb-6 prose-h1:mt-8
                  prose-h2:text-3xl prose-h2:mb-5 prose-h2:mt-8 prose-h2:border-b prose-h2:border-gray-200 prose-h2:pb-3
                  prose-h3:text-2xl prose-h3:mb-4 prose-h3:mt-6
                  prose-p:text-gray-700 prose-p:leading-relaxed prose-p:mb-4
                  prose-a:text-blue-600 prose-a:no-underline hover:prose-a:text-blue-700 hover:prose-a:underline
                  prose-strong:text-gray-900 prose-strong:font-semibold
                  prose-ul:list-disc prose-ul:pl-6 prose-ul:space-y-2
                  prose-ol:list-decimal prose-ol:pl-6 prose-ol:space-y-2
                  prose-li:text-gray-700 prose-li:leading-relaxed
                  prose-blockquote:border-l-4 prose-blockquote:border-gray-300 prose-blockquote:pl-6 prose-blockquote:italic prose-blockquote:text-gray-600
                  prose-code:text-sm prose-code:bg-gray-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-gray-800
                  prose-pre:bg-gray-900 prose-pre:text-gray-100
                  prose-img:rounded-xl prose-img:shadow-md
                  prose-hr:border-gray-200 prose-hr:my-8
                  prose-table:border-collapse prose-table:w-full
                  prose-th:bg-gray-50 prose-th:p-3 prose-th:text-left prose-th:font-semibold
                  prose-td:p-3 prose-td:border-t prose-td:border-gray-200"
                  style={{
                    fontSize: "1.125rem",
                    lineHeight: "1.8",
                    fontFamily:
                      '"Noto Sans Bengali", "Hind Siliguri", "SolaimanLipi", system-ui, sans-serif',
                  }}
                >
                  <div dangerouslySetInnerHTML={{ __html: page.content }} />
                </div>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {page.cover_image && (
                <div className="relative rounded-md overflow-hidden shadow-none col-span-1">
                  <StaticPageImage
                    src={getFullUrl(page.cover_image)}
                    width={1200}
                    height={500}
                    alt={page.page_title}
                    className="w-full h-[400px] sm:h-[400px] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                </div>
              )}

              {page.video_url && (
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 col-span-1">
                  <div className="aspect-video relative bg-gray-900">
                    <iframe
                      src={getVideoEmbedUrl(page.video_url) || page.video_url}
                      className="w-full h-full"
                      allowFullScreen
                      title={page.page_title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      loading="lazy"
                    />
                  </div>
                </div>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: StaticPageProps) {
  const resolvedParams = await params;
  const [page, { siteName }] = await Promise.all([
    getStaticPageBySlug(resolvedParams.slug),
    getSiteSettings(),
  ]);

  if (!page) {
    return {
      title: `পৃষ্ঠা খুঁজে পাওয়া যায়নি | Page Not Found - ${siteName}`,
      description:
        "আপনার খোঁজা পৃষ্ঠাটি পাওয়া যায়নি। অনুগ্রহ করে সঠিক লিংক ব্যবহার করুন। The requested page could not be found.",
      robots: "noindex, nofollow",
    };
  }

  const cleanContent = page.content
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .substring(0, 200);

  const keywords = [
    page.page_title,
    siteName,
    "বাংলাদেশ",
    "Bangladesh",
    "গিফট আইটেম",
    "Corporate Gifts",
    "Promotional Items",
  ]
    .filter(Boolean)
    .join(", ");

  const baseUrl = siteUrl();
  const pageUrl = `${baseUrl}/pages/${page.slug}`;

  return {
    title: `${page.page_title} - ${siteName}`,
    description:
      cleanContent ||
      `${page.page_title} - ${siteName} এ বিস্তারিত তথ্য পড়ুন। Read detailed information about ${page.page_title} at ${siteName}.`,
    keywords,
    authors: [{ name: `${siteName} Team` }],
    creator: siteName,
    publisher: siteName,

    openGraph: {
      title: `${page.page_title} - ${siteName}`,
      description:
        cleanContent || `${page.page_title} সম্পর্কে বিস্তারিত জানুন`,
      url: pageUrl,
      siteName,
      images: page.cover_image
        ? [
            {
              url: page.cover_image,
              width: 1200,
              height: 630,
              alt: page.page_title,
              type: "image/jpeg",
            },
          ]
        : [
            {
              url: `${baseUrl}/logo.png`,
              width: 800,
              height: 600,
              alt: `${siteName} Logo`,
            },
          ],
      locale: "bn_BD",
      alternateLocale: ["en_US"],
      type: "article",
      publishedTime: page.created_at || page.createdAt,
      modifiedTime: page.updated_at || page.updatedAt,
      section: "Information",
      tags: [page.page_title, siteName, "Bangladesh"],
    },

    // No twitter creator/site handle: it was Holy Gift's (@holygiftbd) on every site
    twitter: {
      card: "summary_large_image",
      title: `${page.page_title} - ${siteName}`,
      description: cleanContent || `${page.page_title} - ${siteName}`,
      images: page.cover_image ? [page.cover_image] : [`${baseUrl}/logo.png`],
    },

    other: {
      "article:author": `${siteName} Team`,
      "article:published_time": page.created_at || page.createdAt,
      "article:modified_time": page.updated_at || page.updatedAt,
      "article:section": "Information",
      "article:tag": page.page_title,
      "content-language": "bn,en",
      "og:locale": "bn_BD",
      "og:locale:alternate": "en_US",
      "format-detection": "telephone=no",
      "mobile-web-app-capable": "yes",
      "apple-mobile-web-app-capable": "yes",
      "apple-mobile-web-app-status-bar-style": "default",
      "apple-mobile-web-app-title": siteName,
      "revisit-after": "7 days",
      distribution: "global",
      rating: "general",
      referrer: "origin-when-cross-origin",
    },

    alternates: {
      canonical: pageUrl,
      languages: {
        "bn-BD": pageUrl,
        "en-US": pageUrl,
      },
    },

    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
      other: {
        "facebook-domain-verification":
          process.env.FACEBOOK_DOMAIN_VERIFICATION,
      },
    },

    applicationName: siteName,
    category: "Business",
    classification: "Corporate Gifts & Promotional Items",
  };
}
