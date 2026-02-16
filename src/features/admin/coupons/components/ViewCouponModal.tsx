"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Percent,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Copy,
  Check,
  TrendingUp,
  Package,
  ShoppingBag,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Coupon } from "../lib/api/couponServices";

interface ViewCouponDialogProps {
  coupon: Coupon | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewCouponDialog({
  coupon,
  open,
  onOpenChange,
}: ViewCouponDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!coupon) return null;

  const isCouponExpired = (expiryDate: string) => {
    return new Date(expiryDate) < new Date();
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (isCouponExpired(coupon.expiry_date)) return "expired";
    if (coupon.maximum_use <= coupon.used_count) return "exhausted";
    return "active";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "expired":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "exhausted":
        return <AlertCircle className="h-5 w-5 text-orange-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            Active
          </Badge>
        );
      case "expired":
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            Expired
          </Badge>
        );
      case "exhausted":
        return (
          <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100">
            Exhausted
          </Badge>
        );
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const handleCopyCouponCode = async () => {
    try {
      await navigator.clipboard.writeText(coupon.coupon_code);
      setCopied(true);
      toast.success("Coupon code copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error("Failed to copy coupon code");
    }
  };

  const status = getCouponStatus(coupon);
  const usagePercentage = (coupon.used_count / coupon.maximum_use) * 100;
  const remainingUses = coupon.maximum_use - coupon.used_count;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg">
              <Percent className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="font-mono text-xl text-purple-600 cursor-pointer hover:text-purple-800 transition-colors"
                  onClick={handleCopyCouponCode}
                  title="Click to copy coupon code"
                >
                  {coupon.coupon_code}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyCouponCode}
                  className="h-6 w-6 p-0"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <div className="flex items-center gap-2 mt-1">
                {getStatusIcon(status)}
                {getStatusBadge(status)}
              </div>
            </div>
          </DialogTitle>
          <DialogDescription>
            Coupon details and usage information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed">
                {coupon.description}
              </p>
            </CardContent>
          </Card>

          {/* Discount Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShoppingBag className="h-5 w-5" />
                Applicability
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  {coupon.applicable_type === "all" ? (
                    <>
                      <Badge variant="outline" className="bg-gray-100">
                        All Products
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        This coupon applies to all products in the store
                      </span>
                    </>
                  ) : coupon.applicable_type === "products" ? (
                    <>
                      <Package className="h-4 w-4 text-purple-600" />
                      <span className="text-sm font-medium">
                        {(coupon.applicable_products?.length || 0)} product{((coupon.applicable_products?.length || 0) !== 1) ? "s" : ""} selected
                      </span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">
                        {(coupon.applicable_categories?.length || 0)} categor{(coupon.applicable_categories?.length || 0) === 1 ? "y" : "ies"} selected
                      </span>
                    </>
                  )}
                </div>

                {coupon.applicable_type === "products" && (coupon.applicable_products?.length || 0) > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {coupon.applicable_products.map((product: any) => (
                      <Badge key={typeof product === "string" ? product : product._id} variant="secondary" className="bg-purple-100 text-purple-800">
                        {typeof product === "string" ? product : product.title}
                      </Badge>
                    ))}
                  </div>
                )}

                {coupon.applicable_type === "categories" && (coupon.applicable_categories?.length || 0) > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {coupon.applicable_categories.map((category: any) => (
                      <Badge key={typeof category === "string" ? category : category._id} variant="secondary" className="bg-blue-100 text-blue-800">
                        {typeof category === "string" ? category : category.title}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Discount Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Purchase Requirements</CardTitle>
            </CardHeader>
            <CardContent>
              {(coupon as any).minimum_purchase ? (
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-purple-600" />
                  <span className="text-sm text-muted-foreground">
                    Minimum purchase required:
                  </span>
                  <span className="text-lg font-bold text-purple-600">
                    ${(coupon as any).minimum_purchase}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-muted-foreground">
                    No minimum purchase requirement
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Discount Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Discount Value
                </CardTitle>
                {coupon.discount_type === "percentage" ? (
                  <Percent className="h-4 w-4 text-blue-500" />
                ) : (
                  <DollarSign className="h-4 w-4 text-blue-500" />
                )}
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {coupon.discount_type === "percentage"
                    ? `${coupon.coupon_amount}%`
                    : `$${coupon.coupon_amount}`}
                </div>
                <p className="text-xs text-muted-foreground">
                  {coupon.discount_type === "percentage"
                    ? "Percentage Discount"
                    : "Fixed Amount Discount"}
                </p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Usage Statistics
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {coupon.used_count} / {coupon.maximum_use}
                </div>
                <p className="text-xs text-muted-foreground">
                  {remainingUses} uses remaining
                </p>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Date Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Date Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Created Date</span>
                  </div>
                  <p className="text-lg font-semibold">
                    {format(new Date(coupon.created_at), "PPP")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(coupon.created_at), "p")}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Expiry Date</span>
                  </div>
                  <p
                    className={`text-lg font-semibold ${
                      isCouponExpired(coupon.expiry_date)
                        ? "text-red-600"
                        : "text-green-600"
                    }`}
                  >
                    {format(new Date(coupon.expiry_date), "PPP")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(coupon.expiry_date), "p")}
                  </p>
                </div>
              </div>

              <Separator />

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Last Updated</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(coupon.updated_at), "PPP p")}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Status Summary */}
          <Card
            className={`border-l-4 ${
              status === "active"
                ? "border-l-green-500"
                : status === "expired"
                ? "border-l-red-500"
                : "border-l-orange-500"
            }`}
          >
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                {getStatusIcon(status)}
                Coupon Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  {getStatusBadge(status)}
                  <p className="text-sm text-muted-foreground mt-2">
                    {status === "active" &&
                      "This coupon is currently active and can be used"}
                    {status === "expired" &&
                      "This coupon has expired and cannot be used"}
                    {status === "exhausted" &&
                      "This coupon has reached its maximum usage limit"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
