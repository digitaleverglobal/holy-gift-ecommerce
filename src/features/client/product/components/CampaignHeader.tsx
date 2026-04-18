"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import {
  ProductCampaign,
  trackCampaignView,
} from "@/lib/api/product-campaigns";
import { CountdownTimer } from "@/components/CountdownTimer/CountdownTimer";

// Import Swiper React components and modules
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";

// Utility function to extract YouTube video ID from URL
function getYouTubeVideoId(url: string): string | null {
  const regex =
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

// Custom styles for Bengali fonts and Swiper customization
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

  /* Swiper Navigation Buttons Styling */
  .gallery-section-swiper .swiper-button-next,
  .gallery-section-swiper .swiper-button-prev {
    background: rgba(255, 255, 255, 0.9);
    width: 40px;
    height: 40px;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    transition: all 0.3s ease;
  }

  .gallery-section-swiper .swiper-button-next:hover,
  .gallery-section-swiper .swiper-button-prev:hover {
    background: rgba(255, 255, 255, 1);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }

  .gallery-section-swiper .swiper-button-next::after,
  .gallery-section-swiper .swiper-button-prev::after {
    font-size: 16px;
    color: #333;
    font-weight: bold;
  }

  /* Hide navigation on small screens */
  @media (max-width: 640px) {
    .gallery-section-swiper .swiper-button-next,
    .gallery-section-swiper .swiper-button-prev {
      width: 32px;
      height: 32px;
    }
    
    .gallery-section-swiper .swiper-button-next::after,
    .gallery-section-swiper .swiper-button-prev::after {
      font-size: 14px;
    }
  }

  /* Pagination Styling */
  .gallery-section-swiper .swiper-pagination-bullet {
    background: #333;
    opacity: 0.5;
    width: 8px;
    height: 8px;
  }

  .gallery-section-swiper .swiper-pagination-bullet-active {
    opacity: 1;
    background: #10b981;
  }

  /* Swiper container padding for navigation buttons */
  .campaign-gallery-slider {
    padding: 0 10px;
  }

  .gallery-section-swiper {
    padding-bottom: 40px;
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
    <div className={`space-y-4 ${className}`}>
      {/* Campaign Titles - Display all titles one by one */}
      <div className="text-center space-y-3 sm:space-y-4">
        {campaign.titles && campaign.titles.length > 0 ? (
          campaign.titles.map((title, index) => (
            <div key={index} className="space-y-3">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                className={`
                  ${getFontClass(title, "title")}
                  ${
                    index === 0
                      ? "text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-bold text-[#333333] bg-gradient-to-br from-yellow-100/20 to-yellow-100 px-3 sm:px-4 py-2 sm:py-3 rounded-lg mx-2"
                      : "text-sm sm:text-base md:text-lg lg:text-xl font-semibold text-[#333333] bg-gradient-to-b from-violet-100/70 to-violet-100/50 px-2 sm:px-3 py-1 sm:py-2 rounded-md mx-1"
                  }
                  leading-relaxed break-words hyphens-auto
                `}
                style={{
                  lineHeight: isBengaliText(title) ? "1.6" : "1.4",
                  wordBreak: "break-word",
                }}
              >
                {/* {title} */}
                <div
                  className={`
                  ${getFontClass(title, "title")}
                  ${
                    index === 0
                      ? "text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-bold text-[#333333] bg-yellow-100/50 px-3 sm:px-4 py-2 sm:py-3 rounded-lg mx-2"
                      : "text-sm sm:text-base md:text-lg lg:text-xl font-semibold text-[#333333] bg-violet-100/50 px-2 sm:px-3 py-1 sm:py-2 rounded-md mx-1"
                  }
                  leading-relaxed break-words hyphens-auto
                `}
                  dangerouslySetInnerHTML={{ __html: title }}
                />
              </motion.h1>
            </div>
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

        {/* Order Now Button for each title */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 1 * 0.2 + 0.3 }}
          className="flex justify-center"
        >
          <button
            className="bg-gradient-to-tl from-green-400 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white cursor-pointer font-semibold px-6 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
            onClick={() => {
              // Scroll to order form
              const orderSection =
                document.getElementById("order-form-section");
              orderSection?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            🛒 অর্ডার করুন
          </button>
        </motion.div>
      </div>

      {/* Cover Content - Images or YouTube Videos */}
      {((campaign.cover_content_type === "images" &&
        campaign.cover_images &&
        campaign.cover_images.length > 0) ||
        (campaign.cover_content_type === "youtube" &&
          campaign.cover_youtube_urls &&
          campaign.cover_youtube_urls.length > 0) ||
        (!campaign.cover_content_type &&
          campaign.cover_images &&
          campaign.cover_images.length > 0)) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="space-y-3"
        >
          <div
            className={`grid gap-3 sm:gap-3 ${
              campaign.cover_content_type === "youtube" &&
              campaign.cover_youtube_urls
                ? campaign.cover_youtube_urls.length > 1
                  ? "grid-cols-1 sm:grid-cols-2"
                  : "grid-cols-1  "
                : campaign.cover_images.length > 1
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1"
            }`}
          >
            {campaign.cover_content_type === "youtube" &&
            campaign.cover_youtube_urls
              ? // Render YouTube videos
                campaign.cover_youtube_urls.map((videoUrl, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="relative aspect-video overflow-hidden rounded-lg"
                  >
                    <iframe
                      src={`https://www.youtube.com/embed/${getYouTubeVideoId(
                        videoUrl
                      )}`}
                      title={`Campaign Video ${index + 1}`}
                      className="w-full h-full"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </motion.div>
                ))
              : // Render images (default)
                campaign.cover_images.map((image, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="relative aspect-video overflow-hidden rounded-lg"
                  >
                    <Image
                      src={getFullUrl(image) || "/placeholder-image.png"}
                      alt={`Cover Image ${index + 1}`}
                      className="w-full h-full object-contain transition-transform duration-300"
                      layout="fill"
                      objectFit="contain"
                    />
                  </motion.div>
                ))}
          </div>
        </motion.div>
      )}

      {/* Gallery Sections - New Structure */}
      {campaign.gallery_sections && campaign.gallery_sections.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="space-y-4"
        >
          {campaign.gallery_sections.map((section, sectionIndex) => (
            <motion.div
              key={section._id || sectionIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: sectionIndex * 0.2 }}
              className="space-y-4"
            >
              {/* Order Button - Top Position */}
              {(section as any).button_enabled &&
                (section as any).button_position === "top" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.2 }}
                    className="flex justify-center"
                  >
                    <button
                      className="bg-gradient-to-tl from-green-300 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white cursor-pointer font-semibold px-6 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                      onClick={() => {
                        const orderSection =
                          document.getElementById("order-form-section");
                        orderSection?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      {section.button_text || "🛒 অর্ডার করুন"}
                    </button>
                  </motion.div>
                )}

              {/* Section Additional Titles */}
              {section.titles && section.titles.length > 0 && (
                <div className="flex flex-col flex-wrap justify-center items-center gap-2">
                  {section.titles.map((title, titleIndex) => (
                    <motion.div
                      key={titleIndex}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: titleIndex * 0.05 }}
                      className={`bg-gradient-to-br from-blue-50 to-white border border-blue-200 rounded-lg px-3 py-2 ${getFontClass(
                        title,
                        "description"
                      )}`}
                    >
                      <span
                        dangerouslySetInnerHTML={{ __html: title }}
                        // className="text-blue-800 font-medium text-sm"
                      />
                      {/* {title}
                      </span> */}
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Section Images - Grid or Swiper based on count */}
              {section.images && section.images.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: sectionIndex * 0.1 }}
                  className={
                    section.images.length <= 4 ? "" : "campaign-gallery-slider"
                  }
                >
                  {section.images.length <= 4 ? (
                    // Grid layout for 1-4 images
                    <div
                      className={`grid gap-3 sm:gap-4 ${
                        section.images.length === 1
                          ? "grid-cols-1"
                          : section.images.length === 2
                          ? "grid-cols-2"
                          : section.images.length === 3
                          ? "grid-cols-1 sm:grid-cols-3"
                          : "grid-cols-2 sm:grid-cols-4"
                      }`}
                    >
                      {section.images.map((image, imageIndex) => (
                        <motion.div
                          key={imageIndex}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{
                            duration: 0.5,
                            delay: imageIndex * 0.05,
                          }}
                          className={`relative overflow-hidden rounded-lg shadow-md group cursor-pointer ${
                            section.images.length === 1
                              ? "h-fit"
                              : "aspect-square"
                          }`}
                        >
                          <img
                            src={getFullUrl(image) || "/placeholder-image.png"}
                            alt={`${section.title} - Image ${imageIndex + 1}`}
                            className={`w-full h-full transition-transform duration-300 ${
                              section.images.length === 1
                                ? "object-contain"
                                : "object-cover"
                            }`}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300"></div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    // Swiper slider for more than 4 images
                    <Swiper
                      modules={[Autoplay, Navigation, Pagination]}
                      spaceBetween={12}
                      slidesPerView={2}
                      navigation
                      pagination={{ clickable: true }}
                      autoplay={{
                        delay: 3000,
                        disableOnInteraction: false,
                        pauseOnMouseEnter: true,
                      }}
                      loop={section.images.length > 1}
                      breakpoints={{
                        640: {
                          slidesPerView: 2,
                          spaceBetween: 12,
                        },
                        768: {
                          slidesPerView: 3,
                          spaceBetween: 16,
                        },
                        1024: {
                          slidesPerView: 4,
                          spaceBetween: 16,
                        },
                        1280: {
                          slidesPerView: 4,
                          spaceBetween: 20,
                        },
                      }}
                      className="gallery-section-swiper"
                    >
                      {section.images.map((image, imageIndex) => (
                        <SwiperSlide key={imageIndex}>
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{
                              duration: 0.5,
                              delay: imageIndex * 0.05,
                            }}
                            className="relative aspect-square overflow-hidden rounded-lg shadow-md group cursor-pointer"
                          >
                            <img
                              src={
                                getFullUrl(image) || "/placeholder-image.png"
                              }
                              alt={`${section.title} - Image ${imageIndex + 1}`}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300"></div>
                          </motion.div>
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  )}
                </motion.div>
              )}

              {/* Order Button - Bottom Position */}
              {(section as any).button_enabled &&
                (section as any).button_position === "bottom" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.2 }}
                    className="flex justify-center"
                  >
                    <button
                      className="bg-gradient-to-tl from-green-300 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white cursor-pointer font-semibold px-6 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                      onClick={() => {
                        const orderSection =
                          document.getElementById("order-form-section");
                        orderSection?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      {section.button_text || "🛒 অর্ডার করুন"}
                    </button>
                  </motion.div>
                )}
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Fallback: Legacy Gallery Image Titles */}
      {!campaign.gallery_sections &&
        campaign.gallery_image_titles &&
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

      {/* Fallback: Legacy Gallery Images - Swiper Slider */}
      {!campaign.gallery_sections &&
        campaign.gallery_images &&
        campaign.gallery_images.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="space-y-4"
          >
            <Swiper
              modules={[Autoplay, Navigation, Pagination]}
              spaceBetween={12}
              slidesPerView={2}
              navigation
              pagination={{ clickable: true }}
              autoplay={{
                delay: 3000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }}
              loop={campaign.gallery_images.length > 1}
              breakpoints={{
                640: {
                  slidesPerView: 2,
                  spaceBetween: 12,
                },
                768: {
                  slidesPerView: 3,
                  spaceBetween: 16,
                },
                1024: {
                  slidesPerView: 4,
                  spaceBetween: 16,
                },
                1280: {
                  slidesPerView: 4,
                  spaceBetween: 20,
                },
              }}
              className="gallery-section-swiper"
            >
              {campaign.gallery_images.map((image, index) => (
                <SwiperSlide key={index}>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: index * 0.05 }}
                    className="relative aspect-square overflow-hidden rounded-lg shadow-md group cursor-pointer"
                  >
                    <img
                      src={getFullUrl(image) || "/placeholder-image.png"}
                      alt={`Gallery Image ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300"></div>
                  </motion.div>
                </SwiperSlide>
              ))}
            </Swiper>
          </motion.div>
        )}

      {/* Campaign Product Pricing - Show if selectedProduct is available */}
      {selectedProduct && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="text-center py-0"
        >
          <div className="bg-gradient-to-r from-rose-50 to-emerald-50 border border-green-200 rounded-xl p-6 max-w-md mx-auto ">
            <div className="space-y-3">
              {/* Previous Price with line through */}
              {selectedProduct.variant_price?.special &&
                selectedProduct.variant_price?.special <
                  selectedProduct.variant_price?.regular && (
                  <div className="text-xl font-bold text-gray-700">
                    পূর্বের মূল্য{" "}
                    <span className="line-through font-semibold">
                      ৳{selectedProduct.variant_price?.regular} টাকা
                    </span>
                  </div>
                )}

              {/* Offer Price */}
              <div className="text-xl font-bold text-green-600">
                অফার মূল্য-{" "}
                <span className="text-2xl">
                  ৳
                  {selectedProduct.variant_price?.special ||
                    selectedProduct.variant_price?.regular}{" "}
                  টাকা
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Countdown Timer - After All Gallery Sections */}
      {(campaign as any).countdown_duration && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.7 }}
          className="max-w-2xl mx-auto"
        >
          <CountdownTimer duration={(campaign as any).countdown_duration} />
        </motion.div>
      )}
    </div>
  );
}
