"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import {
  ProductCampaign,
  trackCampaignView,
} from "@/lib/api/product-campaigns";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

// Custom styles for Bengali fonts
const customStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@300;400;500;600;700&family=Hind+Siliguri:wght@300;400;500;600;700&display=swap');
  
  .campaign-header-title-bengali {
    font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'SolaimanLipi', system-ui, sans-serif;
    font-feature-settings: 'kern' 1, 'liga' 1;
    line-height: 1.4;
    letter-spacing: 0.01em;
  }
  
  .campaign-header-description-bengali {
    font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'SolaimanLipi', system-ui, sans-serif;
    font-feature-settings: 'kern' 1, 'liga' 1;
    line-height: 1.6;
    letter-spacing: 0.01em;
  }
`;

// Inject styles
if (typeof document !== "undefined") {
  const styleSheet = document.createElement("style");
  styleSheet.textContent = customStyles;
  document.head.appendChild(styleSheet);
}

// Bengali font detection utility
const isBengaliText = (text: string): boolean => {
  // Bengali character range: \u0980-\u09FF
  const bengaliRegex = /[\u0980-\u09FF]/;
  return bengaliRegex.test(text);
};

const getFontClass = (text: string, type: "title" | "description"): string => {
  const isBengali = isBengaliText(text);
  if (type === "title") {
    return isBengali ? "campaign-header-title-bengali" : "";
  } else {
    return isBengali ? "campaign-header-description-bengali" : "";
  }
};

interface CountdownTimerProps {
  endDate: string;
  onExpired?: () => void;
}

function CountdownTimer({ endDate, onExpired }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = +new Date(endDate) - +new Date();

      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
        setIsExpired(false);
      } else {
        setIsExpired(true);
        onExpired?.();
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [endDate, onExpired]);

  if (isExpired) {
    return (
      <div className="text-red-500 font-semibold text-center py-4">
        Campaign Expired
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-4 mb-6 shadow-sm">
      <div className="flex items-center justify-center gap-2 mb-4">
        <Clock className="w-4 h-4 text-red-500" />
        <span className="text-sm font-medium text-red-700">
          Campaign Ends In
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {[
          {
            label: "Days",
            value: timeLeft.days,
            show: timeLeft.days > 0,
            color: "from-blue-500 to-blue-600",
          },
          {
            label: "Hours",
            value: timeLeft.hours,
            show: true,
            color: "from-green-500 to-green-600",
          },
          {
            label: "Mins",
            value: timeLeft.minutes,
            show: true,
            color: "from-yellow-500 to-yellow-600",
          },
          {
            label: "Secs",
            value: timeLeft.seconds,
            show: true,
            color: "from-red-500 to-red-600",
          },
        ].map((item, index) => {
          if (!item.show && item.label === "Days") return null;

          return (
            <motion.div
              key={item.label}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                duration: 0.4,
                delay: index * 0.1,
                ease: "easeOut",
              }}
              className="text-center"
            >
              <div
                className={`bg-gradient-to-br ${item.color} rounded-lg p-2 sm:p-3 shadow-lg text-white relative overflow-hidden`}
              >
                <motion.div
                  key={`${item.label}-${item.value}`}
                  initial={{ scale: 1.05, opacity: 0.8 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: 0.3,
                    ease: "easeOut",
                  }}
                  className="text-lg sm:text-xl font-bold relative z-10"
                >
                  {item.value.toString().padStart(2, "0")}
                </motion.div>
                <div className="text-xs opacity-90 font-medium relative z-10">
                  {item.label}
                </div>

                {/* Subtle shine effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full animate-pulse"></div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

interface CampaignHeaderProps {
  campaign: ProductCampaign;
  onProductSelect?: (productId: string) => void;
  className?: string;
}

export function CampaignHeader({
  campaign,
  onProductSelect,
  className = "",
}: CampaignHeaderProps) {
  const [swiperRef, setSwiperRef] = useState<SwiperType | null>(null);

  // Track campaign view when component mounts
  useEffect(() => {
    trackCampaignView(campaign._id);
  }, [campaign._id]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Campaign Title - At the top */}
      <div className="text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className={`text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 ${getFontClass(
            campaign.title,
            "title"
          )}`}
        >
          {campaign.title}
        </motion.h1>
      </div>

      {/* Two Column Layout for larger screens */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Image Carousel */}
        <div className="relative lg:col-span-2">
          <div className="aspect-video w-full bg-gray-100 rounded-lg overflow-hidden">
            {campaign.images && campaign.images.length > 0 ? (
              <Swiper
                modules={[Navigation, Pagination, Autoplay]}
                spaceBetween={0}
                slidesPerView={1}
                navigation={{
                  nextEl: ".swiper-button-next-custom",
                  prevEl: ".swiper-button-prev-custom",
                }}
                pagination={{
                  clickable: true,
                  dynamicBullets: true,
                }}
                autoplay={{
                  delay: 5000,
                  disableOnInteraction: false,
                }}
                loop={campaign.images.length > 1}
                onSwiper={setSwiperRef}
                className="w-full h-full"
              >
                {campaign.images.map((image, index) => (
                  <SwiperSlide key={index}>
                    <motion.img
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.5 }}
                      src={image || "/placeholder.svg"}
                      alt={`${campaign.title} - Image ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-200">
                <span className="text-gray-500">No images available</span>
              </div>
            )}
          </div>

          {/* Custom Navigation Buttons */}
          {campaign.images && campaign.images.length > 1 && (
            <>
              <button
                className="swiper-button-prev-custom absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg transition-all duration-200"
                onClick={() => swiperRef?.slidePrev()}
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
              <button
                className="swiper-button-next-custom absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg transition-all duration-200"
                onClick={() => swiperRef?.slideNext()}
              >
                <ChevronRight className="w-5 h-5 text-gray-700" />
              </button>
            </>
          )}
        </div>

        {/* Right Column - Campaign Description & Timer */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-1">
          {/* Countdown Timer */}
          <div className="order-1 lg:order-1">
            <CountdownTimer endDate={campaign.ending_date} />
          </div>

          {/* Campaign Description */}
          {campaign.description && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="order-2 lg:order-2"
            >
              <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-gray-200 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  Campaign Details
                </h3>
                <div
                  className={`text-gray-700 text-sm sm:text-base leading-relaxed prose prose-sm max-w-none ${getFontClass(
                    campaign.description,
                    "description"
                  )}`}
                  dangerouslySetInnerHTML={{ __html: campaign.description }}
                />
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
