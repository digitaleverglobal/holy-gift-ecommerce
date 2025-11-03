"use client";

import {
  Truck,
  RotateCcw,
  Shield,
  Headphones,
  Award,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";

export default function TrustBadge2() {
  const trustFeatures = [
    {
      icon: Truck,
      title: "FAST DELIVERY",
      description: "Delivery in 24/H",
    },
    {
      icon: RotateCcw,
      title: "24 HOURS RETURN",
      description: "100% money-back guarantee",
    },
    {
      icon: Shield,
      title: "SECURE PAYMENT",
      description: "Your money is safe",
    },
    {
      icon: Headphones,
      title: "SUPPORT 24/7",
      description: "Live contact/message",
    },
    {
      icon: Award,
      title: "PREMIUM QUALITY",
      description: "Top-tier products",
    },
    {
      icon: Clock,
      title: "EASY TRACKING",
      description: "Track your order",
    },
  ];

  const duplicatedFeatures = [...trustFeatures, ...trustFeatures];

  return (
    <section className="py-16 bg-gradient-to-b from-white to-amber-50/30 overflow-hidden">
      <div className="container mx-auto px-4 mb-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-[#333333] mb-2">
            Why Shop With Us
          </h2>
          {/* <div className="w-24 h-1 bg-amber-400 mx-auto rounded-full"></div> */}
        </div>
      </div>

      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-amber-50/30 to-transparent z-10 pointer-events-none"></div>
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-amber-50/30 to-transparent z-10 pointer-events-none"></div>

        <motion.div
          className="flex gap-6"
          animate={{
            x: [0, -1200],
          }}
          transition={{
            x: {
              repeat: Infinity,
              repeatType: "loop",
              duration: 25,
              ease: "linear",
            },
          }}
        >
          {duplicatedFeatures.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="flex-shrink-0 w-[280px] bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 p-6 border border-gray-100 hover:border-amber-200 group"
              >
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-14 h-14 bg-gradient-to-br from-amber-100 to-amber-200 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Icon className="w-7 h-7 text-amber-700" />
                    </div>
                  </div>

                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-1">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
