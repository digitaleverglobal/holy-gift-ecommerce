"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  Flame,
  Star,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  Zap,
  Tag,
  Gift,
  TrendingUp,
  Percent,
  Timer,
  Eye,
  ShoppingCart,
  Heart,
  Award,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, Navigation, EffectFade } from "swiper/modules";
import {
  getHomeCampaigns,
  type HomeCampaign,
  type HomeCampaignProduct,
} from "@/lib/api/home-campaigns";

// Utility function to extract YouTube video ID from URL
function getYouTubeVideoId(url: string): string | null {
  try {
    // Handle different YouTube URL formats
    const patterns = [
      /(?:youtube\.com\/watch\?v=)([^&\n?#]+)/,
      /(?:youtube\.com\/embed\/)([^&\n?#]+)/,
      /(?:youtube\.com\/v\/)([^&\n?#]+)/,
      /(?:youtu\.be\/)([^&\n?#]+)/,
      /(?:youtube\.com\/.*[?&]v=)([^&\n?#]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return null;
  } catch (error) {
    console.error("Error parsing YouTube URL:", error);
    return null;
  }
}

// Component to render YouTube video
function YouTubeEmbed({
  videoId,
  title,
  className,
}: {
  videoId: string;
  title: string;
  className?: string;
}) {
  if (!videoId) {
    return (
      <div
        className={`bg-gray-200 flex items-center justify-center ${className}`}
      >
        <span className="text-gray-500 text-sm">No Video Available</span>
      </div>
    );
  }

  const embedUrl = `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`;

  return (
    <div className={className}>
      <iframe
        src={embedUrl}
        title={title}
        className="w-full h-full border-0"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
        style={{ minHeight: "200px" }}
      />
    </div>
  );
}
import { Button } from "@/components/ui/button";
import { T2ProductCard } from "./T2ProductCard";

// Import Swiper styles
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/navigation";
import "swiper/css/effect-fade";

// ============================================
// TYPES & CONSTANTS
// ============================================

type CampaignVariant =
  | "centered"
  | "featured"
  | "magazine"
  | "gallery"
  | "zigzag"
  | "overlay-cards"
  | "sidebar-sticky"
  | "banner-grid";

interface CampaignSectionProps {
  variant?: CampaignVariant;
  maxCampaigns?: number;
  showSeparators?: boolean;
}

// ============================================
// STYLES & UTILITIES
// ============================================

const customStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@300;400;500;600;700&family=Hind+Siliguri:wght@300;400;500;600;700&family=Poppins:wght@300;400;500;600;700;800;900&display=swap');
  
  .campaign-title-bengali {
    font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'SolaimanLipi', system-ui, sans-serif;
    font-feature-settings: 'kern' 1, 'liga' 1;
    line-height: 1.4;
    letter-spacing: 0.01em;
  }
  
  .campaign-description-bengali {
    font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'SolaimanLipi', system-ui, sans-serif;
    font-feature-settings: 'kern' 1, 'liga' 1;
    line-height: 1.6;
    letter-spacing: 0.01em;
  }
  
  /* Product Slider Styles */
  .product-swiper .swiper-button-next,
  .product-swiper .swiper-button-prev {
    color: rgb(251, 57, 4) !important;
    background: white !important;
    width: 40px !important;
    height: 40px !important;
    border-radius: 50% !important;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
    border: 1px solid rgb(227, 230, 232) !important;
    transition: all 0.3s ease !important;
  }

  .product-swiper .swiper-button-next:hover,
  .product-swiper .swiper-button-prev:hover {
    background: rgb(251, 57, 4) !important;
    color: white !important;
    transform: scale(1.1) !important;
    box-shadow: 0 6px 20px rgba(251, 57, 4, 0.4) !important;
  }

  .product-swiper .swiper-button-next::after,
  .product-swiper .swiper-button-prev::after {
    font-size: 16px !important;
    font-weight: bold !important;
  }

  .product-swiper .swiper-pagination-bullet {
    width: 8px !important;
    height: 8px !important;
    background: rgb(227, 230, 232) !important;
    opacity: 1 !important;
    transition: all 0.3s ease !important;
  }

  .product-swiper .swiper-pagination-bullet-active {
    background: rgb(251, 57, 4) !important;
    width: 24px !important;
    border-radius: 4px !important;
  }

  /* Banner Slider Styles */
  .banner-swiper .swiper-pagination {
    bottom: 20px !important;
  }

  .banner-swiper .swiper-pagination-bullet {
    width: 10px !important;
    height: 10px !important;
    background: white !important;
    opacity: 0.6 !important;
    transition: all 0.3s ease !important;
  }

  .banner-swiper .swiper-pagination-bullet-active {
    opacity: 1 !important;
    width: 28px !important;
    border-radius: 5px !important;
  }

  .banner-swiper .swiper-button-next,
  .banner-swiper .swiper-button-prev {
    color: white !important;
    background: rgba(0, 0, 0, 0.5) !important;
    backdrop-filter: blur(4px) !important;
    width: 44px !important;
    height: 44px !important;
    border-radius: 50% !important;
    transition: all 0.3s ease !important;
  }

  .banner-swiper .swiper-button-next:hover,
  .banner-swiper .swiper-button-prev:hover {
    background: rgb(251, 57, 4) !important;
    transform: scale(1.1) !important;
  }

  .banner-swiper .swiper-button-next::after,
  .banner-swiper .swiper-button-prev::after {
    font-size: 18px !important;
    font-weight: bold !important;
  }
`;

// Inject styles
if (typeof document !== "undefined") {
  const styleSheet = document.createElement("style");
  styleSheet.textContent = customStyles;
  document.head.appendChild(styleSheet);
}

const isBengaliText = (text: string): boolean => {
  const bengaliRegex = /[\u0980-\u09FF]/;
  return bengaliRegex.test(text);
};

const getFontClass = (text: string, type: "title" | "description"): string => {
  const isBengali = isBengaliText(text);
  if (type === "title") {
    return isBengali ? "campaign-title-bengali" : "";
  }
  return isBengali ? "campaign-description-bengali" : "";
};

// ============================================
// COUNTDOWN TIMER COMPONENT
// ============================================

interface CountdownProps {
  endDate: string;
  variant?: "default" | "modern" | "minimal" | "card" | "compact";
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function CountdownTimer({ endDate, variant = "default" }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isExpired, setIsExpired] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const end = new Date(endDate).getTime();
      const difference = end - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor(
          (difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
        );
        const minutes = Math.floor(
          (difference % (1000 * 60 * 60)) / (1000 * 60)
        );
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        setTimeLeft({ days, hours, minutes, seconds });
        setIsExpired(false);
      } else {
        setIsExpired(true);
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [endDate]);

  if (!mounted) return null;

  if (isExpired) {
    return (
      <div className="inline-flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-lg border border-red-200">
        <Clock className="w-4 h-4" />
        <span className="text-sm font-semibold">Campaign Ended</span>
      </div>
    );
  }

  // Compact Variant
  if (variant === "compact") {
    return (
      <div className="inline-flex items-center gap-2 text-sm">
        <Timer className="w-4 h-4 text-[rgb(251,57,4)]" />
        <div className="flex items-center gap-1 font-semibold text-gray-700">
          {timeLeft.days > 0 && (
            <>
              <span className="text-[rgb(251,57,4)]">{timeLeft.days}</span>
              <span className="text-gray-400 text-xs">d</span>
            </>
          )}
          <span>{timeLeft.hours.toString().padStart(2, "0")}</span>
          <span className="text-gray-400">:</span>
          <span>{timeLeft.minutes.toString().padStart(2, "0")}</span>
          <span className="text-gray-400">:</span>
          <span className="text-[rgb(251,57,4)]">
            {timeLeft.seconds.toString().padStart(2, "0")}
          </span>
        </div>
      </div>
    );
  }

  // Modern Variant
  if (variant === "modern") {
    return (
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Clock className="w-5 h-5 text-[rgb(251,57,4)]" />
          <span>Ends in</span>
        </div>
        <div className="flex items-center gap-2">
          {timeLeft.days > 0 && (
            <>
              <div className="bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white rounded-xl px-3 py-2.5 min-w-[3.5rem] text-center shadow-lg">
                <div className="text-2xl font-black leading-none">
                  {timeLeft.days}
                </div>
                <div className="text-[10px] font-semibold opacity-90 mt-1">
                  DAYS
                </div>
              </div>
              <span className="text-xl font-bold text-gray-300">:</span>
            </>
          )}
          <div className="bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white rounded-xl px-3 py-2.5 min-w-[3.5rem] text-center shadow-lg">
            <div className="text-2xl font-black leading-none">
              {timeLeft.hours.toString().padStart(2, "0")}
            </div>
            <div className="text-[10px] font-semibold opacity-90 mt-1">HRS</div>
          </div>
          <span className="text-xl font-bold text-gray-300">:</span>
          <div className="bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white rounded-xl px-3 py-2.5 min-w-[3.5rem] text-center shadow-lg">
            <div className="text-2xl font-black leading-none">
              {timeLeft.minutes.toString().padStart(2, "0")}
            </div>
            <div className="text-[10px] font-semibold opacity-90 mt-1">MIN</div>
          </div>
          <span className="text-xl font-bold text-gray-300">:</span>
          <div className="bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white rounded-xl px-3 py-2.5 min-w-[3.5rem] text-center shadow-lg">
            <div className="text-2xl font-black leading-none">
              {timeLeft.seconds.toString().padStart(2, "0")}
            </div>
            <div className="text-[10px] font-semibold opacity-90 mt-1">SEC</div>
          </div>
        </div>
      </div>
    );
  }

  // Card Variant
  if (variant === "card") {
    return (
      <div className="inline-flex items-center gap-3 bg-white rounded-xl px-5 py-3 shadow-lg border border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(245,138,61)] rounded-lg flex items-center justify-center">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <span className="text-sm font-semibold text-gray-700">Ends in</span>
        </div>
        <div className="flex items-center gap-1.5 text-lg font-bold">
          {timeLeft.days > 0 && (
            <>
              <span className="text-[rgb(251,57,4)]">{timeLeft.days}</span>
              <span className="text-gray-400 text-sm">d</span>
            </>
          )}
          <span className="text-gray-900">
            {timeLeft.hours.toString().padStart(2, "0")}
          </span>
          <span className="text-gray-400">:</span>
          <span className="text-gray-900">
            {timeLeft.minutes.toString().padStart(2, "0")}
          </span>
          <span className="text-gray-400">:</span>
          <span className="text-[rgb(251,57,4)]">
            {timeLeft.seconds.toString().padStart(2, "0")}
          </span>
        </div>
      </div>
    );
  }

  // Minimal Variant
  if (variant === "minimal") {
    return (
      <div className="inline-flex items-center gap-2 text-gray-700">
        <Clock className="w-4 h-4 text-[rgb(251,57,4)]" />
        <div className="flex items-center gap-1 text-sm font-semibold">
          {timeLeft.days > 0 && (
            <>
              <span className="text-[rgb(251,57,4)]">{timeLeft.days}</span>
              <span className="text-gray-500">d</span>
            </>
          )}
          <span>{timeLeft.hours.toString().padStart(2, "0")}</span>
          <span className="text-gray-400">:</span>
          <span>{timeLeft.minutes.toString().padStart(2, "0")}</span>
          <span className="text-gray-400">:</span>
          <span className="text-[rgb(251,57,4)]">
            {timeLeft.seconds.toString().padStart(2, "0")}
          </span>
        </div>
      </div>
    );
  }

  // Default Variant
  return (
    <div className="inline-flex items-center gap-3 bg-gradient-to-r from-orange-50 to-red-50 border border-[rgb(251,57,4)]/20 rounded-xl px-5 py-3 shadow-sm">
      <div className="flex items-center gap-2">
        <Flame className="w-5 h-5 text-[rgb(251,57,4)]" />
        <span className="text-sm font-semibold text-gray-700">
          Offer Ends In
        </span>
      </div>
      <div className="flex items-center gap-1.5 font-bold">
        {timeLeft.days > 0 && (
          <>
            <span className="text-[rgb(251,57,4)] text-lg">
              {timeLeft.days}
            </span>
            <span className="text-gray-500 text-xs">d</span>
          </>
        )}
        <span className="text-gray-900 text-base">
          {timeLeft.hours.toString().padStart(2, "0")}
        </span>
        <span className="text-gray-400">:</span>
        <span className="text-gray-900 text-base">
          {timeLeft.minutes.toString().padStart(2, "0")}
        </span>
        <span className="text-gray-400">:</span>
        <span className="text-[rgb(251,57,4)] text-lg">
          {timeLeft.seconds.toString().padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

// ============================================
// CAMPAIGN CARD VARIANTS
// ============================================

interface CampaignCardProps {
  campaign: HomeCampaign;
  index: number;
  variant?: CampaignVariant;
}

function CampaignCard({
  campaign,
  index,
  variant = "centered",
}: CampaignCardProps) {
  const campaignTitles = campaign.titles || [
    campaign.title || "Special Campaign",
  ];
  const campaignImages = campaign.cover_images || campaign.images || [];
  const campaignYouTubeUrls = campaign.cover_youtube_urls || [];
  const allImages = [...campaignImages, ...(campaign.gallery_images || [])];

  // Check if campaign uses YouTube content
  const hasYouTubeContent =
    campaign.cover_content_type === "youtube" && campaignYouTubeUrls.length > 0;

  const convertToProductCardFormat = (product: HomeCampaignProduct) => ({
    _id: product.variant_id,
    title: product.product.title,
    slug: product.product.slug,
    regular_price: product.variant_price.regular,
    special_price: product.variant_price.special,
    images: product.product.images || [],
    category_id: "",
    status: "active" as const,
    created_at: new Date().toISOString(),
  });

  switch (variant) {
    // ============================================
    // 1. CENTERED - IMPROVED
    // ============================================
    case "centered":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="space-y-8"
        >
          {/* Centered Header Card */}
          <div className="bg-white rounded-3xl p-10 lg:p-12 shadow-lg border border-gray-100 text-center max-w-5xl mx-auto">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="space-y-6"
            >
              {/* Badge */}
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white px-6 py-3 rounded-full text-sm font-bold shadow-xl">
                  <Star className="w-5 h-5 fill-white" />
                  <span className="uppercase tracking-wider">
                    Special Campaign
                  </span>
                </div>
              </div>

              {/* Titles */}
              <div>
                <h2
                  className={`text-5xl lg:text-6xl font-black text-gray-900 mb-4 ${getFontClass(
                    campaignTitles[0],
                    "title"
                  )}`}
                >
                  {campaignTitles[0]}
                </h2>
                {campaignTitles[1] && (
                  <p
                    className={`text-2xl text-gray-600 ${getFontClass(
                      campaignTitles[1],
                      "title"
                    )}`}
                  >
                    {campaignTitles[1]}
                  </p>
                )}
              </div>

              {/* Description */}
              {campaign.description && (
                <div
                  className={`text-gray-600 text-lg leading-relaxed max-w-3xl mx-auto ${getFontClass(
                    campaign.description,
                    "description"
                  )}`}
                  dangerouslySetInnerHTML={{
                    __html: String(campaign.description),
                  }}
                />
              )}

              {/* Countdown */}
              <div className="flex justify-center pt-2">
                <CountdownTimer
                  endDate={campaign.ending_date}
                  variant="modern"
                />
              </div>

              {/* Stats Row */}
              <div className="flex items-center justify-center gap-4 pt-4">
                <div className="flex items-center gap-2 bg-gray-50 px-5 py-3 rounded-xl border border-gray-200">
                  <ShoppingBag className="w-5 h-5 text-[rgb(251,57,4)]" />
                  <div className="text-left">
                    <div className="text-2xl font-black text-gray-900">
                      {campaign.products?.length || 0}
                    </div>
                    <div className="text-xs text-gray-600">Products</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-gray-50 px-5 py-3 rounded-xl border border-gray-200">
                  <Percent className="w-5 h-5 text-[rgb(251,57,4)]" />
                  <div className="text-left">
                    <div className="text-2xl font-black text-gray-900">50%</div>
                    <div className="text-xs text-gray-600">Max Discount</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Centered Image Slider - 50% Width */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="flex justify-center"
          >
            <div className="w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
              {hasYouTubeContent ? (
                // Render YouTube videos
                campaignYouTubeUrls.length > 1 ? (
                  <Swiper
                    modules={[Autoplay, Pagination, Navigation, EffectFade]}
                    effect="fade"
                    autoplay={{ delay: 4000, disableOnInteraction: false }}
                    pagination={{ clickable: true }}
                    navigation
                    loop={true}
                    className="banner-swiper aspect-[16/9]"
                  >
                    {campaignYouTubeUrls.map((videoUrl, vidIndex) => {
                      const videoId = getYouTubeVideoId(videoUrl);
                      return (
                        <SwiperSlide key={vidIndex}>
                          <div className="relative w-full h-full bg-gray-100">
                            {videoId ? (
                              <YouTubeEmbed
                                videoId={videoId}
                                title={`Campaign Video ${vidIndex + 1}`}
                                className="w-full h-full"
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                                <span className="text-gray-500">
                                  Invalid Video URL
                                </span>
                              </div>
                            )}
                          </div>
                        </SwiperSlide>
                      );
                    })}
                  </Swiper>
                ) : (
                  <div className="aspect-[16/9] bg-gray-100">
                    {(() => {
                      const videoId = getYouTubeVideoId(campaignYouTubeUrls[0]);
                      return videoId ? (
                        <YouTubeEmbed
                          videoId={videoId}
                          title="Campaign Video"
                          className="w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                          <span className="text-gray-500">
                            Invalid Video URL
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                )
              ) : allImages && allImages.length > 0 ? (
                // Render images
                <Swiper
                  modules={[Autoplay, Pagination, Navigation, EffectFade]}
                  effect="fade"
                  autoplay={{ delay: 4000, disableOnInteraction: false }}
                  pagination={{ clickable: true }}
                  navigation
                  loop={allImages.length > 1}
                  className="banner-swiper aspect-[16/9]"
                >
                  {allImages.map((image, imgIndex) => (
                    <SwiperSlide key={imgIndex}>
                      <div className="relative w-full h-full bg-gray-100">
                        <img
                          src={image || "/placeholder.svg"}
                          alt={`Campaign ${imgIndex + 1}`}
                          className="w-full h-full object-cover"
                          loading={imgIndex === 0 ? "eager" : "lazy"}
                        />
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>
              ) : (
                <div className="aspect-[16/9] bg-gradient-to-br from-gray-100 to-gray-200" />
              )}
            </div>
          </motion.div>

          {/* Products Grid */}
          {campaign.products && campaign.products.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-3xl p-8 lg:p-10 shadow-lg border border-gray-100"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-3xl font-black text-gray-900 mb-2">
                    Featured Products
                  </h3>
                  <p className="text-gray-600">Handpicked deals just for you</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {campaign.products.slice(0, 10).map((product, idx) => (
                  <motion.div
                    key={product.variant_id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + idx * 0.05 }}
                  >
                    <T2ProductCard
                      product={convertToProductCardFormat(product)}
                      variant="overlay"
                      index={idx}
                    />
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>
      );

    // ============================================
    // 2. FEATURED - FIXED OVERFLOW
    // ============================================
    case "featured":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="space-y-6"
        >
          {/* Main Featured Area */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100">
            <div className="grid lg:grid-cols-2 gap-0">
              {/* Image - 50% - FIXED OVERFLOW */}
              <div className="relative overflow-hidden">
                {allImages && allImages.length > 0 ? (
                  <Swiper
                    modules={[Autoplay, Pagination, Navigation, EffectFade]}
                    effect="fade"
                    autoplay={{ delay: 4000, disableOnInteraction: false }}
                    pagination={{ clickable: true }}
                    navigation
                    loop={allImages.length > 1}
                    className="banner-swiper h-full min-h-[500px] lg:min-h-[600px]"
                  >
                    {allImages.map((image, imgIndex) => (
                      <SwiperSlide key={imgIndex}>
                        <div className="w-full h-full">
                          <img
                            src={image || "/placeholder.svg"}
                            alt={`Campaign ${imgIndex + 1}`}
                            className="w-full h-full object-cover"
                            loading={imgIndex === 0 ? "eager" : "lazy"}
                          />
                        </div>
                      </SwiperSlide>
                    ))}
                  </Swiper>
                ) : (
                  <div className="h-full min-h-[500px] lg:min-h-[600px] bg-gray-100" />
                )}
              </div>

              {/* Info - 50% */}
              <div className="p-8 lg:p-12 bg-gradient-to-br from-gray-50 to-white flex flex-col justify-center">
                <div className="space-y-6">
                  <div>
                    <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white px-5 py-2.5 rounded-xl font-bold text-sm mb-4">
                      <Flame className="w-4 h-4" />
                      <span className="uppercase tracking-wider">
                        Hot Campaign
                      </span>
                    </div>
                    <h2
                      className={`text-4xl lg:text-5xl font-black text-gray-900 mb-3 ${getFontClass(
                        campaignTitles[0],
                        "title"
                      )}`}
                    >
                      {campaignTitles[0]}
                    </h2>
                    {campaignTitles[1] && (
                      <p
                        className={`text-xl text-gray-600 ${getFontClass(
                          campaignTitles[1],
                          "title"
                        )}`}
                      >
                        {campaignTitles[1]}
                      </p>
                    )}
                  </div>

                  {campaign.description && (
                    <div
                      className={`text-gray-600 leading-relaxed ${getFontClass(
                        campaign.description,
                        "description"
                      )}`}
                      dangerouslySetInnerHTML={{
                        __html: String(campaign.description),
                      }}
                    />
                  )}

                  <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <CountdownTimer
                      endDate={campaign.ending_date}
                      variant="modern"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      size="lg"
                      className="flex-1 bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] hover:from-[rgb(245,138,61)] hover:to-[rgb(251,57,4)]"
                    >
                      Shop All
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                    <div className="bg-white rounded-xl px-6 py-3 border border-gray-200 text-center min-w-[80px]">
                      <div className="text-2xl font-black text-[rgb(251,57,4)]">
                        {campaign.products?.length || 0}
                      </div>
                      <div className="text-xs text-gray-600">Items</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Products Grid Below */}
          {campaign.products && campaign.products.length > 0 && (
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">
                Explore Products
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-5">
                {campaign.products.slice(0, 12).map((product, idx) => (
                  <motion.div
                    key={product.variant_id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <T2ProductCard
                      product={convertToProductCardFormat(product)}
                      variant="overlay"
                      index={idx}
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      );

    // ============================================
    // 3. MAGAZINE - Keep as is
    // ============================================
    case "magazine":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100"
        >
          <div className="grid lg:grid-cols-[1fr_500px] gap-0">
            {/* Left: Products */}
            {campaign.products && campaign.products.length > 0 && (
              <div className="p-8 lg:p-12 order-2 lg:order-1">
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(245,138,61)] rounded-xl flex items-center justify-center">
                      <Eye className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-gray-900">
                        Featured Collection
                      </h3>
                      <p className="text-sm text-gray-600">
                        {campaign.products.length} handpicked products
                      </p>
                    </div>
                  </div>
                  <CountdownTimer
                    endDate={campaign.ending_date}
                    variant="compact"
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                  {campaign.products.slice(0, 9).map((product, idx) => (
                    <motion.div
                      key={product.variant_id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <T2ProductCard
                        product={convertToProductCardFormat(product)}
                        variant="overlay"
                        index={idx}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Right: Image & Info - 50% */}
            <div className="relative bg-gray-50 order-1 lg:order-2">
              {/* Image Slider */}
              <div className="h-full">
                {allImages && allImages.length > 0 ? (
                  <Swiper
                    modules={[Autoplay, Pagination, Navigation, EffectFade]}
                    effect="fade"
                    autoplay={{ delay: 4000, disableOnInteraction: false }}
                    pagination={{ clickable: true }}
                    navigation
                    loop={allImages.length > 1}
                    className="banner-swiper h-full min-h-[600px]"
                  >
                    {allImages.map((image, imgIndex) => (
                      <SwiperSlide key={imgIndex}>
                        <div className="relative w-full h-full">
                          <img
                            src={image || "/placeholder.svg"}
                            alt={`Campaign ${imgIndex + 1}`}
                            className="w-full h-full object-cover"
                            loading={imgIndex === 0 ? "eager" : "lazy"}
                          />
                          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80" />
                        </div>
                      </SwiperSlide>
                    ))}
                  </Swiper>
                ) : (
                  <div className="h-full min-h-[600px] bg-gray-100" />
                )}
              </div>

              {/* Overlay Content */}
              <div className="absolute bottom-0 left-0 right-0 p-8 z-10">
                <div className="bg-white/95 backdrop-blur-md rounded-2xl p-6 shadow-2xl">
                  <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white px-4 py-2 rounded-lg text-sm font-bold mb-3">
                    <Percent className="w-4 h-4" />
                    <span>MEGA SALE</span>
                  </div>
                  <h2
                    className={`text-3xl font-black text-gray-900 mb-2 ${getFontClass(
                      campaignTitles[0],
                      "title"
                    )}`}
                  >
                    {campaignTitles[0]}
                  </h2>
                  {campaignTitles[1] && (
                    <p
                      className={`text-gray-600 mb-4 ${getFontClass(
                        campaignTitles[1],
                        "title"
                      )}`}
                    >
                      {campaignTitles[1]}
                    </p>
                  )}
                  <Button
                    size="lg"
                    className="w-full bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] hover:from-[rgb(245,138,61)] hover:to-[rgb(251,57,4)]"
                  >
                    <ShoppingBag className="w-5 h-5 mr-2" />
                    Shop Now
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      );

    // ============================================
    // 4. GALLERY - Keep as is
    // ============================================
    case "gallery":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[rgb(251,57,4)]/5 to-transparent p-8 border-b border-gray-100">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(245,138,61)] rounded-xl flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <h2
                    className={`text-3xl font-black text-gray-900 ${getFontClass(
                      campaignTitles[0],
                      "title"
                    )}`}
                  >
                    {campaignTitles[0]}
                  </h2>
                </div>
                {campaignTitles[1] && (
                  <p
                    className={`text-gray-600 ml-15 ${getFontClass(
                      campaignTitles[1],
                      "title"
                    )}`}
                  >
                    {campaignTitles[1]}
                  </p>
                )}
              </div>
              <CountdownTimer endDate={campaign.ending_date} variant="card" />
            </div>
          </div>

          <div className="p-8">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Left: Image Gallery - 50% */}
              <div className="space-y-4">
                {/* Main Content Slider - Images or YouTube */}
                <div className="rounded-2xl overflow-hidden shadow-lg">
                  {hasYouTubeContent ? (
                    // Render YouTube videos
                    campaignYouTubeUrls.length > 1 ? (
                      <Swiper
                        modules={[Autoplay, Pagination, Navigation, EffectFade]}
                        effect="fade"
                        autoplay={{ delay: 3500, disableOnInteraction: false }}
                        pagination={{ clickable: true }}
                        navigation
                        loop={true}
                        className="banner-swiper aspect-square"
                      >
                        {campaignYouTubeUrls.map((videoUrl, vidIndex) => {
                          const videoId = getYouTubeVideoId(videoUrl);
                          return (
                            <SwiperSlide key={vidIndex}>
                              {videoId ? (
                                <YouTubeEmbed
                                  videoId={videoId}
                                  title={`Campaign Video ${vidIndex + 1}`}
                                  className="w-full h-full"
                                />
                              ) : (
                                <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                                  <span className="text-gray-500">
                                    Invalid Video URL
                                  </span>
                                </div>
                              )}
                            </SwiperSlide>
                          );
                        })}
                      </Swiper>
                    ) : (
                      <div className="aspect-square">
                        {(() => {
                          const videoId = getYouTubeVideoId(
                            campaignYouTubeUrls[0]
                          );
                          return videoId ? (
                            <YouTubeEmbed
                              videoId={videoId}
                              title="Campaign Video"
                              className="w-full h-full"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                              <span className="text-gray-500">
                                Invalid Video URL
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    )
                  ) : allImages && allImages.length > 0 ? (
                    // Render images
                    <Swiper
                      modules={[Autoplay, Pagination, Navigation, EffectFade]}
                      effect="fade"
                      autoplay={{ delay: 3500, disableOnInteraction: false }}
                      pagination={{ clickable: true }}
                      navigation
                      loop={allImages.length > 1}
                      className="banner-swiper aspect-square"
                    >
                      {allImages.map((image, imgIndex) => (
                        <SwiperSlide key={imgIndex}>
                          <img
                            src={image || "/placeholder.svg"}
                            alt={`Campaign ${imgIndex + 1}`}
                            className="w-full h-full object-cover"
                            loading={imgIndex === 0 ? "eager" : "lazy"}
                          />
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  ) : (
                    <div className="aspect-square bg-gray-100" />
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-[rgb(251,57,4)]/10 to-[rgb(245,138,61)]/10 rounded-xl p-4 border border-[rgb(251,57,4)]/20 text-center">
                    <div className="text-3xl font-black text-[rgb(251,57,4)]">
                      {campaign.products?.length || 0}
                    </div>
                    <div className="text-sm text-gray-700 font-medium">
                      Products
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-[rgb(251,57,4)]/10 to-[rgb(245,138,61)]/10 rounded-xl p-4 border border-[rgb(251,57,4)]/20 text-center">
                    <div className="text-3xl font-black text-[rgb(251,57,4)]">
                      50%
                    </div>
                    <div className="text-sm text-gray-700 font-medium">
                      Max OFF
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Products Grid - 50% */}
              {campaign.products && campaign.products.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold text-gray-900">
                      Top Picks
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-2">
                    {campaign.products.slice(0, 8).map((product, idx) => (
                      <motion.div
                        key={product.variant_id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <T2ProductCard
                          product={convertToProductCardFormat(product)}
                          variant="overlay"
                          index={idx}
                        />
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      );

    // ============================================
    // 5. ZIGZAG - Keep as is
    // ============================================
    case "zigzag":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100"
        >
          {/* Top Section */}
          <div className="grid md:grid-cols-2 gap-0">
            {/* Left: Info */}
            <div className="p-8 lg:p-12 bg-gradient-to-br from-gray-50 to-white flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 bg-[rgb(251,57,4)] text-white px-4 py-2 rounded-lg text-sm font-bold mb-4 w-fit">
                <TrendingUp className="w-4 h-4" />
                <span>Trending Now</span>
              </div>
              <h2
                className={`text-4xl font-black text-gray-900 mb-3 ${getFontClass(
                  campaignTitles[0],
                  "title"
                )}`}
              >
                {campaignTitles[0]}
              </h2>
              {campaignTitles[1] && (
                <p
                  className={`text-lg text-gray-600 mb-6 ${getFontClass(
                    campaignTitles[1],
                    "title"
                  )}`}
                >
                  {campaignTitles[1]}
                </p>
              )}
              <CountdownTimer endDate={campaign.ending_date} variant="card" />

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                  <div className="text-3xl font-black text-[rgb(251,57,4)]">
                    {campaign.products?.length || 0}
                  </div>
                  <div className="text-xs text-gray-600 mt-1">Products</div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                  <div className="text-3xl font-black text-[rgb(251,57,4)]">
                    50%
                  </div>
                  <div className="text-xs text-gray-600 mt-1">Max OFF</div>
                </div>
              </div>
            </div>

            {/* Right: Content Slider - Images or YouTube - 50% */}
            <div className="relative bg-gray-50">
              {hasYouTubeContent ? (
                // Render YouTube videos
                campaignYouTubeUrls.length > 1 ? (
                  <Swiper
                    modules={[Autoplay, Pagination, EffectFade]}
                    effect="fade"
                    autoplay={{ delay: 3500, disableOnInteraction: false }}
                    pagination={{ clickable: true }}
                    loop={true}
                    className="banner-swiper h-full min-h-[400px]"
                  >
                    {campaignYouTubeUrls.map((videoUrl, vidIndex) => {
                      const videoId = getYouTubeVideoId(videoUrl);
                      return (
                        <SwiperSlide key={vidIndex}>
                          {videoId ? (
                            <YouTubeEmbed
                              videoId={videoId}
                              title={`Campaign Video ${vidIndex + 1}`}
                              className="w-full h-full"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                              <span className="text-gray-500">
                                Invalid Video URL
                              </span>
                            </div>
                          )}
                        </SwiperSlide>
                      );
                    })}
                  </Swiper>
                ) : (
                  <div className="h-full min-h-[400px] bg-gray-100">
                    {(() => {
                      const videoId = getYouTubeVideoId(campaignYouTubeUrls[0]);
                      return videoId ? (
                        <YouTubeEmbed
                          videoId={videoId}
                          title="Campaign Video"
                          className="w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                          <span className="text-gray-500">
                            Invalid Video URL
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                )
              ) : allImages && allImages.length > 0 ? (
                // Render images
                <Swiper
                  modules={[Autoplay, Pagination, EffectFade]}
                  effect="fade"
                  autoplay={{ delay: 3500, disableOnInteraction: false }}
                  pagination={{ clickable: true }}
                  loop={allImages.length > 1}
                  className="banner-swiper h-full min-h-[400px]"
                >
                  {allImages.map((image, imgIndex) => (
                    <SwiperSlide key={imgIndex}>
                      <img
                        src={image || "/placeholder.svg"}
                        alt={`Campaign ${imgIndex + 1}`}
                        className="w-full h-full object-cover"
                        loading={imgIndex === 0 ? "eager" : "lazy"}
                      />
                    </SwiperSlide>
                  ))}
                </Swiper>
              ) : (
                <div className="h-full min-h-[400px] bg-gray-100" />
              )}
            </div>
          </div>

          {/* Bottom: Products */}
          {campaign.products && campaign.products.length > 0 && (
            <div className="p-8 border-t border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">
                  Featured Products
                </h3>
              </div>

              <Swiper
                modules={[Navigation]}
                navigation
                spaceBetween={16}
                slidesPerView={2}
                breakpoints={{
                  640: { slidesPerView: 3 },
                  768: { slidesPerView: 4 },
                  1024: { slidesPerView: 5 },
                  1280: { slidesPerView: 6 },
                }}
                className="product-swiper"
              >
                {campaign.products.map((product, idx) => (
                  <SwiperSlide key={product.variant_id}>
                    <T2ProductCard
                      product={convertToProductCardFormat(product)}
                      variant="overlay"
                      index={idx}
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          )}
        </motion.div>
      );

    // ============================================
    // 6. NEW: OVERLAY CARDS - Floating Card Design
    // ============================================
    case "overlay-cards":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="relative"
        >
          {/* Background Image Slider - Full Width */}
          <div className="relative h-[500px] rounded-3xl overflow-hidden">
            {allImages && allImages.length > 0 ? (
              <Swiper
                modules={[Autoplay, Pagination, EffectFade]}
                effect="fade"
                autoplay={{ delay: 4000, disableOnInteraction: false }}
                pagination={{ clickable: true }}
                loop={allImages.length > 1}
                className="banner-swiper h-full"
              >
                {allImages.map((image, imgIndex) => (
                  <SwiperSlide key={imgIndex}>
                    <div className="relative w-full h-full">
                      <img
                        src={image || "/placeholder.svg"}
                        alt={`Campaign ${imgIndex + 1}`}
                        className="w-full h-full object-cover"
                        loading={imgIndex === 0 ? "eager" : "lazy"}
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            ) : (
              <div className="h-full bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)]" />
            )}

            {/* Floating Info Card - Left 50% */}
            <div className="absolute left-8 lg:left-16 top-1/2 -translate-y-1/2 w-[90%] lg:w-[45%] z-10">
              <motion.div
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20"
              >
                <div className="space-y-5">
                  <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white px-4 py-2 rounded-lg text-sm font-bold">
                    <Award className="w-4 h-4" />
                    <span>EXCLUSIVE DEAL</span>
                  </div>

                  <h2
                    className={`text-4xl font-black text-gray-900 ${getFontClass(
                      campaignTitles[0],
                      "title"
                    )}`}
                  >
                    {campaignTitles[0]}
                  </h2>

                  {campaignTitles[1] && (
                    <p
                      className={`text-lg text-gray-600 ${getFontClass(
                        campaignTitles[1],
                        "title"
                      )}`}
                    >
                      {campaignTitles[1]}
                    </p>
                  )}

                  <div className="bg-gray-50 rounded-2xl p-5">
                    <CountdownTimer
                      endDate={campaign.ending_date}
                      variant="modern"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      size="lg"
                      className="flex-1 bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] hover:from-[rgb(245,138,61)] hover:to-[rgb(251,57,4)]"
                    >
                      <ShoppingCart className="w-5 h-5 mr-2" />
                      Shop Now
                    </Button>
                    <div className="bg-gray-50 rounded-xl px-5 py-3 text-center min-w-[70px]">
                      <div className="text-2xl font-black text-[rgb(251,57,4)]">
                        {campaign.products?.length || 0}
                      </div>
                      <div className="text-xs text-gray-600">Items</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Products Section Below */}
          {campaign.products && campaign.products.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-8 bg-white rounded-3xl p-8 shadow-sm border border-gray-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-900">
                  Featured Products
                </h3>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-5">
                {campaign.products.slice(0, 12).map((product, idx) => (
                  <motion.div
                    key={product.variant_id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 + idx * 0.05 }}
                  >
                    <T2ProductCard
                      product={convertToProductCardFormat(product)}
                      variant="overlay"
                      index={idx}
                    />
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>
      );

    // ============================================
    // 7. NEW: SIDEBAR STICKY - Sticky Sidebar Layout
    // ============================================
    case "sidebar-sticky":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100"
        >
          <div className="grid lg:grid-cols-[400px_1fr] gap-0">
            {/* Left: Sticky Sidebar - 50% */}
            <div className="lg:sticky lg:top-20 lg:h-screen bg-gradient-to-br from-gray-50 to-white p-8 border-r border-gray-100">
              <div className="space-y-6">
                {/* Image Slider */}
                <div className="rounded-2xl overflow-hidden shadow-lg">
                  {allImages && allImages.length > 0 ? (
                    <Swiper
                      modules={[Autoplay, Pagination, EffectFade]}
                      effect="fade"
                      autoplay={{ delay: 3500, disableOnInteraction: false }}
                      pagination={{ clickable: true }}
                      loop={allImages.length > 1}
                      className="banner-swiper aspect-square"
                    >
                      {allImages.map((image, imgIndex) => (
                        <SwiperSlide key={imgIndex}>
                          <img
                            src={image || "/placeholder.svg"}
                            alt={`Campaign ${imgIndex + 1}`}
                            className="w-full h-full object-cover"
                            loading={imgIndex === 0 ? "eager" : "lazy"}
                          />
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  ) : (
                    <div className="aspect-square bg-gray-100" />
                  )}
                </div>

                {/* Info */}
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 bg-[rgb(251,57,4)] text-white px-4 py-2 rounded-lg text-sm font-bold">
                    <Zap className="w-4 h-4" />
                    <span>Flash Sale</span>
                  </div>

                  <h2
                    className={`text-3xl font-black text-gray-900 ${getFontClass(
                      campaignTitles[0],
                      "title"
                    )}`}
                  >
                    {campaignTitles[0]}
                  </h2>

                  {campaignTitles[1] && (
                    <p
                      className={`text-gray-600 ${getFontClass(
                        campaignTitles[1],
                        "title"
                      )}`}
                    >
                      {campaignTitles[1]}
                    </p>
                  )}

                  <div className="bg-white rounded-xl p-5 shadow-md border border-gray-200">
                    <CountdownTimer
                      endDate={campaign.ending_date}
                      variant="modern"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gradient-to-br from-[rgb(251,57,4)]/10 to-[rgb(245,138,61)]/10 rounded-xl p-4 text-center border border-[rgb(251,57,4)]/20">
                      <div className="text-3xl font-black text-[rgb(251,57,4)]">
                        {campaign.products?.length || 0}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Products</div>
                    </div>
                    <div className="bg-gradient-to-br from-[rgb(251,57,4)]/10 to-[rgb(245,138,61)]/10 rounded-xl p-4 text-center border border-[rgb(251,57,4)]/20">
                      <div className="text-3xl font-black text-[rgb(251,57,4)]">
                        50%
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Max OFF</div>
                    </div>
                  </div>

                  <Button
                    size="lg"
                    className="w-full bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] hover:from-[rgb(245,138,61)] hover:to-[rgb(251,57,4)]"
                  >
                    <ShoppingBag className="w-5 h-5 mr-2" />
                    Shop All
                  </Button>
                </div>
              </div>
            </div>

            {/* Right: Products Grid - 50% */}
            {campaign.products && campaign.products.length > 0 && (
              <div className="p-8">
                <div className="mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    All Products
                  </h3>
                  <p className="text-gray-600">
                    Browse {campaign.products.length} amazing deals
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                  {campaign.products.map((product, idx) => (
                    <motion.div
                      key={product.variant_id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <T2ProductCard
                        product={convertToProductCardFormat(product)}
                        variant="overlay"
                        index={idx}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      );

    // ============================================
    // 8. NEW: BANNER GRID - Full Banner + Product Grid
    // ============================================
    case "banner-grid":
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="space-y-6"
        >
          {/* Top: Banner with Image Slider - 50% width centered */}
          <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100">
            <div className="flex justify-center p-8">
              <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
                {/* Left: Info */}
                <div className="space-y-6 order-2 lg:order-1">
                  <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg">
                    <Gift className="w-4 h-4" />
                    <span className="uppercase tracking-wider">
                      Special Offer
                    </span>
                  </div>

                  <h2
                    className={`text-4xl lg:text-5xl font-black text-gray-900 ${getFontClass(
                      campaignTitles[0],
                      "title"
                    )}`}
                  >
                    {campaignTitles[0]}
                  </h2>

                  {campaignTitles[1] && (
                    <p
                      className={`text-xl text-gray-600 ${getFontClass(
                        campaignTitles[1],
                        "title"
                      )}`}
                    >
                      {campaignTitles[1]}
                    </p>
                  )}

                  {campaign.description && (
                    <div
                      className={`text-gray-600 ${getFontClass(
                        campaign.description,
                        "description"
                      )}`}
                      dangerouslySetInnerHTML={{
                        __html: String(campaign.description),
                      }}
                    />
                  )}

                  <CountdownTimer
                    endDate={campaign.ending_date}
                    variant="modern"
                  />

                  <div className="flex gap-4">
                    <Button
                      size="lg"
                      className="bg-gradient-to-r from-[rgb(251,57,4)] to-[rgb(245,138,61)] hover:from-[rgb(245,138,61)] hover:to-[rgb(251,57,4)]"
                    >
                      Explore Products
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                    <div className="bg-gray-50 rounded-xl px-6 py-3 text-center border border-gray-200">
                      <div className="text-2xl font-black text-[rgb(251,57,4)]">
                        {campaign.products?.length || 0}
                      </div>
                      <div className="text-xs text-gray-600">Products</div>
                    </div>
                  </div>
                </div>

                {/* Right: Image Slider - 50% */}
                <div className="rounded-2xl overflow-hidden shadow-2xl order-1 lg:order-2">
                  {allImages && allImages.length > 0 ? (
                    <Swiper
                      modules={[Autoplay, Pagination, Navigation, EffectFade]}
                      effect="fade"
                      autoplay={{ delay: 4000, disableOnInteraction: false }}
                      pagination={{ clickable: true }}
                      navigation
                      loop={allImages.length > 1}
                      className="banner-swiper aspect-square"
                    >
                      {allImages.map((image, imgIndex) => (
                        <SwiperSlide key={imgIndex}>
                          <img
                            src={image || "/placeholder.svg"}
                            alt={`Campaign ${imgIndex + 1}`}
                            className="w-full h-full object-cover"
                            loading={imgIndex === 0 ? "eager" : "lazy"}
                          />
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  ) : (
                    <div className="aspect-square bg-gray-100" />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom: Products Grid */}
          {campaign.products && campaign.products.length > 0 && (
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-1">
                    Featured Products
                  </h3>
                  <p className="text-gray-600">
                    {campaign.products.length} products available
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
                {campaign.products.slice(0, 12).map((product, idx) => (
                  <motion.div
                    key={product.variant_id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <T2ProductCard
                      product={convertToProductCardFormat(product)}
                      variant="overlay"
                      index={idx}
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      );

    default:
      return null;
  }
}

// ============================================
// SKELETON LOADER
// ============================================

function CampaignSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="bg-white rounded-3xl p-8 border border-gray-100">
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="aspect-square bg-gray-200 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-10 bg-gray-200 rounded-xl w-3/4" />
            <div className="h-6 bg-gray-200 rounded-xl w-1/2" />
            <div className="h-20 bg-gray-200 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN CONTENT COMPONENT
// ============================================

function CampaignContent({
  variant = "centered",
  maxCampaigns = 10,
  showSeparators = true,
}: CampaignSectionProps) {
  const [campaigns, setCampaigns] = useState<HomeCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        setLoading(true);
        const data = await getHomeCampaigns({ limit: maxCampaigns });
        setCampaigns(data.campaigns || []);
      } catch (err) {
        console.error("Failed to fetch campaigns:", err);
        setError("Failed to load campaigns");
        setCampaigns([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCampaigns();
  }, [maxCampaigns]);

  if (loading) return <CampaignSkeleton />;
  if (error || campaigns.length === 0) return null;

  return (
    <div className="space-y-12">
      {campaigns.map((campaign, index) => (
        <div key={campaign._id}>
          <CampaignCard campaign={campaign} index={index} variant={variant} />

          {showSeparators && index < campaigns.length - 1 && (
            <div className="mt-12 flex justify-center">
              <div className="flex items-center gap-3">
                <div className="w-24 h-px bg-gradient-to-r from-transparent to-[rgb(251,57,4)]/30" />
                <div className="w-2 h-2 rounded-full bg-[rgb(251,57,4)]" />
                <div className="w-24 h-px bg-gradient-to-l from-transparent to-[rgb(251,57,4)]/30" />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================
// MAIN EXPORT
// ============================================

export function CampaignSection({
  variant = "centered",
  maxCampaigns = 10,
  showSeparators = true,
}: CampaignSectionProps) {
  return (
    <section className="py-12 lg:py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <CampaignContent
          variant={variant}
          maxCampaigns={maxCampaigns}
          showSeparators={showSeparators}
        />
      </div>
    </section>
  );
}
