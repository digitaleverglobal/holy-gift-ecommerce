import { XCircle, RefreshCw, MessageCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function FailurePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8 text-center">
        {/* Error Icon */}
        <div className="relative">
          <XCircle className="w-24 h-24 mx-auto text-[color:var(--primary-failure)]" />
        </div>

        {/* Header */}
        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-foreground">
            Oops! Something Went Wrong
          </h1>
          <p className="text-xl text-muted-foreground">
            We encountered an issue processing your payment. Don't worry, no
            charges were made to your account.
          </p>
        </div>

        {/* Error Details Card */}
        <Card className="text-left">
          <CardHeader>
            <CardTitle className="text-[color:var(--primary-failure)]">
              What happened?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-muted-foreground">
                Your payment could not be processed due to one of the following
                reasons:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                <li>Insufficient funds or credit limit exceeded</li>
                <li>Incorrect payment information</li>
                <li>Bank security restrictions</li>
                <li>Temporary network connectivity issues</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Help Section */}
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Need help? Our support team is here to assist you 24/7.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              className="bg-[color:var(--primary-failure)] hover:bg-[color:var(--primary-failure)]/90 text-[color:var(--primary-failure-foreground)]"
            >
              <Link
                href="/contact"
                className="flex bg-primary text-white hover:bg-primary/50 hover:text-black items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Get Help
              </Link>
            </Button>

            <Button variant="outline" asChild>
              <Link href="/checkout" className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                Retry Payment
              </Link>
            </Button>

            <Button variant="ghost" asChild>
              <Link href="/" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Shop
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
