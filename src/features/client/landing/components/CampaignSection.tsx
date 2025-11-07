"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/utils/formatCurrency";
import { Clock, Star } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, EffectFade } from "swiper/modules";
import {
  getHomeCampaigns,
  type HomeCampaignsResponse,
  type HomeCampaign,
  type HomeCampaignProduct,
} from "@/lib/api/home-campaigns";

// Utility function to extract YouTube video ID from URL
function getYouTubeVideoId(url: string): string | null {
  const regex =
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

// Import Swiper styles
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/effect-fade";
import { Button } from "@/components/ui/button";
import { FaCartPlus } from "react-icons/fa";

// Custom styles for Swiper and animations
const customStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@300;400;500;600;700&family=Hind+Siliguri:wght@300;400;500;600;700&display=swap');
  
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
  
  .campaign-swiper .swiper-pagination {
    bottom: 16px !important;
  }
  .campaign-swiper .swiper-pagination-bullet {
    width: 8px !important;
    height: 8px !important;
    margin: 0 4px !important;
    transition: all 0.3s ease !important;
    background: rgba(255, 255, 255, 0.6) !important;
  }
  .campaign-swiper .swiper-pagination-bullet-active {
    transform: scale(1.2) !important;
    background: #3b82f6 !important;
  }
`;

// Inject styles
if (typeof document !== "undefined") {
  const styleSheet = document.createElement("style");
  styleSheet.textContent = customStyles;
  document.head.appendChild(styleSheet);
}

// Utility function to detect Bengali text
const isBengaliText = (text: string): boolean => {
  // Bengali character range: \u0980-\u09FF
  const bengaliRegex = /[\u0980-\u09FF]/;
  return bengaliRegex.test(text);
};

// Utility function to get appropriate font class
const getFontClass = (text: string, type: "title" | "description"): string => {
  const isBengali = isBengaliText(text);
  if (type === "title") {
    return isBengali ? "campaign-title-bengali" : "";
  } else {
    return isBengali ? "campaign-description-bengali" : "";
  }
};

interface CountdownProps {
  endDate: string;
}

function CompactCountdownTimer({ endDate }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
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

  if (isExpired) {
    return (
      <div className="flex items-center space-x-1 text-red-600 text-xs">
        <Clock className="w-3 h-3" />
        <span>Ended</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 text-xs">
      <Clock className="w-3 h-3 text-orange-600" />
      <div className="flex items-center space-x-1">
        {timeLeft.days > 0 && (
          <span className="font-semibold text-blue-600">{timeLeft.days}d</span>
        )}
        <span className="font-semibold text-green-600">
          {timeLeft.hours.toString().padStart(2, "0")}h
        </span>
        <span className="font-semibold text-yellow-600">
          {timeLeft.minutes.toString().padStart(2, "0")}m
        </span>
        <span className="font-semibold text-red-600">
          {timeLeft.seconds.toString().padStart(2, "0")}s
        </span>
      </div>
    </div>
  );
}

function CountdownTimer({ endDate }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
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

  if (isExpired) {
    return (
      <div className="flex items-center space-x-2 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-4 py-2 rounded-full">
        <Clock className="w-4 h-4" />
        <span className="font-medium">Campaign Ended</span>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-orange-100 via-red-50 to-red-100 dark:from-orange-900/20 dark:via-red-900/10 dark:to-red-900/20 p-4 rounded-xl border border-orange-200 dark:border-orange-800 shadow-sm">
      <div className="flex items-center justify-center space-x-2 mb-3">
        <Clock className="w-4 h-4 text-orange-600 dark:text-orange-400" />
        <span className="text-sm font-medium text-orange-700 dark:text-orange-300">
          Campaign Ends In
        </span>
      </div>
      <div className="grid grid-cols-4 gap-3 text-center">
        {[
          {
            label: "Days",
            value: timeLeft.days,
            color: "from-blue-500 to-blue-600",
          },
          {
            label: "Hours",
            value: timeLeft.hours,
            color: "from-green-500 to-green-600",
          },
          {
            label: "Mins",
            value: timeLeft.minutes,
            color: "from-yellow-500 to-yellow-600",
          },
          {
            label: "Secs",
            value: timeLeft.seconds,
            color: "from-red-500 to-red-600",
          },
        ].map((item, index) => (
          <div key={item.label} className="relative">
            <div
              className={`bg-gradient-to-br ${item.color} rounded-lg p-3 shadow-lg text-white relative overflow-hidden transition-all duration-300`}
            >
              <div
                key={item.value} // This key forces re-animation on value change
                className="text-xl font-bold relative z-10 transition-all duration-200"
              >
                {item.value.toString().padStart(2, "0")}
              </div>
              <div className="text-xs opacity-90 font-medium relative z-10">
                {item.label}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CampaignSkeleton() {
  return (
    <div className="space-y-8">
      {/* Header skeleton */}
      <div className="text-center space-y-2">
        <div className="h-8 bg-muted rounded w-64 mx-auto animate-pulse" />
        <div className="h-4 bg-muted rounded w-96 mx-auto animate-pulse" />
      </div>

      {/* Campaign card skeleton */}
      <div className="bg-card rounded-2xl p-6 border border-border shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="h-6 bg-muted rounded w-3/4 animate-pulse" />
            <div className="h-4 bg-muted rounded w-full animate-pulse" />
            <div className="h-4 bg-muted rounded w-2/3 animate-pulse" />
            <div className="flex space-x-4">
              <div className="h-10 bg-muted rounded w-24 animate-pulse" />
              <div className="h-10 bg-muted rounded w-32 animate-pulse" />
            </div>
          </div>
          <div className="h-64 bg-muted rounded-xl animate-pulse" />
        </div>

        {/* Products skeleton */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-muted/50 rounded-lg p-4 animate-pulse">
              <div className="h-32 bg-muted rounded-lg mb-3" />
              <div className="h-4 bg-muted rounded w-3/4 mb-2" />
              <div className="h-4 bg-muted rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product }: { product: HomeCampaignProduct }) {
  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const effectivePrice =
    product.variant_price.special || product.variant_price.regular;
  const discount = getDiscountPercentage(
    product.variant_price.regular,
    product.variant_price.special
  );

  return (
    <div className="group">
      <Link href={`/products/${product.product.slug}`}>
        <div className="bg-white dark:bg-card rounded-xl p-4 border border-border/50 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
          <div className="relative mb-4">
            <div className="aspect-square overflow-hidden rounded-lg bg-muted">
              <img
                src={product.product.images?.[0] || "/placeholder.svg"}
                alt={product.product.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
            </div>
            {discount > 0 && (
              <div className="absolute -top-2 -right-2 bg-destructive text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg z-10">
                -{discount}%
              </div>
            )}
            {product.stock <= 5 && product.stock > 0 && (
              <div className="absolute top-2 left-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full">
                Only {product.stock} left
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors truncate">
              {product.product.title}
            </h4>

            <div className="flex items-center space-x-2">
              {product.variant_price.special ? (
                <>
                  <span className="text-sm text-primary">
                    {formatCurrency(product.variant_price.special)}
                  </span>
                  <span className="text-xs text-muted-foreground line-through">
                    {formatCurrency(product.variant_price.regular)}
                  </span>
                </>
              ) : (
                <span className="text-lg font-bold text-primary">
                  {formatCurrency(product.variant_price.regular)}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <Button variant="outline" size="sm" className="px-2 py-1">
                <FaCartPlus className="w-4 h-4 mr-1" />
                Buy Now
              </Button>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

function CompactCampaignCard({
  campaign,
  index,
}: {
  campaign: HomeCampaign;
  index: number;
}) {
  // Handle new data structure with backward compatibility
  const campaignTitles = campaign.titles || [
    campaign.title || "Special Campaign",
  ];
  const campaignImages = campaign.cover_images || campaign.images || [];
  const campaignYouTubeUrls = campaign.cover_youtube_urls || [];
  const allImages = [...campaignImages, ...(campaign.gallery_images || [])];

  // Check if campaign uses YouTube content
  const hasYouTubeContent =
    campaign.cover_content_type === "youtube" && campaignYouTubeUrls.length > 0;

  return (
    <div className="bg-card rounded-xl p-6 border border-border/30 shadow-sm hover:shadow-md transition-all duration-300">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Campaign Content - Images or YouTube Videos */}
        <div className="relative">
          <div className="aspect-video rounded-lg overflow-hidden bg-muted">
            {hasYouTubeContent ? (
              // Render YouTube videos
              campaignYouTubeUrls.length > 1 ? (
                <Swiper
                  modules={[Autoplay, EffectFade]}
                  effect="fade"
                  autoplay={{
                    delay: 3000 + index * 1000, // Stagger autoplay
                    disableOnInteraction: false,
                  }}
                  loop={true}
                  className="w-full h-full rounded-lg"
                >
                  {campaignYouTubeUrls.map((videoUrl, vidIndex) => (
                    <SwiperSlide key={vidIndex}>
                      <iframe
                        src={`https://www.youtube.com/embed/${getYouTubeVideoId(
                          videoUrl
                        )}`}
                        title={`Campaign Video ${vidIndex + 1}`}
                        className="w-full h-full"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </SwiperSlide>
                  ))}
                </Swiper>
              ) : (
                <iframe
                  src={`https://www.youtube.com/embed/${getYouTubeVideoId(
                    campaignYouTubeUrls[0]
                  )}`}
                  title="Campaign Video"
                  className="w-full h-full"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )
            ) : allImages && allImages.length > 1 ? (
              // Render multiple images with Swiper
              <Swiper
                modules={[Autoplay, EffectFade]}
                effect="fade"
                autoplay={{
                  delay: 3000 + index * 1000, // Stagger autoplay
                  disableOnInteraction: false,
                }}
                loop={true}
                className="w-full h-full rounded-lg"
              >
                {allImages.map((image, imgIndex) => (
                  <SwiperSlide key={imgIndex}>
                    <img
                      src={image || "/placeholder.svg"}
                      alt={`Campaign Image ${imgIndex + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
            ) : (
              // Render single image
              <img
                src={allImages?.[0] || "/placeholder.svg"}
                alt="Campaign"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            )}
          </div>
        </div>

        {/* Campaign Info */}
        <div className="md:col-span-2 space-y-4">
          <div>
            {/* Multiple Titles */}
            <div className="space-y-2 mb-3">
              {campaignTitles.slice(0, 2).map((title, titleIndex) => (
                <h3
                  key={titleIndex}
                  className={`font-bold text-foreground line-clamp-1 ${getFontClass(
                    title,
                    "title"
                  )} ${
                    titleIndex === 0
                      ? "text-lg"
                      : "text-sm text-muted-foreground"
                  }`}
                >
                  {title}
                </h3>
              ))}
              {campaignTitles.length > 2 && (
                <p className="text-xs text-muted-foreground">
                  +{campaignTitles.length - 2} more titles
                </p>
              )}
            </div>

            {/* Description (for backward compatibility) */}
            {campaign.description && (
              <div
                className={`text-sm text-muted-foreground line-clamp-2 prose prose-sm max-w-none ${getFontClass(
                  campaign.description,
                  "description"
                )}`}
                dangerouslySetInnerHTML={{ __html: campaign.description }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-0">
              <CompactCountdownTimer endDate={campaign.ending_date} />
            </div>
          </div>

          {/* Products Preview */}
          {campaign.products && campaign.products.length > 0 && (
            <div className="flex items-center space-x-2">
              <span className="text-xs text-muted-foreground">Featured:</span>
              <div className="flex -space-x-2">
                {campaign.products.slice(0, 4).map((product, idx) => (
                  <div
                    key={product.variant_id}
                    className="w-8 h-8 rounded-full border-2 border-background overflow-hidden bg-muted"
                  >
                    <img
                      src={product.product.images?.[0] || "/placeholder.svg"}
                      alt={product.product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
                {campaign.products.length > 4 && (
                  <div className="w-8 h-8 rounded-full border-2 border-background bg-muted flex items-center justify-center">
                    <span className="text-xs font-medium text-muted-foreground">
                      +{campaign.products.length - 4}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CampaignCard({
  campaign,
  index,
}: {
  campaign: HomeCampaign;
  index: number;
}) {
  const timeLeft =
    new Date(campaign.ending_date).getTime() - new Date().getTime();
  const daysLeft = Math.ceil(timeLeft / (1000 * 60 * 60 * 24));

  // Handle new data structure with backward compatibility
  const campaignTitles = campaign.titles || [
    campaign.title || "Special Campaign",
  ];
  const campaignImages = campaign.cover_images || campaign.images || [];
  const campaignYouTubeUrls = campaign.cover_youtube_urls || [];
  const allImages = [...campaignImages, ...(campaign.gallery_images || [])];

  // Check if campaign uses YouTube content
  const hasYouTubeContent =
    campaign.cover_content_type === "youtube" && campaignYouTubeUrls.length > 0;

  return (
    <div className="bg-[url('/bg1.jpg')] bg-cover bg-center rounded-xl p-8 border border-border/30 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-85">
        <div className="absolute inset-0 bg-white" />
      </div>

      <div className="relative z-10 ">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Campaign Info */}
          <div className="space-y-6">
            <div>
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.2 + 0.3 }}
                className="flex items-center space-x-2 text-sm text-primary font-medium mb-2"
              >
                <Star className="w-4 h-4 fill-current" />
                <span>Featured Campaign</span>
              </motion.div>

              {/* Multiple Titles with Bengali Support */}
              <div className="space-y-3 mb-4">
                {campaignTitles.map((title, titleIndex) => (
                  <motion.h3
                    key={titleIndex}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.2 + 0.4 + titleIndex * 0.1 }}
                    className={`text-lg lg:text-xl font-semibold text-foreground leading-tight ${getFontClass(
                      title,
                      "title"
                    )} ${
                      titleIndex === 0
                        ? "text-2xl lg:text-2xl"
                        : "text-base lg:text-lg"
                    }`}
                  >
                    {title}
                  </motion.h3>
                ))}
              </div>

              {/* Description (for backward compatibility) */}
              {campaign.description && (
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.2 + 0.5 }}
                  className={`text-muted-foreground leading-relaxed line-clamp-3 prose prose-sm max-w-none ${getFontClass(
                    campaign.description,
                    "description"
                  )}`}
                  dangerouslySetInnerHTML={{ __html: campaign.description }}
                />
              )}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.2 + 0.6 }}
              className="space-y-4"
            >
              {/* Smart Countdown Timer */}
              <CountdownTimer endDate={campaign.ending_date} />
            </motion.div>
          </div>

          {/* Auto-Rotating Campaign Images */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: 5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{
              delay: index * 0.2 + 0.4,
              duration: 0.8,
              ease: "easeOut",
            }}
            className="relative"
          >
            <div className="aspect-video rounded-xl overflow-hidden shadow-lg bg-muted">
              {hasYouTubeContent ? (
                // Render YouTube videos
                campaignYouTubeUrls.length > 1 ? (
                  <Swiper
                    modules={[Autoplay, Pagination, EffectFade]}
                    effect="fade"
                    autoplay={{
                      delay: 4000,
                      disableOnInteraction: false,
                      pauseOnMouseEnter: true,
                    }}
                    pagination={{
                      clickable: true,
                    }}
                    loop={true}
                    className="campaign-swiper w-full h-full rounded-xl"
                  >
                    {campaignYouTubeUrls.map((videoUrl, vidIndex) => (
                      <SwiperSlide key={vidIndex}>
                        <iframe
                          src={`https://www.youtube.com/embed/${getYouTubeVideoId(
                            videoUrl
                          )}`}
                          title={`Campaign Video ${vidIndex + 1}`}
                          className="w-full h-full"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </SwiperSlide>
                    ))}
                  </Swiper>
                ) : (
                  <iframe
                    src={`https://www.youtube.com/embed/${getYouTubeVideoId(
                      campaignYouTubeUrls[0]
                    )}`}
                    title="Campaign Video"
                    className="w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )
              ) : allImages && allImages.length > 1 ? (
                // Render multiple images with Swiper
                <Swiper
                  modules={[Autoplay, Pagination, EffectFade]}
                  effect="fade"
                  autoplay={{
                    delay: 4000,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }}
                  pagination={{
                    clickable: true,
                  }}
                  loop={true}
                  className="campaign-swiper w-full h-full rounded-xl"
                >
                  {allImages.map((image, imgIndex) => (
                    <SwiperSlide key={imgIndex}>
                      <img
                        src={image || "/placeholder.svg"}
                        alt={`Campaign Image ${imgIndex + 1}`}
                        className="w-full h-full object-contain hover:scale-105 transition-transform duration-700"
                        loading={imgIndex === 0 ? "eager" : "lazy"}
                      />
                    </SwiperSlide>
                  ))}
                </Swiper>
              ) : (
                // Render single image
                <img
                  src={allImages?.[0] || "/placeholder.svg"}
                  alt="Campaign"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                />
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-xl opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            {/* Content Counter Badge */}
            {((hasYouTubeContent && campaignYouTubeUrls.length > 1) ||
              (!hasYouTubeContent && allImages && allImages.length > 1)) && (
              <div className="absolute top-4 right-4 bg-black/50 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
                {hasYouTubeContent
                  ? `${campaignYouTubeUrls.length} videos`
                  : `${allImages.length} images`}
              </div>
            )}

            {/* Gallery Image Titles */}
            {campaign.gallery_image_titles &&
              campaign.gallery_image_titles.length > 0 && (
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-black/50 text-white text-xs px-3 py-2 rounded-full backdrop-blur-sm">
                    <div
                      className={`${getFontClass(
                        campaign.gallery_image_titles[0],
                        "description"
                      )} text-center`}
                    >
                      {campaign.gallery_image_titles[0]}
                    </div>
                  </div>
                </div>
              )}
          </motion.div>
        </div>

        {/* Featured Products */}
        {campaign.products && campaign.products.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.2 + 0.8 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-xl font-semibold text-foreground">
                Featured Products
              </h4>
              <div className="text-sm text-muted-foreground">
                {campaign.products.length} item
                {campaign.products.length !== 1 ? "s" : ""}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {campaign.products.slice(0, 6).map((product, productIndex) => (
                <motion.div
                  key={product.variant_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.2 + 0.9 + productIndex * 0.1 }}
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function CampaignContent() {
  const [campaigns, setCampaigns] = useState<HomeCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  console.log(campaigns);
  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        setLoading(true);
        const data = await getHomeCampaigns({ limit: 10 }); // Increased limit to show more campaigns
        const fetchedCampaigns = data.campaigns || [];
        setCampaigns(fetchedCampaigns);
      } catch (err) {
        console.error("Failed to fetch campaigns:", err);
        setError("Failed to load campaigns");
        setCampaigns([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCampaigns();
  }, []);

  if (loading) {
    return <CampaignSkeleton />;
  }

  if (error || campaigns.length === 0) {
    return null; // Don't render anything if no campaigns or error
  }

  return (
    <div className="space-y-10">
      {/* Section Header */}
      <div className="text-center space-y-4 w-full">
        <h2 className="text-2xl lg:text-3xl font-bold text-foreground">
          Special Campaigns
        </h2>
        <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
          Discover our exclusive campaigns featuring amazing deals and curated
          product collections
        </p>
      </div>

      {/* All Campaigns - Individual Sections */}
      <div className="space-y-12">
        {campaigns.map((campaign, index) => (
          <motion.div
            key={campaign._id}
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.3, duration: 0.8 }}
            className="relative"
          >
            <CampaignCard campaign={campaign} index={index} />

            {/* Campaign Separator */}
            {index < campaigns.length - 1 && (
              <div className="mt-16 flex justify-center">
                <div className="w-32 h-px bg-gradient-to-r from-transparent via-muted-foreground/30 to-transparent"></div>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function CampaignSection() {
  return (
    <section className="py-6 ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <CampaignContent />
      </div>
    </section>
  );
}
