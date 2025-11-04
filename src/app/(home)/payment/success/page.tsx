import { CheckCircle, Package, Truck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function SuccessPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8 text-center">
        {/* Success Icon with Animation */}
        <div className="relative">
          <div className="absolute inset-0 animate-ping">
            <CheckCircle className="w-24 h-24 mx-auto text-[color:var(--primary-success)] opacity-20" />
          </div>
          <CheckCircle className="w-24 h-24 mx-auto text-[color:var(--primary-success)] relative z-10" />
        </div>

        {/* Header */}
        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-foreground">
            Thank You for Your Order!
          </h1>
          <p className="text-xl text-muted-foreground">
            Your order has been successfully placed and is being processed.
          </p>
        </div>

        {/* Order Summary Card */}
        <Card className="text-left">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Order Number:</span>
              <span className="font-semibold">#ORD-2024-001</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Total Amount:</span>
              <span className="font-semibold text-lg">$299.99</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-muted-foreground">Estimated Delivery:</span>
              <span className="font-semibold flex items-center gap-1">
                <Truck className="w-4 h-4" />
                3-5 Business Days
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We'll send you a confirmation email with tracking information once
            your order ships.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              className="bg-[color:var(--primary-success)] hover:bg-[color:var(--primary-success)]/90 text-[color:var(--primary-success-foreground)]"
            >
              <Link
                href="/"
                className="flex items-center bg-primary text-white hover:bg-primary/50 hover:text-black gap-2"
              >
                Continue Shopping
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>

            <Button variant="outline" asChild>
              <Link href="/orders">View Order Details</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
