"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { FaTruckFast } from "react-icons/fa6";
import { Check } from "lucide-react";

interface TruckButtonProps {
  defaultText?: string;
  successText?: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export function TruckButton({
  defaultText = "Search Orders",
  successText = "Found Orders!",
  onClick,
  disabled = false,
  className = "",
}: TruckButtonProps) {
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleClick = async () => {
    if (disabled || isAnimating) return;

    if (!isDone) {
      setIsAnimating(true);

      // Call the onClick handler
      if (onClick) {
        onClick();
      }

      // Simulate animation duration
      setTimeout(() => {
        setIsDone(true);
        setIsAnimating(false);
      }, 2000);
    } else {
      // Reset
      setIsAnimating(false);
      setIsDone(false);
    }
  };

  return (
    <motion.button
      onClick={handleClick}
      disabled={disabled}
      className={`
        relative overflow-hidden px-6 py-3 text-white font-semibold rounded-md
        bg-gradient-to-r from-[#212222]/90 via-[#212222]/70 to-[#212222]/60
        disabled:opacity-50 disabled:cursor-not-allowed
        shadow-lg transition-all duration-300 min-w-[172px] cursor-pointer
        ${className}
      `}
      whileHover={!isAnimating && !disabled ? { scale: 1.05 } : {}}
      whileTap={!isAnimating && !disabled ? { scale: 0.95 } : {}}
    >
      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 w-full h-1 bg-white/20" />
      <motion.div
        className="absolute bottom-0 left-0 h-1 bg-white/80"
        initial={{ width: "0%" }}
        animate={{ width: isAnimating ? "100%" : "0%" }}
        transition={{ duration: 2, ease: "easeInOut" }}
      />

      {/* Content */}
      <div className="relative flex items-center justify-center gap-2 min-h-[20px]">
        {!isAnimating && !isDone && (
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <FaTruckFast className="w-4 h-4" />
            <span>{defaultText}</span>
          </motion.div>
        )}

        {isAnimating && !isDone && (
          <div className="flex items-center gap-3">
            <span className="text-sm">Tracking</span>
            <motion.div
              animate={{ x: [0, 20, -20, 0] }}
              transition={{ duration: 1, repeat: Infinity }}
            >
              <FaTruckFast className="w-4 h-4" />
            </motion.div>
            <span className="text-sm">...</span>
          </div>
        )}

        {isDone && (
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Check className="w-4 h-4 text-green-300" />
            <span>{successText}</span>
          </motion.div>
        )}
      </div>
    </motion.button>
  );
}
