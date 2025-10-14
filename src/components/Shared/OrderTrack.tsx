"use client";

import Image from "next/image";
import React from "react";
import { motion } from "framer-motion";
import { Package, Truck, MapPin, Clock } from "lucide-react";
import Link from "next/link";

const OrderTrack = () => {
  return (
    <section className="py-6 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="w-full md:max-w-5/6 mx-auto px-4 sm:px-0 ">
        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="bg-[url('/bg1.jpg')] bg-no-repeat bg-cover rounded-xl shadow-md overflow-hidden"
        >
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-0 bg-white/80 ">
            {/* Left Content */}
            <div className="p-8 lg:p-12 flex flex-col justify-center">
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.4 }}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-emerald-100 rounded-xl">
                    <Package className="w-8 h-8 text-emerald-600 " />
                  </div>
                  <span className="text-emerald-600 font-semibold text-lg">
                    Order Tracking
                  </span>
                </div>

                <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                  Real-Time Package Monitoring
                </h3>

                <p className="text-gray-600 mb-8 leading-relaxed">
                  Enter your phone number to get instant updates on your package
                  location, delivery status, and estimated arrival time. Our
                  advanced tracking system ensures you're always informed.
                </p>

                {/* Features */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <MapPin className="w-5 h-5 text-green-600" />
                    </div>
                    <span className="text-gray-700">
                      Live location tracking
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Clock className="w-5 h-5 text-purple-600" />
                    </div>
                    <span className="text-gray-700">
                      Estimated delivery time
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <Truck className="w-5 h-5 text-orange-600" />
                    </div>
                    <span className="text-gray-700">
                      Delivery partner details
                    </span>
                  </div>
                </div>

                {/* CTA Button */}
                <Link href="/track-my-order">
                  <motion.button
                    className="group relative overflow-hidden bg-gradient-to-r cursor-pointer from-emerald-500 to-emerald-600 text-white font-semibold px-8 py-4 rounded-md shadow-lg transition-all duration-300 w-full sm:w-auto"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-3">
                      <Package className="w-5 h-5 animate-pulse" />
                      Track My Order
                      <motion.div
                        className="group-hover:translate-x-1 transition-transform duration-300"
                        initial={{ x: 0 }}
                      >
                        →
                      </motion.div>
                    </span>
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      layoutId="button-bg"
                    />
                  </motion.button>
                </Link>
              </motion.div>
            </div>

            {/* Right Image */}
            <div className="relative lg:min-h-[600px] flex items-center justify-center p-8 lg:p-12">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.6 }}
                className="relative w-full max-w-md mx-auto"
              >
                {/* Floating elements */}
                <motion.div
                  className="absolute -top-4 -left-4 w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center shadow-lg"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  <Package className="w-8 h-8 text-blue-600" />
                </motion.div>

                <motion.div
                  className="absolute -top-2 -right-6 w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center shadow-lg"
                  animate={{ y: [0, -15, 0] }}
                  transition={{ duration: 4, repeat: Infinity, delay: 1 }}
                >
                  <Truck className="w-6 h-6 text-purple-600" />
                </motion.div>

                <motion.div
                  className="absolute -bottom-6 -left-6 w-14 h-14 bg-green-100 rounded-full flex items-center justify-center shadow-lg"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, delay: 0.5 }}
                >
                  <MapPin className="w-7 h-7 text-green-600" />
                </motion.div>

                {/* Main Image */}
                <motion.div
                  className="relative z-10"
                  whileHover={{ scale: 1.05 }}
                  transition={{ duration: 0.3 }}
                >
                  <Image
                    src="/delivery.png"
                    alt="Order Tracking and Delivery"
                    width={400}
                    height={400}
                    className="w-full h-auto drop-shadow-2xl"
                    priority
                  />
                </motion.div>

                {/* Background decoration */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-200/20 to-purple-200/20 rounded-full blur-3xl -z-10 scale-110" />
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default OrderTrack;
