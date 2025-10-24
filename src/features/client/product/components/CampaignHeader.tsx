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
import Image from "next/image";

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
  selectedProduct?: any; // Add selectedProduct prop
}

export function CampaignHeader({
  campaign,
  onProductSelect,
  className = "",
  selectedProduct,
}: CampaignHeaderProps) {
  // Track campaign view when component mounts
  useEffect(() => {
    trackCampaignView(campaign._id);
  }, [campaign._id]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Campaign Titles - Display all titles one by one */}
      <div className="text-center space-y-3 sm:space-y-4">
        {campaign.titles && campaign.titles.length > 0 ? (
          campaign.titles.map((title, index) => (
            <motion.h1
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.2 }}
              className={`
                ${getFontClass(title, "title")}
                ${
                  index === 0
                    ? "text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-bold text-[#333333] bg-yellow-100/50 px-3 sm:px-4 py-2 sm:py-3 rounded-lg mx-2"
                    : "text-sm sm:text-base md:text-lg lg:text-xl font-semibold text-[#333333] bg-violet-100/50 px-2 sm:px-3 py-1 sm:py-2 rounded-md mx-1"
                }
                leading-relaxed break-words hyphens-auto
              `}
              style={{
                lineHeight: isBengaliText(title) ? "1.6" : "1.4",
                wordBreak: "break-word",
              }}
            >
              {title}
            </motion.h1>
          ))
        ) : (
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900"
          >
            Campaign Title
          </motion.h1>
        )}
      </div>

      {/* Cover Images - Display all in one row */}
      {campaign.cover_images && campaign.cover_images.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {campaign.cover_images.map((image, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="relative aspect-video overflow-hidden rounded-lg shadow-lg"
              >
                <Image
                  src={image || "/placeholder.svg"}
                  alt={`Cover Image ${index + 1}`}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  layout="fill"
                  objectFit="cover"
                />
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Gallery Image Titles */}
      {campaign.gallery_image_titles &&
        campaign.gallery_image_titles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="space-y-3"
          >
            <div className="flex flex-wrap justify-center gap-3">
              {campaign.gallery_image_titles.map((title, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className={`bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg px-4 py-2 ${getFontClass(
                    title,
                    "description"
                  )}`}
                >
                  <span className="text-blue-800 font-medium">{title}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

      {/* Gallery Images - Display all in gallery view (4 images per row) */}
      {campaign.gallery_images && campaign.gallery_images.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.7 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2 sm:gap-3">
            {campaign.gallery_images.map((image, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
                className="relative aspect-square overflow-hidden rounded-lg shadow-md group cursor-pointer"
              >
                <img
                  src={image || "/placeholder.svg"}
                  alt={`Gallery Image ${index + 1}`}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300"></div>
                <div className="absolute bottom-1 right-1 sm:bottom-2 sm:right-2 bg-white/80 text-gray-800 text-xs px-1 sm:px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  {index + 1}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Two Column Layout for Countdown Timer */}
      {/* <div className="flex justify-center">
        <div className="w-full max-w-md">
          <CountdownTimer endDate={campaign.ending_date} />
        </div>
      </div> */}
    </div>
  );
}
