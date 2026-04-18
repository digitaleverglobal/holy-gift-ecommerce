import { Suspense } from "react";
import { PaymentFailed } from "@/features/client/payment/components/PaymentFailed";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

function PaymentFailedContent() {
  return <PaymentFailed />;
}

export default function PaymentFailedPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      }
    >
      <PaymentFailedContent />
    </Suspense>
  );
}
