"use client";

import { CheckoutContainer } from "@/features/client/checkout/components/CheckoutContainer";

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-[url('/pattern.jpg')] bg-contain bg-repeat-y bg-center ">
      <div className="bg-white/70 py-4 md:py-10 md:px-4">
        <CheckoutContainer />
      </div>
    </div>
  );
}
