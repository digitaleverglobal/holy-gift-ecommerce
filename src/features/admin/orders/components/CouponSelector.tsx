"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  Search,
  Tag,
  X,
  CheckCircle,
  Percent,
  DollarSign,
  Calendar,
  AlertCircle,
  Package,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { getCoupons, Coupon } from "../../coupons/lib/api/couponServices";

interface CouponSelectorProps {
  selectedCoupon: Coupon | null;
  onCouponSelect: (coupon: Coupon | null) => void;
  subtotal: number;
}

export function CouponSelector({
  selectedCoupon,
  onCouponSelect,
  subtotal,
}: CouponSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");

  // Load available coupons
  useEffect(() => {
    if (isOpen) {
      loadCoupons();
    }
  }, [isOpen]);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      const response = await getCoupons({
        status: "active",
        limit: 50,
      });

      if (response.success) {
        const activeCoupons = response.data.coupons.filter((coupon) => {
          const now = new Date();
          const expiryDate = new Date(coupon.expiry_date);
          return (
            coupon.status === "active" &&
            expiryDate > now &&
            coupon.used_count < coupon.maximum_use
          );
        });
        setCoupons(activeCoupons);
      }
    } catch (error) {
      console.error("Error loading coupons:", error);
      toast.error("Failed to load coupons");
    } finally {
      setLoading(false);
    }
  };

  // Filter coupons based on search
  const filteredCoupons = useMemo(() => {
    return coupons.filter(
      (coupon) =>
        coupon.coupon_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (coupon.description &&
          coupon.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [coupons, searchTerm]);

  // Check if coupon is applicable
  const isCouponApplicable = (coupon: Coupon) => {
    const now = new Date();
    const expiryDate = new Date(coupon.expiry_date);
    const minimumPurchase = (coupon as any).minimum_purchase || 0;

    return (
      coupon.status === "active" &&
      expiryDate > now &&
      coupon.used_count < coupon.maximum_use &&
      subtotal >= minimumPurchase
    );
  };

  // Calculate discount amount
  const calculateDiscountAmount = (coupon: Coupon) => {
    if (coupon.discount_type === "percentage") {
      return Math.min(subtotal * (coupon.coupon_amount / 100), subtotal);
    } else {
      return Math.min(coupon.coupon_amount, subtotal);
    }
  };

  const handleCouponSelect = (coupon: Coupon) => {
    if (isCouponApplicable(coupon)) {
      onCouponSelect(coupon);
      setIsOpen(false);
      toast.success(`Coupon "${coupon.coupon_code}" applied successfully!`);
    } else {
      toast.error("This coupon is not applicable");
    }
  };

  const handleRemoveCoupon = () => {
    onCouponSelect(null);
    toast.info("Coupon removed");
  };

  return (
    <div className="space-y-3">
      {/* Selected Coupon Display */}
      {selectedCoupon ? (
        <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="font-medium text-green-800">
                {selectedCoupon.coupon_code}
              </span>
              <Badge variant="secondary" className="text-xs">
                {selectedCoupon.discount_type === "percentage" ? (
                  <>
                    <Percent className="h-3 w-3 mr-1" />
                    {selectedCoupon.coupon_amount}% off
                  </>
                ) : (
                  <>
                    <DollarSign className="h-3 w-3 mr-1" />৳
                    {selectedCoupon.coupon_amount} off
                  </>
                )}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-green-600">
                -৳{calculateDiscountAmount(selectedCoupon).toFixed(2)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRemoveCoupon}
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {selectedCoupon.description && (
            <p className="text-xs text-green-700 mt-1">
              {selectedCoupon.description}
            </p>
          )}
        </div>
      ) : (
        /* Coupon Selection Button */
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" className="w-full">
              <Tag className="h-4 w-4 mr-2" />
              Apply Coupon
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                Select Coupon
              </DialogTitle>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col space-y-4">
              {/* Search and Filter */}
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search coupons..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className=" pl-10 
    focus-visible:ring-0 
    focus-visible:ring-transparent
   
    focus-visible:outline-none
    focus:ring-0
    focus:border-1
    focus:outline-none
   
    "
                  />
                </div>
              </div>

              {/* Coupons List */}
              <div className="flex-1 overflow-auto space-y-2 pr-2">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                    <p className="text-sm text-gray-500 mt-2">
                      Loading coupons...
                    </p>
                  </div>
                ) : filteredCoupons.length === 0 ? (
                  <div className="text-center py-8">
                    <Tag className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500">No active coupons available</p>
                  </div>
                ) : (
                  filteredCoupons.map((coupon) => {
                    const discountAmount = calculateDiscountAmount(coupon);
                    const isApplicable = isCouponApplicable(coupon);
                    const expiryDate = new Date(coupon.expiry_date);
                    const isExpiringSoon =
                      expiryDate.getTime() - Date.now() <
                      7 * 24 * 60 * 60 * 1000; // 7 days

                    return (
                      <Card
                        key={coupon._id}
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          !isApplicable
                            ? "opacity-60 bg-gray-50"
                            : "hover:border-primary"
                        }`}
                        onClick={() =>
                          isApplicable && handleCouponSelect(coupon)
                        }
                      >
                        <CardContent className="px-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-bold text-lg text-primary">
                                  {coupon.coupon_code}
                                </span>
                                <Badge
                                  variant={
                                    coupon.discount_type === "percentage"
                                      ? "default"
                                      : "secondary"
                                  }
                                  className="text-xs"
                                >
                                  {coupon.discount_type === "percentage" ? (
                                    <>
                                      <Percent className="h-3 w-3 mr-1" />
                                      {coupon.coupon_amount}% OFF
                                    </>
                                  ) : (
                                    <>
                                      <DollarSign className="h-3 w-3 mr-1" />৳
                                      {coupon.coupon_amount} OFF
                                    </>
                                  )}
                                </Badge>
                                {isExpiringSoon && (
                                  <Badge
                                    variant="destructive"
                                    className="text-xs"
                                  >
                                    <AlertCircle className="h-3 w-3 mr-1" />
                                    Expiring Soon
                                  </Badge>
                                )}
                              </div>

                              {coupon.description && (
                                <p className="text-sm text-gray-600 mb-2">
                                  {coupon.description}
                                </p>
                              )}

                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  Expires:{" "}
                                  {new Date(
                                    coupon.expiry_date
                                  ).toLocaleDateString()}
                                </span>
                                <span>
                                  Uses: {coupon.used_count}/{coupon.maximum_use}
                                </span>
                              </div>

                              {/* Minimum Purchase Requirement */}
                              {(coupon as any).minimum_purchase > 0 && (
                                <div className="mt-2">
                                  <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                                    Min purchase: ৳{(coupon as any).minimum_purchase}
                                  </Badge>
                                </div>
                              )}

                              {/* Applicability Badge */}
                              {coupon.applicable_type && coupon.applicable_type !== "all" && (
                                <div className="mt-2">
                                  {coupon.applicable_type === "products" ? (
                                    <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                                      <Package className="h-3 w-3 mr-1" />
                                      {coupon.applicable_products?.length || 0} products
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                      <ShoppingBag className="h-3 w-3 mr-1" />
                                      {coupon.applicable_categories?.length || 0} categories
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="text-right">
                              <div className="text-lg font-bold text-green-600">
                                -৳{discountAmount.toFixed(2)}
                              </div>
                              <div className="text-xs text-gray-500">
                                You save
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
