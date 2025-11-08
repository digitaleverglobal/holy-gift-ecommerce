"use client";

import Image from "next/image";
import React from "react";
import { motion } from "framer-motion";
import { Package, Truck, MapPin, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";

const OrderTrack2 = () => {
  return (
    <section className="py-8 md:py-12 bg-gray-800">
      <div className="container mx-auto px-4">
        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-gray-700 rounded-xl overflow-hidden"
        >
          <div className="grid lg:grid-cols-2 gap-0 items-center">
            {/* Left Content */}
            <div className="p-6 md:p-8 lg:p-10">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-600 text-white rounded-full text-xs font-medium mb-4">
                  <Package className="w-3.5 h-3.5" />
                  Order Tracking
                </div>

                {/* Heading */}
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
                  Track Your Package
                </h2>

                <p className="text-gray-300 mb-6 text-sm md:text-base">
                  Get real-time updates on your order status and delivery time.
                </p>

                {/* Features List - Compact */}
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-amber-400" />
                    </div>
                    <span className="text-sm text-gray-300 font-medium">
                      Live Location
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Clock className="w-4 h-4 text-amber-400" />
                    </div>
                    <span className="text-sm text-gray-300 font-medium">
                      Delivery Time
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Truck className="w-4 h-4 text-amber-400" />
                    </div>
                    <span className="text-sm text-gray-300 font-medium">
                      Delivery Partner
                    </span>
                  </div>
                </div>

                {/* CTA Button */}
                <Link href="/track-my-order">
                  <motion.button
                    className="group bg-amber-600 cursor-pointer hover:bg-amber-700 text-white font-medium px-6 py-3 rounded-lg transition-all duration-300 w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Track My Order
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                  </motion.button>
                </Link>
              </motion.div>
            </div>

            {/* Right Image Section - Compact */}
            <div className="relative bg-gradient-to-b from-yellow-200 rounded-s-lg to-amber-600 p-6 md:p-8 flex items-center justify-center min-h-[300px] lg:min-h-[350px]">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="relative w-full max-w-xs"
              >
                {/* Floating Icons - Smaller */}
                <motion.div
                  className="absolute -top-2 -left-2 w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center shadow-md z-10"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <Package className="w-5 h-5 text-amber-400" />
                </motion.div>

                <motion.div
                  className="absolute top-2 -right-2 w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center shadow-md z-10"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, delay: 0.5 }}
                >
                  <Truck className="w-4.5 h-4.5 text-amber-400" />
                </motion.div>

                <motion.div
                  className="absolute -bottom-2 left-4 w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center shadow-md z-10"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 4, repeat: Infinity, delay: 1 }}
                >
                  <MapPin className="w-4 h-4 text-amber-400" />
                </motion.div>

                {/* Main Image */}
                <motion.div
                  className="relative z-20"
                  whileHover={{ scale: 1.03 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="relative aspect-square">
                    <Image
                      src="/delivery2.png"
                      alt="Order Tracking and Delivery"
                      width={400}
                      height={400}
                      className="w-full h-full object-contain drop-shadow-xl"
                      priority
                    />
                  </div>
                </motion.div>

                {/* Background Decoration */}
                <div className="absolute inset-0 bg-gradient-to-br from-gray-300/20 to-gray-400/20 rounded-full blur-2xl scale-75 -z-0" />
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default OrderTrack2;
