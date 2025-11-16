"use client";
import React from "react";
import { useRouter } from "next/navigation";

export default function ContactSupportCTA({
  customer_support_number,
}: {
  customer_support_number: string;
}) {
  const router = useRouter();
  const handleSupportTicket = () => {
    router.push("/support");
  };

  return (
    <section className="py-10 px-4 ">
      <div className="w-full md:max-w-5/6 mx-auto">
        <div className="bg-gradient-to-b from-white to-amber-100 rounded-2xl p-6 sm:p-8 lg:p-12 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-center">
            {/* Left - Icon & Text */}
            <div className="text-center md:text-left">
              <div className="text-4xl mb-3">🎧</div>
              <h2 className="text-2xl md:text-3xl font-semibold text-gray-900 mb-2">
                Need Help?
              </h2>
              <p className="text-sm text-gray-500">
                Our team is ready to assist you
              </p>
            </div>

            {/* Center - Support Ticket Button */}
            <div>
              <button
                onClick={handleSupportTicket}
                className="w-full cursor-pointer bg-gradient-to-b from-gray-900 to-gray-600 hover:bg-gray-800 text-white px-6 py-4 rounded-md font-medium text-base transition-all duration-300 flex items-center justify-center gap-2"
              >
                <span>📋</span>
                Create Ticket
              </button>
              <p className="text-center text-xs text-gray-400 mt-2">
                2-4 hrs response
              </p>
            </div>

            {/* Right - Contact Number */}
            <div className="text-center md:text-right">
              <p className="text-xs text-gray-500 mb-2">Call us anytime</p>
              <a
                href={`tel:${customer_support_number}`}
                className="inline-flex items-center gap-2 text-xl font-semibold text-gray-900 hover:text-gray-700 transition-colors"
              >
                <span>📞</span>
                {customer_support_number}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
