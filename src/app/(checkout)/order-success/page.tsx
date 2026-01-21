"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Package, Home, Loader2 } from "lucide-react";
import Link from "next/link";

export default function OrderSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams ? searchParams.get("orderId") : null;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading state
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-emerald-600 mx-auto mb-4" />
          <p className="text-gray-600">Processing your order...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto mb-4 w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900">
            Order Placed Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <p className="text-gray-600">
              Thank you for your order. We've received your order and will
              process it shortly.
            </p>
            {orderId && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500 mb-1">Order ID</p>
                <p className="font-mono font-semibold text-gray-900">
                  {orderId}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <Button
              className="w-full bg-gradient-to-br from-emerald-600 via-emerald-400 to-emerald-600 text-white"
              size="lg"
              asChild
            >
              <Link href="/">
                <Home className="w-5 h-5 mr-2" />
                Continue Shopping
              </Link>
            </Button>
            {orderId && (
              <Button variant="outline" className="w-full" size="lg" asChild>
                <Link href={`/track-order?orderId=${orderId}`}>
                  <Package className="w-5 h-5 mr-2" />
                  Track Order
                </Link>
              </Button>
            )}
          </div>

          <div className="text-center text-sm text-gray-500">
            <p>
              You will receive a confirmation message shortly with your order
              details.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
