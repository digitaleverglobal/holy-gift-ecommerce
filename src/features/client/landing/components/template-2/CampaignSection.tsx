"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { formatCurrency } from "@/utils/formatCurrency";
import { Clock, Flame, Star, Timer, TrendingUp, Zap } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, EffectFade } from "swiper/modules";
import {
  getHomeCampaigns,
  type HomeCampaign,
  type HomeCampaignProduct,
} from "@/lib/api/home-campaigns";
import { Button } from "@/components/ui/button";
import { FaCartPlus } from "react-icons/fa";

// Import Swiper styles
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/effect-fade";

// ============================================
// TYPES & CONSTANTS
// ============================================

type CampaignVariant = "full" | "compact" | "grid" | "minimal" | "modern";
type CountdownVariant =
  | "full"
  | "compact"
  | "minimal"
  | "inline"
  | "gradient"
  | "neon"
  | "glass"
  | "flip"
  | "circular"
  | "modern";

type ProductCardVariant = "default" | "compact" | "detailed";

interface CampaignSectionProps {
  variant?: CampaignVariant;
  countdownVariant?: CountdownVariant;
  productCardVariant?: ProductCardVariant;
  maxCampaigns?: number;
  showSeparators?: boolean;
}

// ============================================
// STYLES & UTILITIES
// ============================================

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
// COUNTDOWN TIMER VARIANTS
// ============================================

interface CountdownProps {
  endDate: string;
  variant?: CountdownVariant;
}
// ============================================
// TYPES
// ============================================


interface CountdownProps {
  endDate: string;
  variant?: CountdownVariant;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

// ============================================
// COUNTDOWN TIMER COMPONENT
// ============================================

export function CountdownTimer({ endDate, variant = "gradient" }: CountdownProps) {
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

  if (!mounted) {
    return <div className="h-32 bg-muted/20 rounded-xl animate-pulse" />;
  }

  if (isExpired) {
    return (
      <div className="flex items-center justify-center space-x-3 bg-gradient-to-r from-red-500 to-pink-500 text-white px-6 py-4 rounded-xl shadow-lg">
        <Clock className="w-5 h-5" />
        <span className="font-bold text-lg">Campaign Ended</span>
      </div>
    );
  }

  const timeUnits = [
    { label: "Days", value: timeLeft.days, color: "blue" },
    { label: "Hours", value: timeLeft.hours, color: "green" },
    { label: "Minutes", value: timeLeft.minutes, color: "yellow" },
    { label: "Seconds", value: timeLeft.seconds, color: "red" },
  ];

  switch (variant) {
    // 1. GRADIENT VARIANT (Beautiful gradients with glow)
    case "gradient":
      return (
        <div className="relative">
          {/* Glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-orange-500/20 blur-2xl rounded-2xl" />
          
          <div className="relative bg-gradient-to-br from-white via-gray-50 to-white dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-center space-x-2 mb-5">
              <div className="p-2 bg-gradient-to-br from-orange-500 to-pink-500 rounded-lg shadow-lg">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-orange-600 to-pink-600 bg-clip-text text-transparent">
                Offer Ends In
              </span>
            </div>

            {/* Timer */}
            <div className="grid grid-cols-4 gap-3">
              {timeUnits.map((unit, index) => (
                <motion.div
                  key={unit.label}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="relative group"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl opacity-0 group-hover:opacity-100 blur transition-opacity duration-300" />
                  
                  <div className="relative bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={unit.value}
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="text-center"
                      >
                        <div className="text-3xl font-black bg-gradient-to-br from-purple-600 to-pink-600 bg-clip-text text-transparent mb-1">
                          {unit.value.toString().padStart(2, "0")}
                        </div>
                        <div className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                          {unit.label}
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Urgency indicator */}
            {timeLeft.days === 0 && timeLeft.hours < 6 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 flex items-center justify-center space-x-2 text-red-600 dark:text-red-400"
              >
                <Zap className="w-4 h-4 animate-pulse" />
                <span className="text-sm font-bold">Hurry! Limited time left!</span>
              </motion.div>
            )}
          </div>
        </div>
      );

    // 2. NEON VARIANT (Cyberpunk/neon glow effect)
    case "neon":
      return (
        <div className="relative bg-black p-6 rounded-2xl overflow-hidden">
          {/* Animated background */}
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 animate-pulse" />
          </div>

          {/* Neon border effect */}
          <div className="absolute inset-0 rounded-2xl border-2 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]" />

          <div className="relative z-10">
            {/* Header */}
            <div className="flex items-center justify-center space-x-2 mb-6">
              <Timer className="w-5 h-5 text-cyan-400 animate-pulse" />
              <span className="text-lg font-black text-cyan-400 uppercase tracking-widest" style={{ textShadow: "0 0 10px rgba(6,182,212,0.8)" }}>
                Time Remaining
              </span>
            </div>

            {/* Timer */}
            <div className="grid grid-cols-4 gap-4">
              {timeUnits.map((unit, index) => (
                <div key={unit.label} className="relative">
                  {/* Neon glow box */}
                  <div className="absolute inset-0 bg-cyan-500/20 rounded-lg blur-sm" />
                  
                  <div className="relative bg-gray-900 rounded-lg p-4 border-2 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all duration-300">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={unit.value}
                        initial={{ rotateX: 90, opacity: 0 }}
                        animate={{ rotateX: 0, opacity: 1 }}
                        exit={{ rotateX: -90, opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className="text-center"
                      >
                        <div className="text-4xl font-black text-cyan-400 mb-1" style={{ textShadow: "0 0 10px rgba(6,182,212,0.8)" }}>
                          {unit.value.toString().padStart(2, "0")}
                        </div>
                        <div className="text-xs font-bold text-pink-400 uppercase tracking-widest">
                          {unit.label}
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom text */}
            <div className="mt-4 text-center">
              <span className="text-sm text-pink-400 font-semibold animate-pulse">
                ⚡ Don't miss out! ⚡
              </span>
            </div>
          </div>
        </div>
      );

    // 3. GLASS VARIANT (Glassmorphism design)
    case "glass":
      return (
        <div className="relative">
          {/* Colorful background blobs */}
          <div className="absolute inset-0 overflow-hidden rounded-2xl">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-purple-500 rounded-full mix-blend-multiply filter blur-2xl opacity-30 animate-pulse" />
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-pink-500 rounded-full mix-blend-multiply filter blur-2xl opacity-30 animate-pulse" style={{ animationDelay: "1s" }} />
            <div className="absolute top-1/2 left-1/2 w-40 h-40 bg-blue-500 rounded-full mix-blend-multiply filter blur-2xl opacity-30 animate-pulse" style={{ animationDelay: "2s" }} />
          </div>

          {/* Glass container */}
          <div className="relative backdrop-blur-xl bg-white/40 dark:bg-gray-900/40 p-6 rounded-2xl border border-white/20 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-center space-x-2 mb-5">
              <div className="p-2 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm rounded-full">
                <Clock className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <span className="text-base font-bold text-gray-800 dark:text-white">
                Limited Time Offer
              </span>
            </div>

            {/* Timer */}
            <div className="grid grid-cols-4 gap-3">
              {timeUnits.map((unit, index) => (
                <motion.div
                  key={unit.label}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="backdrop-blur-md bg-white/60 dark:bg-gray-800/60 rounded-xl p-3 border border-white/30 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={unit.value}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 1.2, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-center"
                    >
                      <div className="text-3xl font-black text-purple-600 dark:text-purple-400 mb-1">
                        {unit.value.toString().padStart(2, "0")}
                      </div>
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase">
                        {unit.label}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      );

    // 4. FLIP VARIANT (Flip card animation)
    case "flip":
      return (
        <div className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-6 rounded-2xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-center space-x-2 mb-5 text-white">
            <TrendingUp className="w-5 h-5 animate-bounce" />
            <span className="text-lg font-bold">Flash Sale Ends In</span>
          </div>

          {/* Timer with flip effect */}
          <div className="grid grid-cols-4 gap-3">
            {timeUnits.map((unit, index) => (
              <div key={unit.label} className="perspective-1000">
                <div className="relative h-24">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={unit.value}
                      initial={{ rotateX: -90 }}
                      animate={{ rotateX: 0 }}
                      exit={{ rotateX: 90 }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="absolute inset-0"
                      style={{ transformStyle: "preserve-3d" }}
                    >
                      <div className="bg-white rounded-lg shadow-xl p-3 h-full flex flex-col items-center justify-center">
                        <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-indigo-600 to-pink-600 mb-1">
                          {unit.value.toString().padStart(2, "0")}
                        </div>
                        <div className="text-xs font-bold text-gray-600 uppercase tracking-wider">
                          {unit.label}
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div className="mt-5">
            <div className="h-2 bg-white/30 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-white rounded-full"
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{
                  duration: new Date(endDate).getTime() - new Date().getTime(),
                  ease: "linear",
                }}
              />
            </div>
          </div>
        </div>
      );

    // 5. CIRCULAR VARIANT (Circular progress rings)
    case "circular":
      return (
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl">
          {/* Header */}
          <div className="text-center mb-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1">
              Deal Expires In
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Grab it before it's gone!
            </p>
          </div>

          {/* Circular timers */}
          <div className="grid grid-cols-4 gap-4">
            {timeUnits.map((unit, index) => {
              const maxValue = unit.label === "Days" ? 365 : unit.label === "Hours" ? 24 : 60;
              const percentage = (unit.value / maxValue) * 100;
              const circumference = 2 * Math.PI * 35;
              const strokeDashoffset = circumference - (percentage / 100) * circumference;

              return (
                <div key={unit.label} className="flex flex-col items-center">
                  <div className="relative w-20 h-20">
                    {/* Background circle */}
                    <svg className="transform -rotate-90 w-20 h-20">
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        className="text-slate-200 dark:text-slate-700"
                      />
                      {/* Progress circle */}
                      <motion.circle
                        cx="40"
                        cy="40"
                        r="35"
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className={`
                          ${index === 0 ? "text-blue-500" : ""}
                          ${index === 1 ? "text-green-500" : ""}
                          ${index === 2 ? "text-yellow-500" : ""}
                          ${index === 3 ? "text-red-500" : ""}
                        `}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1, ease: "easeOut" }}
                      />
                    </svg>

                    {/* Value in center */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={unit.value}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          className="text-2xl font-black text-slate-800 dark:text-slate-100"
                        >
                          {unit.value.toString().padStart(2, "0")}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Label */}
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-2 uppercase tracking-wider">
                    {unit.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );

    // 6. MODERN VARIANT (Clean, modern design)
    case "modern":
      return (
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 to-purple-600 p-6 rounded-2xl shadow-2xl">
          {/* Animated background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.1) 10px, rgba(255,255,255,0.1) 20px)`
            }} />
          </div>

          <div className="relative z-10">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                  <Flame className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-lg">Hot Deal!</h3>
                  <p className="text-white/80 text-xs">Limited Time Only</p>
                </div>
              </div>
            </div>

            {/* Timer */}
            <div className="grid grid-cols-4 gap-3">
              {timeUnits.map((unit, index) => (
                <motion.div
                  key={unit.label}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/20 hover:bg-white/20 transition-all duration-300"
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={unit.value}
                      initial={{ y: -10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 10, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-center"
                    >
                      <div className="text-3xl font-black text-white mb-1">
                        {unit.value.toString().padStart(2, "0")}
                      </div>
                      <div className="text-xs font-semibold text-white/70 uppercase tracking-wider">
                        {unit.label}
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Separator dots */}
                  {index < 3 && (
                    <div className="absolute right-0 top-1/2 transform translate-x-1/2 -translate-y-1/2 hidden sm:block">
                      <div className="flex flex-col space-y-1">
                        <div className="w-1 h-1 bg-white/50 rounded-full" />
                        <div className="w-1 h-1 bg-white/50 rounded-full" />
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>

            {/* Call to action */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-5 text-center"
            >
              <p className="text-white/90 text-sm font-medium">
                ⏰ Hurry up! Offer expires soon
              </p>
            </motion.div>
          </div>
        </div>
      );

    // 7. COMPACT VARIANT (Original compact)
    case "compact":
      return (
        <div className="flex items-center space-x-2 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 px-4 py-2 rounded-lg border border-orange-200 dark:border-orange-800">
          <Clock className="w-4 h-4 text-orange-600 dark:text-orange-400" />
          <div className="flex items-center space-x-1.5 text-sm font-semibold">
            {timeLeft.days > 0 && (
              <span className="text-blue-600 dark:text-blue-400">
                {timeLeft.days}d
              </span>
            )}
            <span className="text-green-600 dark:text-green-400">
              {timeLeft.hours.toString().padStart(2, "0")}h
            </span>
            <span className="text-yellow-600 dark:text-yellow-400">
              {timeLeft.minutes.toString().padStart(2, "0")}m
            </span>
            <span className="text-red-600 dark:text-red-400">
              {timeLeft.seconds.toString().padStart(2, "0")}s
            </span>
          </div>
        </div>
      );

    // 8. MINIMAL VARIANT
    case "minimal":
      return (
        <div className="flex items-center space-x-3 text-sm">
          <Clock className="w-4 h-4 text-primary" />
          <span className="font-medium text-foreground">
            {timeLeft.days > 0 && `${timeLeft.days}d `}
            {timeLeft.hours}h {timeLeft.minutes}m
          </span>
        </div>
      );

    // 9. INLINE VARIANT
    case "inline":
      return (
        <div className="inline-flex items-center space-x-2 bg-orange-100 dark:bg-orange-900/20 px-3 py-1.5 rounded-full text-xs font-medium text-orange-700 dark:text-orange-300">
          <Clock className="w-3 h-3" />
          <span>
            {timeLeft.days > 0 && `${timeLeft.days}d `}
            {timeLeft.hours.toString().padStart(2, "0")}:
            {timeLeft.minutes.toString().padStart(2, "0")}:
            {timeLeft.seconds.toString().padStart(2, "0")}
          </span>
        </div>
      );

    // 10. FULL VARIANT (Original full)
    case "full":
    default:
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
            ].map((item) => (
              <div key={item.label} className="relative">
                <div
                  className={`bg-gradient-to-br ${item.color} rounded-lg p-3 shadow-lg text-white`}
                >
                  <div className="text-xl font-bold">
                    {item.value.toString().padStart(2, "0")}
                  </div>
                  <div className="text-xs opacity-90 font-medium">
                    {item.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
  }
}

// ============================================
// PRODUCT CARD VARIANTS
// ============================================

interface ProductCardProps {
  product: HomeCampaignProduct;
  variant?: ProductCardVariant;
}

function ProductCard({ product, variant = "default" }: ProductCardProps) {
  const getDiscountPercentage = (regular: number, special?: number) => {
    if (!special || special >= regular) return 0;
    return Math.round(((regular - special) / regular) * 100);
  };

  const discount = getDiscountPercentage(
    product.variant_price.regular,
    product.variant_price.special
  );

  switch (variant) {
    case "compact":
      return (
        <Link href={`/products/${product.product.slug}`}>
          <div className="group flex items-center gap-3 bg-white dark:bg-card rounded-lg p-3 border border-border/50 hover:border-primary/50 hover:shadow-md transition-all duration-300">
            <div className="relative w-16 h-16 flex-shrink-0">
              <img
                src={product.product.images?.[0] || "/placeholder.svg"}
                alt={product.product.title}
                className="w-full h-full object-cover rounded-md"
                loading="lazy"
              />
              {discount > 0 && (
                <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                  -{discount}%
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium line-clamp-1 group-hover:text-primary transition-colors">
                {product.product.title}
              </h4>
              <div className="flex items-center gap-2 mt-1">
                {product.variant_price.special ? (
                  <>
                    <span className="text-sm font-bold text-primary">
                      {formatCurrency(product.variant_price.special)}
                    </span>
                    <span className="text-xs text-muted-foreground line-through">
                      {formatCurrency(product.variant_price.regular)}
                    </span>
                  </>
                ) : (
                  <span className="text-sm font-bold text-primary">
                    {formatCurrency(product.variant_price.regular)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </Link>
      );

    case "detailed":
      return (
        <Link href={`/products/${product.product.slug}`}>
          <div className="group bg-white dark:bg-card rounded-xl overflow-hidden border border-border/50 shadow-sm hover:shadow-xl transition-all duration-300">
            <div className="relative aspect-square overflow-hidden bg-muted">
              <img
                src={product.product.images?.[0] || "/placeholder.svg"}
                alt={product.product.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                loading="lazy"
              />
              {discount > 0 && (
                <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">
                  -{discount}% OFF
                </div>
              )}
              {product.stock <= 5 && product.stock > 0 && (
                <div className="absolute top-3 left-3 bg-orange-500 text-white text-xs px-2 py-1 rounded-full">
                  Only {product.stock} left!
                </div>
              )}
            </div>
            <div className="p-5 space-y-3">
              <h4 className="font-semibold text-base line-clamp-2 group-hover:text-primary transition-colors min-h-[3rem]">
                {product.product.title}
              </h4>
              <div className="flex items-center gap-2 flex-wrap">
                {product.variant_price.special ? (
                  <>
                    <span className="text-xl font-bold text-primary">
                      {formatCurrency(product.variant_price.special)}
                    </span>
                    <span className="text-sm text-muted-foreground line-through">
                      {formatCurrency(product.variant_price.regular)}
                    </span>
                  </>
                ) : (
                  <span className="text-xl font-bold text-primary">
                    {formatCurrency(product.variant_price.regular)}
                  </span>
                )}
              </div>
              <Button className="w-full" size="sm">
                <FaCartPlus className="w-4 h-4 mr-2" />
                Add to Cart
              </Button>
            </div>
          </div>
        </Link>
      );

    case "default":
    default:
      return (
        <Link href={`/products/${product.product.slug}`}>
          <div className="group bg-white dark:bg-card rounded-xl p-4 border border-border/50 shadow-sm hover:shadow-lg transition-all duration-300">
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
              <h4 className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
                {product.product.title}
              </h4>
              <div className="flex items-center space-x-2">
                {product.variant_price.special ? (
                  <>
                    <span className="text-sm font-bold text-primary">
                      {formatCurrency(product.variant_price.special)}
                    </span>
                    <span className="text-xs text-muted-foreground line-through">
                      {formatCurrency(product.variant_price.regular)}
                    </span>
                  </>
                ) : (
                  <span className="text-sm font-bold text-primary">
                    {formatCurrency(product.variant_price.regular)}
                  </span>
                )}
              </div>
              <Button variant="outline" size="sm" className="w-full">
                <FaCartPlus className="w-4 h-4 mr-1" />
                Buy Now
              </Button>
            </div>
          </div>
        </Link>
      );
  }
}

// ============================================
// CAMPAIGN CARD VARIANTS
// ============================================

interface CampaignCardProps {
  campaign: HomeCampaign;
  index: number;
  variant?: CampaignVariant;
  countdownVariant?: CountdownVariant;
  productCardVariant?: ProductCardVariant;
}

function CampaignCard({
  campaign,
  index,
  variant = "full",
  countdownVariant = "full",
  productCardVariant = "default",
}: CampaignCardProps) {
  const campaignTitles = campaign.titles || [
    campaign.title || "Special Campaign",
  ];
  const campaignImages = campaign.cover_images || campaign.images || [];
  const allImages = [...campaignImages, ...(campaign.gallery_images || [])];

  switch (variant) {
    case "compact":
      return (
        <div className="bg-card rounded-xl p-6 border border-border/30 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Campaign Image */}
            <div className="relative">
              <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                {allImages && allImages.length > 1 ? (
                  <Swiper
                    modules={[Autoplay, EffectFade]}
                    effect="fade"
                    autoplay={{
                      delay: 3000 + index * 1000,
                      disableOnInteraction: false,
                    }}
                    loop={true}
                    className="w-full h-full rounded-lg"
                  >
                    {allImages.map((image, imgIndex) => (
                      <SwiperSlide key={imgIndex}>
                        <img
                          src={image || "/placeholder.svg"}
                          alt={`Campaign ${imgIndex + 1}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </SwiperSlide>
                    ))}
                  </Swiper>
                ) : (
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
              </div>

              <CountdownTimer
                endDate={campaign.ending_date}
                variant="compact"
              />

              {campaign.products && campaign.products.length > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-muted-foreground">
                    Featured:
                  </span>
                  <div className="flex -space-x-2">
                    {campaign.products.slice(0, 4).map((product) => (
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
                        <span className="text-xs font-medium">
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

    case "grid":
      return (
        <div className="bg-card rounded-xl p-6 border border-border/30 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3
                  className={`text-xl font-bold text-foreground mb-2 ${getFontClass(
                    campaignTitles[0],
                    "title"
                  )}`}
                >
                  {campaignTitles[0]}
                </h3>
                {campaign.description && (
                  <div
                    className={`text-sm text-muted-foreground line-clamp-2 ${getFontClass(
                      campaign.description,
                      "description"
                    )}`}
                    dangerouslySetInnerHTML={{ __html: campaign.description }}
                  />
                )}
              </div>
              <CountdownTimer
                endDate={campaign.ending_date}
                variant="inline"
              />
            </div>

            {/* Products Grid */}
            {campaign.products && campaign.products.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {campaign.products.slice(0, 8).map((product) => (
                  <ProductCard
                    key={product.variant_id}
                    product={product}
                    variant="compact"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      );

    case "minimal":
      return (
        <div className="bg-card rounded-lg p-5 border border-border/20 hover:border-primary/30 transition-all duration-300">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3
              className={`text-lg font-semibold text-foreground ${getFontClass(
                campaignTitles[0],
                "title"
              )}`}
            >
              {campaignTitles[0]}
            </h3>
            <CountdownTimer endDate={campaign.ending_date} variant="minimal" />
          </div>

          {campaign.products && campaign.products.length > 0 && (
            <div className="space-y-3">
              {campaign.products.slice(0, 3).map((product) => (
                <ProductCard
                  key={product.variant_id}
                  product={product}
                  variant="compact"
                />
              ))}
            </div>
          )}
        </div>
      );

    case "modern":
      return (
        <div className="bg-gradient-to-br from-white to-gray-50 dark:from-card dark:to-card/50 rounded-2xl p-8 border border-border/30 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Info */}
            <div className="space-y-6">
              <div className="inline-flex items-center space-x-2 bg-primary/10 text-primary px-3 py-1.5 rounded-full text-sm font-medium">
                <Star className="w-4 h-4 fill-current" />
                <span>Featured Campaign</span>
              </div>

              {campaignTitles.map((title, titleIndex) => (
                <h3
                  key={titleIndex}
                  className={`font-bold text-foreground ${getFontClass(
                    title,
                    "title"
                  )} ${
                    titleIndex === 0
                      ? "text-3xl"
                      : "text-xl text-muted-foreground"
                  }`}
                >
                  {title}
                </h3>
              ))}

              {campaign.description && (
                <div
                  className={`text-muted-foreground prose prose-sm ${getFontClass(
                    campaign.description,
                    "description"
                  )}`}
                  dangerouslySetInnerHTML={{ __html: campaign.description }}
                />
              )}

              <CountdownTimer
                endDate={campaign.ending_date}
                variant={countdownVariant}
              />
            </div>

            {/* Right: Image */}
            <div className="relative">
              <div className="aspect-video rounded-xl overflow-hidden shadow-xl bg-muted">
                {allImages && allImages.length > 1 ? (
                  <Swiper
                    modules={[Autoplay, Pagination, EffectFade]}
                    effect="fade"
                    autoplay={{ delay: 4000, disableOnInteraction: false }}
                    pagination={{ clickable: true }}
                    loop={true}
                    className="campaign-swiper w-full h-full"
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
                  <img
                    src={allImages?.[0] || "/placeholder.svg"}
                    alt="Campaign"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Products */}
          {campaign.products && campaign.products.length > 0 && (
            <div className="mt-8 space-y-6">
              <h4 className="text-xl font-semibold">Featured Products</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {campaign.products.slice(0, 4).map((product) => (
                  <ProductCard
                    key={product.variant_id}
                    product={product}
                    variant={productCardVariant}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      );

    case "full":
    default:
      return (
        <div className="bg-[url('/bg1.jpg')] bg-cover bg-center rounded-xl p-8 border border-border/30 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden relative">
          <div className="absolute inset-0 opacity-85 bg-white dark:bg-card" />

          <div className="relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Campaign Info */}
              <div className="space-y-6">
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.2 + 0.3 }}
                  className="flex items-center space-x-2 text-sm text-primary font-medium"
                >
                  <Star className="w-4 h-4 fill-current" />
                  <span>Featured Campaign</span>
                </motion.div>

                <div className="space-y-3">
                  {campaignTitles.map((title, titleIndex) => (
                    <motion.h3
                      key={titleIndex}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: index * 0.2 + 0.4 + titleIndex * 0.1,
                      }}
                      className={`font-semibold text-foreground ${getFontClass(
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

                {campaign.description && (
                  <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.2 + 0.5 }}
                    className={`text-muted-foreground prose prose-sm ${getFontClass(
                      campaign.description,
                      "description"
                    )}`}
                    dangerouslySetInnerHTML={{ __html: campaign.description }}
                  />
                )}

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.2 + 0.6 }}
                >
                  <CountdownTimer
                    endDate={campaign.ending_date}
                    variant={countdownVariant}
                  />
                </motion.div>
              </div>

              {/* Campaign Images */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.2 + 0.4, duration: 0.8 }}
                className="relative"
              >
                <div className="aspect-video rounded-xl overflow-hidden shadow-lg bg-muted">
                  {allImages && allImages.length > 1 ? (
                    <Swiper
                      modules={[Autoplay, Pagination, EffectFade]}
                      effect="fade"
                      autoplay={{ delay: 4000, disableOnInteraction: false }}
                      pagination={{ clickable: true }}
                      loop={true}
                      className="campaign-swiper w-full h-full"
                    >
                      {allImages.map((image, imgIndex) => (
                        <SwiperSlide key={imgIndex}>
                          <img
                            src={image || "/placeholder.svg"}
                            alt={`Campaign ${imgIndex + 1}`}
                            className="w-full h-full object-contain hover:scale-105 transition-transform duration-700"
                            loading={imgIndex === 0 ? "eager" : "lazy"}
                          />
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  ) : (
                    <img
                      src={allImages?.[0] || "/placeholder.svg"}
                      alt="Campaign"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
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
                  <h4 className="text-xl font-semibold">Featured Products</h4>
                  <span className="text-sm text-muted-foreground">
                    {campaign.products.length} items
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {campaign.products.slice(0, 6).map((product, productIndex) => (
                    <motion.div
                      key={product.variant_id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: index * 0.2 + 0.9 + productIndex * 0.1,
                      }}
                    >
                      <ProductCard
                        product={product}
                        variant={productCardVariant}
                      />
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      );
  }
}

// ============================================
// SKELETON LOADER
// ============================================

function CampaignSkeleton() {
  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <div className="h-8 bg-muted rounded w-64 mx-auto animate-pulse" />
        <div className="h-4 bg-muted rounded w-96 mx-auto animate-pulse" />
      </div>
      <div className="bg-card rounded-2xl p-6 border">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="h-6 bg-muted rounded w-3/4 animate-pulse" />
            <div className="h-4 bg-muted rounded animate-pulse" />
            <div className="h-10 bg-muted rounded w-24 animate-pulse" />
          </div>
          <div className="h-64 bg-muted rounded-xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN CONTENT COMPONENT
// ============================================

function CampaignContent({
  variant = "full",
  countdownVariant = "full",
  productCardVariant = "default",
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
    <div className="space-y-10">
      {/* Section Header */}
      <div className="text-center space-y-4">
        <h2 className="text-2xl lg:text-3xl font-bold text-foreground">
          Special Campaigns
        </h2>
        <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
          Discover our exclusive campaigns featuring amazing deals
        </p>
      </div>

      {/* Campaigns */}
      <div className="space-y-12">
        {campaigns.map((campaign, index) => (
          <div key={campaign._id}>
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.3, duration: 0.8 }}
            >
              <CampaignCard
                campaign={campaign}
                index={index}
                variant={variant}
                countdownVariant={countdownVariant}
                productCardVariant={productCardVariant}
              />
            </motion.div>

            {showSeparators && index < campaigns.length - 1 && (
              <div className="mt-16 flex justify-center">
                <div className="w-32 h-px bg-gradient-to-r from-transparent via-muted-foreground/30 to-transparent" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// MAIN EXPORT
// ============================================

export function CampaignSection({
  variant = "full",
  countdownVariant = "full",
  productCardVariant = "default",
  maxCampaigns = 10,
  showSeparators = true,
}: CampaignSectionProps) {
  return (
    <section className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <CampaignContent
          variant={variant}
          countdownVariant={countdownVariant}
          productCardVariant={productCardVariant}
          maxCampaigns={maxCampaigns}
          showSeparators={showSeparators}
        />
      </div>
    </section>
  );
}