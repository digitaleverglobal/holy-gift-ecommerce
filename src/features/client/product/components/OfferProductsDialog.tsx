"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Gift, X, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getFullUrl } from "@/lib/uploadToCloud";
import Link from "next/link";
import { formatPrice } from "../util";

export interface OfferProduct {
  title: string;
  description?: string;
  offer_type: "percentage" | "value";
  value: number;
  validity?: number;
  products: Array<{
    _id: string;
    title: string;
    slug: string;
    images?: string[];
    regular_price: number;
    special_price?: number;
  }>;
}

interface OfferProductsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  offers: OfferProduct[];
}

// Session timeout duration (15 minutes of inactivity)
const SESSION_TIMEOUT_MS = 15 * 60 * 1000;
let lastActivityTime = Date.now();
let activityCheckInterval: NodeJS.Timeout | null = null;

export function OfferProductsDialog({
  isOpen,
  onClose,
  offers,
}: OfferProductsDialogProps) {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [expandedDescriptions, setExpandedDescriptions] = useState<Set<number>>(
    new Set(),
  );

  const toggleDescription = (index: number) => {
    setExpandedDescriptions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  useEffect(() => {
    if (!isOpen || offers.length === 0) return;

    // Set up activity tracking
    const resetActivity = () => {
      lastActivityTime = Date.now();
    };

    // Track user activity
    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((event) => {
      document.addEventListener(event, resetActivity);
    });

    // Check for inactivity every 30 seconds
    activityCheckInterval = setInterval(() => {
      const now = Date.now();
      if (now - lastActivityTime >= SESSION_TIMEOUT_MS) {
        handleClose();
      }
    }, 30000);

    // Find the first offer with validity
    const offerWithValidity = offers.find((o) => o.validity);
    if (offerWithValidity && offerWithValidity.validity) {
      const expiryTime =
        Date.now() + offerWithValidity.validity * 60 * 60 * 1000;
      setTimeLeft(expiryTime);

      const countdownInterval = setInterval(() => {
        const remaining = expiryTime - Date.now();
        if (remaining <= 0) {
          handleClose();
          clearInterval(countdownInterval);
        } else {
          setTimeLeft(remaining);
        }
      }, 1000);

      return () => {
        clearInterval(countdownInterval);
        events.forEach((event) => {
          document.removeEventListener(event, resetActivity);
        });
        if (activityCheckInterval) {
          clearInterval(activityCheckInterval);
        }
      };
    }

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, resetActivity);
      });
      if (activityCheckInterval) {
        clearInterval(activityCheckInterval);
      }
    };
  }, [isOpen, offers]);

  const handleClose = () => {
    if (activityCheckInterval) {
      clearInterval(activityCheckInterval);
    }
    onClose();
  };

  const formatTimeLeft = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }
    return `${minutes}m ${seconds}s`;
  };

  const getOfferText = (offer: OfferProduct) => {
    if (offer.offer_type === "percentage") {
      return `${offer.value}% discount`;
    } else {
      return `${formatPrice(offer.value)} off`;
    }
  };

  if (offers.length === 0) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] max-w-lg max-h-[80vh] sm:max-h-[85vh] overflow-y-auto p-3 sm:p-6">
        <DialogHeader className="pb-2 sm:pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-base sm:text-lg leading-tight">
                  🎉 Special Offer{offers.length > 1 ? "s" : ""} Earned!
                </DialogTitle>
                {timeLeft && (
                  <DialogDescription className="flex items-center gap-1 text-orange-600 font-medium text-xs sm:text-sm mt-0.5">
                    <Clock className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    <span className="truncate">
                      Expires: {formatTimeLeft(timeLeft)}
                    </span>
                  </DialogDescription>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="shrink-0 h-7 w-7 sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-3 mt-2 sm:mt-3">
          {offers.map((offer, offerIndex) => (
            <div
              key={offerIndex}
              className="border border-purple-200 rounded-lg bg-gradient-to-br from-purple-50 to-pink-50 p-2.5 sm:p-3"
            >
              {/* Offer Header - Compact */}
              <div className="flex items-start justify-between gap-2 mb-2 sm:mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm sm:text-base text-purple-900 leading-tight line-clamp-2">
                    {offer.title}
                  </h3>
                  {offer.description && (
                    <div className="mt-0.5">
                      <p
                        className={`text-[11px] sm:text-xs text-purple-700 ${expandedDescriptions.has(offerIndex) ? "" : "line-clamp-1"}`}
                      >
                        {offer.description}
                      </p>
                      {offer.description.length > 50 && (
                        <button
                          onClick={() => toggleDescription(offerIndex)}
                          className="text-[10px] sm:text-xs text-purple-500 hover:text-purple-700 font-medium mt-0.5"
                        >
                          {expandedDescriptions.has(offerIndex)
                            ? "Show less"
                            : "See more"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-2 py-0.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  {getOfferText(offer)}
                </Badge>
              </div>

              {/* Offer Products - Compact list */}
              <div className="space-y-1.5 sm:space-y-2">
                <p className="text-xs sm:text-sm font-medium text-gray-600">
                  Apply on:
                </p>
                <div className="space-y-1.5">
                  {offer.products.slice(0, 3).map((product) => (
                    <div
                      key={product._id}
                      className="flex items-center gap-2 p-1.5 sm:p-2 bg-white rounded-md border border-transparent hover:border-purple-300 hover:shadow-sm transition-all"
                    >
                      {/* Product Image - Smaller */}
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={handleClose}
                        className="flex-shrink-0"
                      >
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded overflow-hidden hover:opacity-80 transition-opacity">
                          {product.images && product.images[0] ? (
                            <img
                              src={getFullUrl(product.images[0])}
                              alt={product.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-200">
                              <Gift className="w-4 h-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                      </Link>

                      {/* Product Details - Compact */}
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={handleClose}
                        >
                          <h4 className="font-medium text-xs sm:text-sm leading-tight line-clamp-1 hover:text-purple-600 transition-colors">
                            {product.title}
                          </h4>
                        </Link>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs sm:text-sm font-semibold text-purple-600">
                            {formatPrice(
                              product.special_price || product.regular_price,
                            )}
                          </span>
                          {product.special_price &&
                            product.special_price < product.regular_price && (
                              <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                                {formatPrice(product.regular_price)}
                              </span>
                            )}
                        </div>
                      </div>

                      {/* Order Now Button */}
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={handleClose}
                      >
                        <Button
                          size="sm"
                          className="h-7 px-2 sm:h-8 sm:px-3 text-xs bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 flex-shrink-0"
                        >
                          Order Now
                        </Button>
                      </Link>
                    </div>
                  ))}
                  {offer.products.length > 3 && (
                    <p className="text-xs text-purple-600 text-center py-1">
                      +{offer.products.length - 3} more product
                      {offer.products.length - 3 > 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA - Compact footer */}
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs text-gray-500 mb-2 text-center hidden sm:block">
            Click any product to apply offer at checkout
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClose}
              className="flex-1 h-8 sm:h-9 text-xs sm:text-sm"
            >
              Close
            </Button>
            <Button
              size="sm"
              className="flex-1 h-8 sm:h-9 text-xs sm:text-sm bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              onClick={handleClose}
            >
              Continue Shopping
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default OfferProductsDialog;
