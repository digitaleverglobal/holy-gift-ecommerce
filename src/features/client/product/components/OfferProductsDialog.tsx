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
import { Gift, X, ExternalLink, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
      const expiryTime = Date.now() + offerWithValidity.validity * 60 * 60 * 1000;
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <Gift className="w-6 h-6 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl">
                  Congratulations! You've Earned Special Offer
                  {offers.length > 1 ? "s" : ""}
                </DialogTitle>
                {timeLeft && (
                  <DialogDescription className="flex items-center gap-2 text-orange-600 font-medium">
                    <Clock className="w-4 h-4" />
                    Offer expires in: {formatTimeLeft(timeLeft)}
                  </DialogDescription>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {offers.map((offer, offerIndex) => (
            <Card
              key={offerIndex}
              className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50"
            >
              <CardContent className="p-4">
                {/* Offer Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-purple-900 mb-1">
                      {offer.title}
                    </h3>
                    {offer.description && (
                      <p className="text-sm text-purple-700">
                        {offer.description}
                      </p>
                    )}
                  </div>
                  <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 py-1">
                    {getOfferText(offer)}
                  </Badge>
                </div>

                {/* Offer Products */}
                <div className="space-y-3">
                  <p className="text-sm font-medium text-gray-700">
                    {offer.products.length === 1
                      ? "Offer applicable on this product:"
                      : "Offer applicable on these products:"}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {offer.products.map((product) => (
                      <Link
                        key={product._id}
                        href={`/products/${product.slug}`}
                        onClick={handleClose}
                        className="block"
                      >
                        <Card className="hover:shadow-md transition-shadow border hover:border-purple-300 cursor-pointer">
                          <CardContent className="p-3">
                            <div className="flex gap-3">
                              {/* Product Image */}
                              <div className="w-16 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                                {product.images && product.images[0] ? (
                                  <img
                                    src={getFullUrl(product.images[0])}
                                    alt={product.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                    <Gift className="w-6 h-6 text-gray-400" />
                                  </div>
                                )}
                              </div>

                              {/* Product Details */}
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm mb-1 truncate">
                                  {product.title}
                                </h4>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-purple-600">
                                    {formatPrice(
                                      product.special_price || product.regular_price
                                    )}
                                  </span>
                                  {product.special_price &&
                                    product.special_price < product.regular_price && (
                                      <span className="text-xs text-gray-500 line-through">
                                        {formatPrice(product.regular_price)}
                                      </span>
                                    )}
                                </div>
                              </div>

                              {/* External Link Icon */}
                              <div className="flex items-center">
                                <ExternalLink className="w-4 h-4 text-purple-500" />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* CTA */}
                <div className="mt-4 pt-4 border-t border-purple-200">
                  <p className="text-sm text-gray-600 mb-3">
                    Click on any product above to view details and apply the offer
                    during checkout.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClose}
                      className="flex-1"
                    >
                      Close
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                      onClick={handleClose}
                    >
                      Continue Shopping
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default OfferProductsDialog;
