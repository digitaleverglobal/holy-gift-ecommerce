import { Clock, ShoppingBag, Heart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function CancelPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8 text-center">
        {/* Cancel Icon */}
        <div className="relative">
          <Clock className="w-24 h-24 mx-auto text-[color:var(--primary-cancellation)]" />
        </div>

        {/* Header */}
        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-foreground">
            Your Order Has Been Cancelled
          </h1>
          <p className="text-xl text-muted-foreground">
            No worries! Your payment was not processed and you can always come
            back to complete your purchase.
          </p>
        </div>

        {/* Cancellation Info Card */}
        <Card className="text-left">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[color:var(--primary-cancellation)]">
              <Heart className="w-5 h-5" />
              We'll Keep Your Items Safe
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-muted-foreground">
                Your cart items are still saved and waiting for you. You can:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                <li>Return to complete your purchase anytime</li>
                <li>Save items to your wishlist for later</li>
                <li>Browse similar products you might like</li>
                <li>Sign up for notifications when items go on sale</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Encouragement Section */}
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Take your time! We're here whenever you're ready to shop.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              className="bg-[color:var(--primary-cancellation)] hover:bg-[color:var(--primary-cancellation)]/90 text-[color:var(--primary-cancellation-foreground)]"
            >
              <Link
                href="/products"
                className="flex bg-primary items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                Explore More
              </Link>
            </Button>

            {/* <Button variant="outline" asChild>
              <Link href="/cart" className="flex items-center gap-2">
                Return to Cart
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button> */}
          </div>
        </div>

        {/* Additional Options */}
        <div className="pt-4 border-t">
          <p className="text-sm text-muted-foreground mb-4">
            Need assistance or have questions about your order?
          </p>
          <Button
            variant="ghost"
            asChild
            className="text-[color:var(--primary-cancellation)]"
          >
            <Link href="/support">Contact Support</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
