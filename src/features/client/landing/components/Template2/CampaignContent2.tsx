"use client";

import { motion } from "framer-motion";
import { Clock, ShoppingCart } from "lucide-react";
import { useState, useEffect } from "react";
import { type HomeCampaign } from "@/lib/api/home-campaigns";
import Image from "next/image";
import Link from "next/link";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useRouter } from "next/navigation";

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
        className={`bg-gray-100 flex items-center justify-center ${className}`}
      >
        Invalid Video
      </div>
    );
  }

  return (
    <iframe
      src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`}
      title={title}
      className={className}
      frameBorder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      loading="lazy"
    />
  );
}

interface Props {
  campaigns: HomeCampaign[];
}

export default function CampaignContent2({ campaigns }: Props) {
  if (!campaigns || campaigns.length === 0) return null;

  return (
    <section className="py-6 border-b border-gray-300">
      <div className=" mx-auto px-4">
        <div className="space-y-8">
          {campaigns.map((campaign, index) => (
            <CampaignCard key={campaign._id || index} campaign={campaign} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CampaignCard({ campaign }: { campaign: HomeCampaign }) {
  const [timeLeft, setTimeLeft] = useState<string>("--:--:--");
  const router = useRouter();
  useEffect(() => {
    const updateTimer = () => {
      if (!campaign?.ending_date) return;

      const endDate = new Date(campaign.ending_date).getTime();
      const now = new Date().getTime();
      const difference = endDate - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);

        if (days > 0) {
          setTimeLeft(
            `${days}d ${String(hours).padStart(2, "0")}:${String(
              minutes
            ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
          );
        } else {
          setTimeLeft(
            `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
              2,
              "0"
            )}:${String(seconds).padStart(2, "0")}`
          );
        }
      } else {
        setTimeLeft("EXPIRED");
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000); // Update every second
    return () => clearInterval(interval);
  }, [campaign]);

  // Calculate the best discount from all products
  const bestDiscount =
    campaign.products?.reduce((maxDiscount, product) => {
      if (product?.variant_price?.regular && product?.variant_price?.special) {
        const discount = Math.round(
          ((product.variant_price.regular - product.variant_price.special) /
            product.variant_price.regular) *
            100
        );
        return Math.max(maxDiscount, discount);
      }
      return maxDiscount;
    }, 0) || 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="grid grid-cols-1 md:grid-cols-5 gap-6 items-center bg-white rounded-lg p-6 shadow-sm border border-gray-300"
    >
      {/* Left: Campaign Image */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="md:col-span-2 relative"
      >
        <div className="relative rounded-lg overflow-hidden shadow-md bg-gray-100">
          {campaign.cover_content_type === "youtube" &&
          campaign.cover_youtube_urls?.[0] ? (
            // Render YouTube video
            <div className="relative w-full h-60 md:h-72">
              {(() => {
                const videoId = getYouTubeVideoId(
                  campaign.cover_youtube_urls[0]
                );
                return videoId ? (
                  <YouTubeEmbed
                    videoId={videoId}
                    title={campaign.titles?.[0] || "Campaign Video"}
                    className="w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                    <span className="text-gray-600">Invalid Video URL</span>
                  </div>
                );
              })()}
            </div>
          ) : (
            // Render image (default)
            <Image
              src={getFullUrl(campaign.cover_images?.[0])}
              alt={campaign.titles?.[0] || "Campaign"}
              className="w-full h-60 md:h-72 object-cover"
              width={500}
              height={300}
            />
          )}

          {bestDiscount > 0 && (
            <div className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg">
              <div className="text-center">
                <p className="text-lg font-bold leading-none">
                  {bestDiscount}%
                </p>
                <p className="text-[9px] font-bold">OFF</p>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Middle: Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="md:col-span-3 flex flex-col gap-3"
      >
        <div>
          {/* <h3 className="text-base md:text-lg font-bold text-gray-800 leading-snug line-clamp-2">
            {campaign.titles?.[0] || "Special Campaign"}
          </h3> */}
          <div
            className="text-base md:text-lg font-bold text-gray-800 leading-snug line-clamp-2"
            dangerouslySetInnerHTML={{ __html: campaign.titles?.[0] }}
          />
          {/* <p className="text-xs md:text-sm text-gray-600 mt-2 line-clamp-2 leading-relaxed">
            {campaign.titles?.[1] || "Limited time offer"}
          </p> */}
          <div
            className="text-xs md:text-sm text-gray-600 mt-2 line-clamp-2 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: campaign.titles?.[1] }}
          />
        </div>

        {/* Products Display */}
        {campaign.products && campaign.products.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-gray-600 font-medium">
              {campaign.products.length > 1
                ? `${campaign.products.length} Products Available`
                : "Featured Product"}
            </p>
            <div className="grid  md:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
              {campaign.products.map((product, index) => (
                <div
                  key={product.variant_id || index}
                  className="flex items-center gap-3 bg-gray-100 p-2.5 rounded-lg"
                >
                  <img
                    src={getFullUrl(product.product.images?.[0])}
                    alt="product"
                    className="w-10 h-10 object-cover rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">
                      {product.product.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm font-bold text-amber-400">
                        ৳
                        {product.variant_price?.special ||
                          product.product.price?.special ||
                          0}
                      </span>
                      {(product.variant_price?.regular ||
                        product.product.price?.regular) && (
                        <span className="text-xs text-gray-500 line-through">
                          ৳
                          {product.variant_price?.regular ||
                            product.product.price?.regular ||
                            0}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs md:text-sm pt-1">
          <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
          <span className="text-gray-600 font-medium">Ends in:</span>
          <span className="font-bold text-gray-800 font-mono text-xs md:text-sm">
            {timeLeft}
          </span>
        </div>
        {/* Right: CTA */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className=" flex  gap-2"
        >
          {(() => {
            const firstProduct = campaign.products?.[0];
            if (!firstProduct) return null;

            // Buy Now always opens the campaign landing page, matching the
            // admin panel's preview/copy URL (/campaign/{slug}).
            const productUrl = campaign.slug
              ? `/campaign/${campaign.slug}`
              : firstProduct.product.is_campaigned_product
                ? `/product/${firstProduct.product.slug}`
                : `/products/${firstProduct.product.slug}`;

            return (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href={productUrl}
                  className="w-fit bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold py-2.5 px-4 rounded-lg shadow-md transition-all text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Buy Now
                </Link>
              </motion.div>
            );
          })()}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
