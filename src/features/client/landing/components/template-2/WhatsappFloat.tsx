"use client";

import React, { useState } from "react";

type WhatsAppVariant =
  | "classic-bubble"
  | "minimal-pill"
  | "expandable"
  | "corner-badge"
  | "slide-panel"
  | "bounce-notification"
  | "glass-modern";

interface WhatsAppFloatProps {
  phoneNumber: string;
  message?: string;
  className?: string;
  variant?: WhatsAppVariant;
  position?: "bottom-right" | "bottom-left" | "top-right" | "top-left";
}

const WhatsAppFloat: React.FC<WhatsAppFloatProps> = ({
  phoneNumber,
  message = "Hello! I'm interested in your products.",
  className = "",
  variant = "classic-bubble",
  position = "bottom-right",
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleWhatsAppClick = () => {
    const cleanNumber = phoneNumber.replace(/[^\d+]/g, "");
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodedMessage}`;
    window.open(whatsappUrl, "_blank");
  };

  // WhatsApp SVG Icon
  const WhatsAppIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488z" />
    </svg>
  );

  // Position classes mapping
  const positionClasses = {
    "bottom-right": "bottom-4 right-4 sm:bottom-6 sm:right-6",
    "bottom-left": "bottom-4 left-4 sm:bottom-6 sm:left-6",
    "top-right": "top-4 right-4 sm:top-6 sm:right-6",
    "top-left": "top-4 left-4 sm:top-6 sm:left-6",
  };

  // Variant 1: Classic Bubble (Original Enhanced)
  if (variant === "classic-bubble") {
    return (
      <div
        className={`fixed ${positionClasses[position]} z-50 ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <button
          onClick={handleWhatsAppClick}
          className="group relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-[#25D366] to-[#128C7E] hover:from-[#128C7E] hover:to-[#075E54] text-white rounded-full shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-110"
          aria-label="Contact us on WhatsApp"
        >
          <WhatsAppIcon className="w-7 h-7 sm:w-8 sm:h-8" />

          {/* Ripple Effect */}
          <div className="absolute inset-0 rounded-full bg-[#25D366] opacity-20 animate-ping"></div>

          {/* Notification Badge */}
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-bold animate-pulse">
            1
          </div>
        </button>

        {/* Hover Text Tooltip */}
        {isHovered && (
          <div className="absolute bottom-full mb-3 right-0 bg-gray-900 text-white text-sm px-4 py-2 rounded-lg shadow-xl whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div className="font-semibold">Chat with us!</div>
            <div className="text-xs text-gray-300 mt-0.5">{phoneNumber}</div>
            <div className="absolute top-full right-4 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-t-8 border-t-gray-900"></div>
          </div>
        )}
      </div>
    );
  }

  // Variant 2: Minimal Pill
  if (variant === "minimal-pill") {
    return (
      <div className={`fixed ${positionClasses[position]} z-50 ${className}`}>
        <button
          onClick={handleWhatsAppClick}
          className="group flex items-center gap-3 px-5 py-3 bg-white hover:bg-gray-50 text-[#25D366] rounded-full shadow-lg hover:shadow-xl border-2 border-[#25D366] transition-all duration-300 transform hover:scale-105"
          aria-label="Contact us on WhatsApp"
        >
          <WhatsAppIcon className="w-6 h-6" />
          <span className="font-semibold text-sm hidden sm:block">
            WhatsApp Us
          </span>

          {/* Pulse dot */}
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#25D366]"></span>
          </span>
        </button>
      </div>
    );
  }

  // Variant 3: Expandable
  if (variant === "expandable") {
    return (
      <div className={`fixed ${positionClasses[position]} z-50 ${className}`}>
        <div
          className="relative"
          onMouseEnter={() => setIsExpanded(true)}
          onMouseLeave={() => setIsExpanded(false)}
        >
          <button
            onClick={handleWhatsAppClick}
            className={`flex items-center gap-3 h-14 bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-500 overflow-hidden ${
              isExpanded ? "w-64 px-5" : "ps-3 w-14 justify-center"
            }`}
            aria-label="Contact us on WhatsApp"
          >
            <WhatsAppIcon className="w-6 h-6 flex-shrink-0" />

            <div
              className={`transition-all duration-500 ${
                isExpanded
                  ? "opacity-100 translate-x-0 w-auto"
                  : "opacity-0 -translate-x-4 w-0"
              }`}
            >
              <div className="font-semibold text-sm whitespace-nowrap">
                Need Help?
              </div>
              <div className="text-xs text-white/90 whitespace-nowrap">
                Click to chat now
              </div>
            </div>
          </button>

          {/* Animated dots */}
          <div className="absolute -top-1 -right-1 flex gap-1">
            <span
              className="w-2 h-2 bg-red-500 rounded-full animate-bounce"
              style={{ animationDelay: "0ms" }}
            ></span>
            <span
              className="w-2 h-2 bg-red-500 rounded-full animate-bounce"
              style={{ animationDelay: "150ms" }}
            ></span>
            <span
              className="w-2 h-2 bg-red-500 rounded-full animate-bounce"
              style={{ animationDelay: "300ms" }}
            ></span>
          </div>
        </div>
      </div>
    );
  }

  // Variant 4: Corner Badge
  if (variant === "corner-badge") {
    return (
      <div className={`fixed ${positionClasses[position]} z-50 ${className}`}>
        <div className="relative">
          {/* Main Button */}
          <button
            onClick={handleWhatsAppClick}
            className="group relative w-16 h-16 sm:w-20 sm:h-20 bg-[#25D366] hover:bg-[#128C7E] text-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:rotate-6 hover:scale-110"
            aria-label="Contact us on WhatsApp"
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <WhatsAppIcon className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            {/* Corner Ribbon */}
            <div className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-md">
              CHAT
            </div>
          </button>

          {/* Text Label Below */}
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-medium px-3 py-1 rounded-full shadow-lg whitespace-nowrap">
            Online Now
          </div>
        </div>
      </div>
    );
  }

  // Variant 5: Slide Panel
  if (variant === "slide-panel") {
    return (
      <div className={`fixed ${positionClasses[position]} z-50 ${className}`}>
        <div className="relative">
          {/* Slide-out Card */}
          <div
            className={`absolute ${
              position.includes("right") ? "right-20" : "left-20"
            } bottom-0 bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 transition-all duration-500 ${
              isExpanded
                ? "opacity-100 translate-x-0"
                : position.includes("right")
                  ? "opacity-0 translate-x-8 pointer-events-none"
                  : "opacity-0 -translate-x-8 pointer-events-none"
            }`}
            style={{ width: "280px" }}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-12 h-12 bg-gradient-to-br from-[#25D366] to-[#128C7E] rounded-full flex items-center justify-center flex-shrink-0">
                <WhatsAppIcon className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-gray-900 text-sm">
                  Chat with us!
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  We typically reply instantly
                </div>
              </div>
            </div>
            <button
              onClick={handleWhatsAppClick}
              className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white font-semibold py-2.5 px-4 rounded-lg transition-colors duration-200 text-sm"
            >
              Start Conversation
            </button>
          </div>

          {/* Toggle Button */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            onMouseEnter={() => setIsExpanded(true)}
            className="w-14 h-14 bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group"
            aria-label="Toggle WhatsApp chat"
          >
            <WhatsAppIcon className="w-7 h-7" />
            <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
          </button>
        </div>
      </div>
    );
  }

  // Variant 6: Bounce Notification
  if (variant === "bounce-notification") {
    return (
      <div className={`fixed ${positionClasses[position]} z-50 ${className}`}>
        <div className="relative animate-bounce-slow">
          {/* Chat Bubble */}
          <div className="absolute bottom-16 right-0 mb-2 bg-white rounded-2xl shadow-2xl p-3 max-w-[200px] animate-in slide-in-from-bottom-4 duration-500">
            <div className="text-xs font-semibold text-gray-900 mb-1">
              👋 Hi there!
            </div>
            <div className="text-xs text-gray-600">
              Need help? Chat with us on WhatsApp!
            </div>
            {/* Bubble tail */}
            <div className="absolute -bottom-2 right-6 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-t-8 border-t-white"></div>
          </div>

          {/* Main Button */}
          <button
            onClick={handleWhatsAppClick}
            className="relative w-16 h-16 bg-gradient-to-br from-[#25D366] via-[#25D366] to-[#128C7E] text-white rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-110 group"
            aria-label="Contact us on WhatsApp"
          >
            <WhatsAppIcon className="w-8 h-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />

            {/* Pulse rings */}
            <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-75 animate-ping"></span>
            <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-50 animate-pulse"></span>

            {/* Notification dot */}
            <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 border-2 border-white rounded-full"></span>
          </button>
        </div>
      </div>
    );
  }

  // Variant 7: Glass Modern (Default)
  return (
    <div className={`fixed ${positionClasses[position]} z-50 ${className}`}>
      <button
        onClick={handleWhatsAppClick}
        className="group relative w-16 h-16 backdrop-blur-xl bg-white/20 hover:bg-white/30 border border-white/40 text-[#25D366] rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-110 hover:rotate-3"
        aria-label="Contact us on WhatsApp"
      >
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#25D366]/20 to-[#128C7E]/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

        <div className="relative">
          <WhatsAppIcon className="w-8 h-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        </div>

        {/* Glowing effect */}
        <div className="absolute -inset-1 bg-gradient-to-r from-[#25D366] to-[#128C7E] rounded-2xl blur-lg opacity-0 group-hover:opacity-30 transition-opacity duration-300 -z-10"></div>

        {/* Online indicator */}
        <div className="absolute bottom-1 right-1 w-4 h-4 bg-[#25D366] border-2 border-white rounded-full shadow-md">
          <span className="absolute inset-0 bg-[#25D366] rounded-full animate-ping opacity-75"></span>
        </div>
      </button>

      {/* Floating label */}
      <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        Chat Now
      </div>
    </div>
  );
};

export default WhatsAppFloat;
