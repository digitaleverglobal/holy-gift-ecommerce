"use client";

import Image from "next/image";
import React from "react";
import { motion } from "framer-motion";
import {
  Package,
  Truck,
  MapPin,
  Clock,
  Search,
  Bell,
  CheckCircle,
  ArrowRight,
  Sparkles,
  PhoneCall,
  Zap,
  Shield,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import SectionHeader from "./SectionHeader";

// ============================================
// TYPES & INTERFACES
// ============================================

type OrderTrackVariant =
  | "overlay"
  | "gradient"
  | "modern"
  | "split"
  | "minimal"
  | "hero"
  | "floating";

interface OrderTrackProps {
  variant?: OrderTrackVariant;
  showFeatures?: boolean;
  showImage?: boolean;
  trackUrl?: string;
}

// ============================================
// FEATURE DATA
// ============================================

const trackingFeatures = [
  {
    icon: MapPin,
    title: "Live Location Tracking",
    description: "Real-time package location updates",
    color: "from-green-500 to-emerald-600",
    iconColor: "text-green-600",
    bgColor: "bg-green-50",
  },
  {
    icon: Clock,
    title: "Estimated Delivery Time",
    description: "Accurate delivery predictions",
    color: "from-purple-500 to-violet-600",
    iconColor: "text-purple-600",
    bgColor: "bg-purple-50",
  },
  {
    icon: Truck,
    title: "Delivery Partner Details",
    description: "Know who's delivering your order",
    color: "from-orange-500 to-red-600",
    iconColor: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  {
    icon: Bell,
    title: "Instant Notifications",
    description: "Get updates via SMS & email",
    color: "from-blue-500 to-cyan-600",
    iconColor: "text-blue-600",
    bgColor: "bg-blue-50",
  },
];

// ============================================
// MAIN COMPONENT
// ============================================

const OrderTrack = ({
  variant = "overlay",
  showFeatures = true,
  showImage = true,
  trackUrl = "/track-my-order",
}: OrderTrackProps) => {
  switch (variant) {
    case "gradient":
      return (
        <section className="relative py-20 overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-primary/80" />
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse" />
            <div
              className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"
              style={{ animationDelay: "1s" }}
            />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left Content */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="text-white"
              >
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-bold mb-6">
                  <Zap className="w-4 h-4" />
                  <span>Lightning Fast Tracking</span>
                </div>

                <h2 className="text-4xl md:text-5xl lg:text-6xl font-black mb-6 leading-tight">
                  Track Your Package
                  <br />
                  <span className="text-white/90">Anytime, Anywhere</span>
                </h2>

                <p className="text-xl text-white/90 mb-8 leading-relaxed">
                  Get real-time updates on your orders with our advanced
                  tracking system. Monitor every step from warehouse to your
                  doorstep.
                </p>

                {/* Features Grid */}
                {showFeatures && (
                  <div className="grid grid-cols-2 gap-4 mb-10">
                    {trackingFeatures.map((feature, index) => {
                      const Icon = feature.icon;
                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start gap-3"
                        >
                          <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-bold text-sm leading-tight">
                              {feature.title}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* CTA Buttons */}
                <div className="flex flex-wrap gap-4">
                  <Link href="/track-my-order">
                    <Button
                      size="lg"
                      className="bg-white text-primary hover:bg-white/90 shadow-2xl group"
                    >
                      <Package className="w-5 h-5 mr-2" />
                      Track My Order
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link href="/contact">
                    <Button
                      size="lg"
                      variant="outline"
                      className="bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white/20"
                    >
                      <PhoneCall className="w-5 h-5 mr-2" />
                      Get Help
                    </Button>
                  </Link>
                </div>
              </motion.div>

              {/* Right Image */}
              {showImage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  className="relative"
                >
                  <div className="relative">
                    <Image
                      src="/template-2delivery.png"
                      alt="Order Tracking"
                      width={600}
                      height={600}
                      className="w-full h-auto drop-shadow-2xl"
                    />

                    {/* Floating Stats */}
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 3, repeat: Infinity }}
                      className="absolute top-10 -left-6 bg-white rounded-2xl shadow-2xl p-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-green-50 rounded-xl">
                          <CheckCircle className="w-6 h-6 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            99.9% Accuracy
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Tracking System
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      animate={{ y: [0, -15, 0] }}
                      transition={{ duration: 4, repeat: Infinity, delay: 1 }}
                      className="absolute bottom-10 -right-6 bg-white rounded-2xl shadow-2xl p-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-50 rounded-xl">
                          <Timer className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            24/7 Support
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Always Available
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </section>
      );

    case "modern":
      return (
        <section className="py-16 bg-gradient-to-b from-background via-muted/20 to-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title="Track Your Package"
              subtitle="Real-Time Order Tracking"
              variant="gradient"
              alignment="center"
            />

            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left: Content */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="space-y-8"
              >
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-bold">
                    <Sparkles className="w-4 h-4" />
                    <span>Smart Tracking Technology</span>
                  </div>

                  <h3 className="text-3xl md:text-4xl font-bold text-foreground">
                    Stay Updated With
                    <br />
                    <span className="text-primary">Live Tracking</span>
                  </h3>

                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Monitor your orders in real-time with GPS tracking, delivery
                    notifications, and estimated arrival times. Never miss a
                    delivery again.
                  </p>
                </div>

                {/* Features Cards */}
                {showFeatures && (
                  <div className="grid gap-4">
                    {trackingFeatures.slice(0, 3).map((feature, index) => {
                      const Icon = feature.icon;
                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start gap-4 bg-card border border-border rounded-xl p-5 hover:border-primary/50 hover:shadow-lg transition-all duration-300 group"
                        >
                          <div
                            className={`p-3 ${feature.bgColor} rounded-xl group-hover:scale-110 transition-transform`}
                          >
                            <Icon className={`w-6 h-6 ${feature.iconColor}`} />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-foreground mb-1">
                              {feature.title}
                            </h4>
                            <p className="text-sm text-muted-foreground">
                              {feature.description}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* CTA */}
                <div className="flex flex-wrap gap-4 pt-4">
                  <Link href="/track-my-order">
                    <Button size="lg" className="group">
                      <Search className="w-5 h-5 mr-2" />
                      Track Your Order
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link href="/contact">
                    <Button size="lg" variant="outline">
                      Need Help?
                    </Button>
                  </Link>
                </div>
              </motion.div>

              {/* Right: Visual */}
              {showImage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  className="relative"
                >
                  {/* Main Card */}
                  <div className="relative bg-gradient-to-br from-card to-muted/30 border border-border rounded-3xl p-8 shadow-2xl">
                    <Image
                      src="/template-2delivery.png"
                      alt="Track Order"
                      width={500}
                      height={500}
                      className="w-full h-auto"
                    />

                    {/* Floating Elements */}
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 3, repeat: Infinity }}
                      className="absolute -top-6 -right-6"
                    >
                      <div className="bg-primary text-primary-foreground rounded-2xl shadow-2xl p-4">
                        <Package className="w-10 h-10" />
                      </div>
                    </motion.div>

                    <motion.div
                      animate={{ y: [0, -12, 0] }}
                      transition={{ duration: 4, repeat: Infinity, delay: 0.5 }}
                      className="absolute -bottom-6 -left-6"
                    >
                      <div className="bg-green-500 text-white rounded-2xl shadow-2xl p-4">
                        <CheckCircle className="w-10 h-10" />
                      </div>
                    </motion.div>
                  </div>

                  {/* Background Decoration */}
                  <div className="absolute -inset-4 bg-gradient-to-br from-primary/10 to-primary/5 rounded-3xl blur-3xl -z-10" />
                </motion.div>
              )}
            </div>
          </div>
        </section>
      );

    case "split":
      return (
        <section className="py-16 bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-5 gap-8 items-center">
              {/* Left: Image (3/5) */}
              {showImage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  className="lg:col-span-3 relative"
                >
                  <div className="relative">
                    <Image
                      src="/template-2delivery.png"
                      alt="Order Tracking"
                      width={700}
                      height={700}
                      className="w-full h-auto drop-shadow-2xl"
                    />

                    {/* Floating Icons with Info */}
                    <motion.div
                      className="absolute -top-6 -left-6 bg-card border border-border rounded-2xl shadow-2xl p-5"
                      animate={{ y: [0, -15, 0] }}
                      transition={{ duration: 3, repeat: Infinity }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-primary to-primary/80 rounded-xl">
                          <Package className="w-8 h-8 text-primary-foreground" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-lg">
                            1,000+
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Daily Deliveries
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      className="absolute top-10 -right-8 bg-card border border-border rounded-2xl shadow-2xl p-5"
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 4, repeat: Infinity, delay: 1 }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl">
                          <CheckCircle className="w-8 h-8 text-white" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-lg">
                            98.5%
                          </p>
                          <p className="text-sm text-muted-foreground">
                            On-Time Rate
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      className="absolute -bottom-8 left-1/3 bg-card border border-border rounded-2xl shadow-2xl p-5"
                      animate={{ y: [0, -12, 0] }}
                      transition={{
                        duration: 3.5,
                        repeat: Infinity,
                        delay: 0.5,
                      }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl">
                          <Truck className="w-8 h-8 text-white" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-lg">
                            24/7
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Live Tracking
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Background Blur */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-primary/10 rounded-full blur-3xl -z-10" />
                </motion.div>
              )}

              {/* Right: Content (2/5) */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="lg:col-span-2"
              >
                <div className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-full text-sm font-bold mb-6">
                  <Shield className="w-4 h-4" />
                  <span>Secure & Fast</span>
                </div>

                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
                  Track Every Step of Your Order
                </h2>

                <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                  From warehouse to doorstep - monitor your package journey with
                  precision GPS tracking and real-time notifications.
                </p>

                {/* Feature Stats */}
                {showFeatures && (
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    {trackingFeatures.map((feature, index) => {
                      const Icon = feature.icon;
                      return (
                        <div
                          key={index}
                          className="bg-card border border-border rounded-xl p-4 hover:shadow-lg transition-shadow"
                        >
                          <div
                            className={`p-2 ${feature.bgColor} rounded-lg w-fit mb-3`}
                          >
                            <Icon className={`w-5 h-5 ${feature.iconColor}`} />
                          </div>
                          <p className="font-bold text-sm text-foreground">
                            {feature.title}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* CTAs */}
                <div className="space-y-4">
                  <Link href="/track-my-order" className="block">
                    <Button size="lg" className="w-full group">
                      <Package className="w-5 h-5 mr-2" />
                      Start Tracking Now
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link href="/contact" className="block">
                    <Button size="lg" variant="outline" className="w-full">
                      <PhoneCall className="w-5 h-5 mr-2" />
                      Contact Support
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      );

    case "minimal":
      return (
        <section className="py-12 bg-muted/30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
              <div className="grid md:grid-cols-2 gap-0">
                {/* Left */}
                <div className="p-8 md:p-10 flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-primary rounded-xl">
                      <Package className="w-7 h-7 text-primary-foreground" />
                    </div>
                    <span className="text-primary font-bold text-xl">
                      Track Orders
                    </span>
                  </div>

                  <h3 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
                    Real-Time Package Updates
                  </h3>

                  <p className="text-muted-foreground mb-8 leading-relaxed">
                    Get instant notifications and live tracking for all your
                    orders. Monitor every step of the delivery process.
                  </p>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="text-center">
                      <p className="text-2xl font-black text-primary">99%</p>
                      <p className="text-xs text-muted-foreground">Accuracy</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-black text-primary">24/7</p>
                      <p className="text-xs text-muted-foreground">Support</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-black text-primary">Fast</p>
                      <p className="text-xs text-muted-foreground">Updates</p>
                    </div>
                  </div>

                  <Link href="/track-my-order">
                    <Button size="lg" className="w-full group">
                      <Search className="w-5 h-5 mr-2" />
                      Track My Package
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </div>

                {/* Right */}
                {showImage && (
                  <div className="relative bg-gradient-to-br from-primary/10 to-primary/5 p-8 md:p-10 flex items-center justify-center">
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      className="relative"
                    >
                      <Image
                        src="/template-2delivery.png"
                        alt="Track Order"
                        width={350}
                        height={350}
                        className="w-full max-w-sm h-auto drop-shadow-2xl"
                      />
                    </motion.div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      );

    case "hero":
      return (
        <section className="relative py-24 overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-primary/5" />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: "2s" }}
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center max-w-4xl mx-auto mb-16">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 bg-primary/10 text-primary px-5 py-2.5 rounded-full text-sm font-bold mb-8"
              >
                <Zap className="w-4 h-4" />
                <span>Advanced GPS Tracking System</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-4xl md:text-5xl lg:text-7xl font-black text-foreground mb-8 leading-tight"
              >
                Track Your Orders
                <br />
                <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                  In Real-Time
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-xl md:text-2xl text-muted-foreground mb-12 leading-relaxed"
              >
                Monitor your package journey with precision GPS tracking,
                instant notifications, and detailed delivery updates.
              </motion.p>

              {/* Hero CTA */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-wrap items-center justify-center gap-4 mb-16"
              >
                <Link href="/track-my-order">
                  <Button size="lg" className="group text-lg px-8 py-6">
                    <Package className="w-6 h-6 mr-2" />
                    Track Your Order
                    <ArrowRight className="w-6 h-6 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button
                    size="lg"
                    variant="outline"
                    className="text-lg px-8 py-6"
                  >
                    <PhoneCall className="w-6 h-6 mr-2" />
                    Get Support
                  </Button>
                </Link>
              </motion.div>
            </div>

            {/* Features Grid */}
            {showFeatures && (
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {trackingFeatures.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 + index * 0.1 }}
                      className="bg-card border border-border rounded-2xl p-6 text-center hover:shadow-2xl hover:scale-105 transition-all duration-300 group"
                    >
                      <div
                        className={`inline-flex p-5 bg-gradient-to-br ${feature.color} rounded-2xl mb-5 group-hover:scale-110 transition-transform shadow-lg`}
                      >
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="font-bold text-foreground mb-2 text-lg">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      );

    case "floating":
      return (
        <section className="py-20 bg-gradient-to-b from-background via-primary/5 to-background relative overflow-hidden">
          {/* Floating Shapes Background */}
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-20 left-20 w-72 h-72 bg-primary/20 rounded-full blur-3xl" />
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Header */}
            <div className="text-center mb-16">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="inline-flex items-center gap-2 bg-card border border-primary/20 px-5 py-2 rounded-full text-sm font-bold text-primary mb-6"
              >
                <Sparkles className="w-4 h-4" />
                <span>Premium Tracking Experience</span>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-4xl md:text-5xl font-black text-foreground mb-6"
              >
                Never Lose Track of
                <br />
                <span className="text-primary">Your Packages</span>
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="text-xl text-muted-foreground max-w-3xl mx-auto"
              >
                Experience the most advanced order tracking system with
                real-time GPS updates, smart notifications, and 24/7 customer
                support.
              </motion.p>
            </div>

            {/* Main Content Card */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="bg-card border border-border rounded-3xl shadow-2xl overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                  {/* Left: Image */}
                  {showImage && (
                    <div className="relative bg-gradient-to-br from-primary/10 to-primary/5 p-12 flex items-center justify-center">
                      <div className="relative">
                        <Image
                          src="/template-2delivery.png"
                          alt="Order Tracking"
                          width={500}
                          height={500}
                          className="w-full max-w-md h-auto"
                        />

                        {/* Floating Info Cards */}
                        <motion.div
                          animate={{ y: [0, -15, 0], rotate: [0, 5, 0] }}
                          transition={{ duration: 4, repeat: Infinity }}
                          className="absolute -top-8 -left-8 bg-white rounded-2xl shadow-2xl p-5 border border-border"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-3 bg-green-50 rounded-xl">
                              <MapPin className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                              <p className="font-bold text-sm">Live GPS</p>
                              <p className="text-xs text-muted-foreground">
                                Tracking
                              </p>
                            </div>
                          </div>
                        </motion.div>

                        <motion.div
                          animate={{ y: [0, -10, 0], rotate: [0, -5, 0] }}
                          transition={{
                            duration: 5,
                            repeat: Infinity,
                            delay: 1,
                          }}
                          className="absolute -bottom-8 -right-8 bg-white rounded-2xl shadow-2xl p-5 border border-border"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-3 bg-blue-50 rounded-xl">
                              <Bell className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-bold text-sm">Instant</p>
                              <p className="text-xs text-muted-foreground">
                                Alerts
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      </div>
                    </div>
                  )}

                  {/* Right: Content */}
                  <div className="p-10 lg:p-14 flex flex-col justify-center">
                    <h3 className="text-3xl font-bold text-foreground mb-6">
                      Complete Order Visibility
                    </h3>

                    <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                      Track every movement of your package from our warehouse to
                      your doorstep. Get detailed updates and communicate with
                      delivery partners.
                    </p>

                    {/* Feature List */}
                    {showFeatures && (
                      <div className="space-y-4 mb-10">
                        {trackingFeatures.slice(0, 3).map((feature, index) => {
                          const Icon = feature.icon;
                          return (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, x: -20 }}
                              whileInView={{ opacity: 1, x: 0 }}
                              viewport={{ once: true }}
                              transition={{ delay: index * 0.1 }}
                              className="flex items-center gap-4 group"
                            >
                              <div
                                className={`p-3 bg-gradient-to-br ${feature.color} rounded-xl group-hover:scale-110 transition-transform`}
                              >
                                <Icon className="w-5 h-5 text-white" />
                              </div>
                              <div>
                                <p className="font-bold text-foreground">
                                  {feature.title}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {feature.description}
                                </p>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}

                    {/* CTA Buttons */}
                    <div className="flex flex-wrap gap-4">
                      <Link href="/track-my-order">
                        <Button size="lg" className="group">
                          <Search className="w-5 h-5 mr-2" />
                          Track Now
                          <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                        </Button>
                      </Link>
                      <Link href="/contact">
                        <Button size="lg" variant="outline">
                          <PhoneCall className="w-5 h-5 mr-2" />
                          Get Help
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Background Decoration */}
              <div className="absolute -inset-4 bg-gradient-to-br from-primary/10 to-transparent rounded-3xl blur-2xl -z-10" />
            </motion.div>
          </div>
        </section>
      );

    case "overlay":
    default:
      return (
        <section className="relative py-20 overflow-hidden">
          {/* Background Image with Overlay */}
          <div className="absolute inset-0">
            <Image
              src="/template-2delivery.png"
              alt="Background"
              fill
              className="object-cover opacity-5"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-background/90" />
          </div>

          {/* Animated Blobs */}
          <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute bottom-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: "1.5s" }}
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left Content */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                <div className="inline-flex items-center gap-2 bg-primary/10 backdrop-blur-sm border border-primary/20 px-4 py-2 rounded-full text-sm font-bold text-primary mb-6">
                  <Package className="w-4 h-4" />
                  <span>Smart Order Tracking</span>
                </div>

                <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-foreground mb-6 leading-tight">
                  Track Your Package
                  <br />
                  <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                    Every Step of the Way
                  </span>
                </h2>

                <p className="text-xl text-muted-foreground mb-10 leading-relaxed">
                  Get real-time updates on your order location, estimated
                  delivery time, and delivery partner information. Stay informed
                  with instant notifications.
                </p>

                {/* Features List */}
                {showFeatures && (
                  <div className="grid grid-cols-2 gap-6 mb-10">
                    {trackingFeatures.map((feature, index) => {
                      const Icon = feature.icon;
                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, scale: 0.9 }}
                          whileInView={{ opacity: 1, scale: 1 }}
                          viewport={{ once: true }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start gap-3 group"
                        >
                          <div
                            className={`p-3 bg-gradient-to-br ${feature.color} rounded-xl group-hover:scale-110 transition-transform shadow-lg`}
                          >
                            <Icon className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <p className="font-bold text-sm text-foreground mb-1">
                              {feature.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {feature.description}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* CTA Buttons */}
                <div className="flex flex-wrap gap-4">
                  <Link href="/track-my-order">
                    <Button
                      size="lg"
                      className="group shadow-lg shadow-primary/30"
                    >
                      <Package className="w-5 h-5 mr-2" />
                      Track My Order
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link href="/contact">
                    <Button size="lg" variant="outline">
                      <PhoneCall className="w-5 h-5 mr-2" />
                      Contact Support
                    </Button>
                  </Link>
                </div>
              </motion.div>

              {/* Right Visual */}
              {showImage && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  className="relative"
                >
                  {/* Main Card */}
                  <div className="relative bg-card border border-border rounded-3xl p-8 shadow-2xl backdrop-blur-sm">
                    <Image
                      src="/template-2delivery.png"
                      alt="Order Tracking"
                      width={600}
                      height={600}
                      className="w-full h-auto"
                    />

                    {/* Floating Status Cards */}
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 3, repeat: Infinity }}
                      className="absolute -top-6 -left-6 bg-white dark:bg-card border border-border rounded-2xl shadow-2xl p-5"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-primary to-primary/80 rounded-xl">
                          <Package className="w-7 h-7 text-primary-foreground" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground">
                            In Transit
                          </p>
                          <p className="text-sm text-muted-foreground">
                            2 hours away
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      animate={{ y: [0, -15, 0] }}
                      transition={{ duration: 4, repeat: Infinity, delay: 1 }}
                      className="absolute top-1/4 -right-8 bg-white dark:bg-card border border-border rounded-2xl shadow-2xl p-5"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl">
                          <CheckCircle className="w-7 h-7 text-white" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground">Verified</p>
                          <p className="text-sm text-muted-foreground">
                            Secure delivery
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      animate={{ y: [0, -12, 0] }}
                      transition={{
                        duration: 3.5,
                        repeat: Infinity,
                        delay: 0.5,
                      }}
                      className="absolute -bottom-6 left-1/4 bg-white dark:bg-card border border-border rounded-2xl shadow-2xl p-5"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl">
                          <Truck className="w-7 h-7 text-white" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground">
                            On the Way
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Driver nearby
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Background Glow */}
                  <div className="absolute -inset-8 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full blur-3xl -z-10" />
                </motion.div>
              )}
            </div>
          </div>
        </section>
      );
  }
};

export default OrderTrack;
