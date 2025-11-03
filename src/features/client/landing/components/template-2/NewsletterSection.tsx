"use client";

import type React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

type NewsletterVariant =
  | "diagonal-split"
  | "corner-form"
  | "glass-card"
  | "side-panel"
  | "floating-layers"
  | "minimal-clean"
  | "magazine-style";

interface NewsletterSectionProps {
  variant?: NewsletterVariant;
}

export function NewsletterSection({
  variant = "diagonal-split",
}: NewsletterSectionProps) {
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Newsletter signup:", email);
    setEmail("");
  };

  const NewsletterForm = ({ className = "" }: { className?: string }) => (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-md overflow-hidden flex items-stretch shadow-lg ${className}`}
    >
      <Input
        type="email"
        placeholder="Enter your email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="flex-1 border-0 bg-white focus-visible:ring-0 focus-visible:ring-offset-0 text-[rgb(54,62,73)] placeholder:text-[rgb(115,125,140)] px-4 h-14"
        required
      />
      <Button
        type="submit"
        className="bg-[rgb(251,57,4)] hover:bg-[rgb(231,47,0)] text-white px-8 rounded-none h-14 flex items-center gap-2 group border-0"
      >
        SUBSCRIBE
        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </Button>
    </form>
  );

  // Variant 1: Diagonal Split Overlay
  if (variant === "diagonal-split") {
    return (
      <section className="relative overflow-hidden bg-white">
        {/* Diagonal Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(231,37,0)]">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>
        </div>

        <div className="absolute top-0 right-0 w-1/2 h-full bg-[rgb(242,242,242)] transform skew-x-12 origin-top-right hidden lg:block"></div>

        <div className="max-w-7xl mx-auto px-4 py-20 lg:py-28 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: Content with Overlay Effect */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7 }}
              viewport={{ once: true }}
            >
              <div className="relative">
                <div className="absolute -top-6 -left-6 w-20 h-20 bg-white/10 rounded-full blur-2xl"></div>
                <h2 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight relative">
                  Subscribe to our
                  <span className="block text-white/90">newsletter</span>
                </h2>
                <p className="text-white/90 text-lg leading-relaxed max-w-md backdrop-blur-sm bg-white/5 p-4 rounded-lg border border-white/10">
                  Stay updated with the latest news, offers, and exclusive deals
                  directly in your inbox.
                </p>
              </div>
            </motion.div>

            {/* Right: Form */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              viewport={{ once: true }}
              className="relative z-20"
            >
              <NewsletterForm />
            </motion.div>
          </div>
        </div>
      </section>
    );
  }

  // Variant 2: Corner Form Overlay
  if (variant === "corner-form") {
    return (
      <section className="relative overflow-hidden bg-gradient-to-br from-[rgb(251,57,4)] via-[rgb(241,47,4)] to-[rgb(221,37,4)] py-24 lg:py-32">
        {/* Overlay Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1),transparent_50%)]"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(255,255,255,0.1),transparent_50%)]"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left: Large Overlapping Text */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              viewport={{ once: true }}
              className="lg:col-span-7"
            >
              <div className="relative">
                <h2 className="text-7xl lg:text-8xl font-bold text-white leading-none mb-8">
                  Subscribe
                  <span className="block text-white/80 mt-2">to our</span>
                  <span className="block text-white/60 mt-2">newsletter</span>
                </h2>
                <p className="text-white text-xl leading-relaxed max-w-lg">
                  Stay updated with the latest news, offers, and exclusive deals
                  directly in your inbox.
                </p>
              </div>
            </motion.div>

            {/* Right: Form in Corner */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              viewport={{ once: true }}
              className="lg:col-span-5"
            >
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <NewsletterForm />
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    );
  }

  // Variant 3: Glass Card Overlay
  if (variant === "glass-card") {
    return (
      <section className="relative overflow-hidden bg-white py-24 lg:py-32">
        {/* Background with Primary Color Accent */}
        <div className="absolute inset-0 bg-gradient-to-br from-[rgb(242,242,242)] to-white"></div>
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[rgb(251,57,4)] rounded-full blur-3xl opacity-10 -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[rgb(251,57,4)] rounded-full blur-3xl opacity-10 translate-y-1/2 -translate-x-1/2"></div>

        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            viewport={{ once: true }}
            className="backdrop-blur-xl bg-white/60 rounded-3xl p-10 lg:p-16 shadow-2xl border border-[rgb(227,230,232)]"
          >
            {/* Overlay Header */}
            <div className="text-center mb-10">
              <div className="inline-block px-6 py-2 bg-[rgb(251,57,4)]/10 rounded-full mb-6">
                <span className="text-[rgb(251,57,4)] font-semibold text-sm uppercase tracking-wider">
                  Newsletter
                </span>
              </div>
              <h2 className="text-4xl lg:text-5xl font-bold text-[rgb(54,62,73)] mb-4 leading-tight">
                Subscribe to our newsletter
              </h2>
              <p className="text-[rgb(115,125,140)] text-lg leading-relaxed max-w-2xl mx-auto">
                Stay updated with the latest news, offers, and exclusive deals
                directly in your inbox.
              </p>
            </div>

            {/* Form */}
            <NewsletterForm className="max-w-xl mx-auto" />
          </motion.div>
        </div>
      </section>
    );
  }

  // Variant 4: Side Panel Overlay
  if (variant === "side-panel") {
    return (
      <section className="relative overflow-hidden bg-[rgb(242,242,242)]">
        <div className="grid lg:grid-cols-5">
          {/* Left: Color Block with Overlay Text */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            viewport={{ once: true }}
            className="lg:col-span-2 bg-gradient-to-br from-[rgb(251,57,4)] to-[rgb(221,37,4)] py-16 lg:py-24 px-6 lg:px-10 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDQwIDAgTCAwIDAgMCA0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDUpIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40"></div>

            <div className="relative z-10 h-full flex flex-col justify-center">
              <h2 className="text-5xl lg:text-6xl font-bold text-white leading-none mb-6">
                Subscribe
                <span className="block mt-3 text-white/90">to our</span>
                <span className="block mt-3 text-white/80">newsletter</span>
              </h2>
            </div>
          </motion.div>

          {/* Right: White Space with Form */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            viewport={{ once: true }}
            className="lg:col-span-3 bg-white py-16 lg:py-24 px-6 lg:px-16 flex flex-col justify-center"
          >
            <p className="text-[rgb(54,62,73)] text-xl leading-relaxed mb-8 max-w-lg">
              Stay updated with the latest news, offers, and exclusive deals
              directly in your inbox.
            </p>
            <NewsletterForm className="max-w-lg" />
          </motion.div>
        </div>
      </section>
    );
  }

  // Variant 5: Floating Layers Overlay
  if (variant === "floating-layers") {
    return (
      <section className="relative overflow-hidden bg-white py-24 lg:py-32">
        {/* Background Layers */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-[rgb(242,242,242)] to-white"></div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            viewport={{ once: true }}
            className="absolute top-1/4 left-1/4 w-96 h-96 bg-[rgb(251,57,4)]/5 rounded-full blur-3xl"
          ></motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            viewport={{ once: true }}
            className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[rgb(251,57,4)]/5 rounded-full blur-3xl"
          ></motion.div>
        </div>

        <div className="max-w-5xl mx-auto px-4 relative z-10">
          {/* Floating Card Stack */}
          <div className="relative">
            {/* Back Layer */}
            <motion.div
              initial={{ opacity: 0, y: 40, rotate: 2 }}
              whileInView={{ opacity: 0.3, y: 20, rotate: 2 }}
              transition={{ duration: 0.7 }}
              viewport={{ once: true }}
              className="absolute inset-0 bg-[rgb(251,57,4)] rounded-3xl transform translate-y-8 translate-x-4"
            ></motion.div>

            {/* Middle Layer */}
            <motion.div
              initial={{ opacity: 0, y: 30, rotate: 1 }}
              whileInView={{ opacity: 0.5, y: 10, rotate: 1 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              viewport={{ once: true }}
              className="absolute inset-0 bg-[rgb(251,57,4)] rounded-3xl transform translate-y-4 translate-x-2"
            ></motion.div>

            {/* Front Layer */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              viewport={{ once: true }}
              className="relative bg-white rounded-3xl p-10 lg:p-16 shadow-2xl border border-[rgb(227,230,232)]"
            >
              <div className="text-center mb-10">
                <h2 className="text-4xl lg:text-6xl font-bold text-[rgb(54,62,73)] mb-6 leading-tight">
                  Subscribe to our
                  <span className="block text-[rgb(251,57,4)] mt-2">
                    newsletter
                  </span>
                </h2>
                <p className="text-[rgb(115,125,140)] text-lg leading-relaxed max-w-xl mx-auto">
                  Stay updated with the latest news, offers, and exclusive deals
                  directly in your inbox.
                </p>
              </div>
              <NewsletterForm className="max-w-2xl mx-auto" />
            </motion.div>
          </div>
        </div>
      </section>
    );
  }

  // Variant 6: Minimal Clean Overlay
  if (variant === "minimal-clean") {
    return (
      <section className="relative overflow-hidden bg-[rgb(251,57,4)] py-20 lg:py-28">
        {/* Subtle Overlay Pattern */}
        <div className="absolute inset-0 opacity-5 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.3),transparent_70%)]"></div>

        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center space-y-12"
          >
            {/* Overlapping Text */}
            <div className="space-y-6">
              <div className="inline-block">
                <h2 className="text-4xl lg:text-6xl font-bold text-white leading-tight">
                  Subscribe to our newsletter
                </h2>
                <div className="h-1 bg-white/30 w-24 mx-auto mt-4"></div>
              </div>
              <p className="text-white/95 text-lg lg:text-xl leading-relaxed max-w-2xl mx-auto">
                Stay updated with the latest news, offers, and exclusive deals
                directly in your inbox.
              </p>
            </div>

            {/* Form with Shadow Overlay */}
            <div className="relative">
              <div className="absolute inset-0 bg-white/10 rounded-lg blur-xl transform translate-y-2"></div>
              <NewsletterForm className="relative max-w-2xl mx-auto" />
            </div>
          </motion.div>
        </div>
      </section>
    );
  }

  // Variant 7: Magazine Style Overlay (Default)
  return (
    <section className="relative overflow-hidden bg-white">
      {/* Split Background */}
      <div className="absolute inset-0 grid lg:grid-cols-2">
        <div className="bg-[rgb(251,57,4)]"></div>
        <div className="bg-[rgb(242,242,242)]"></div>
      </div>

      {/* Overlay Pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA0MCAwIEwgMCAwIDAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgwLDAsMCwwLjAyKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>

      <div className="max-w-6xl mx-auto px-4 py-20 lg:py-32 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: Bold Typography Overlay */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="absolute -top-8 -left-8 text-[12rem] font-bold text-white/10 leading-none select-none hidden lg:block">
              N
            </div>
            <div className="relative">
              <span className="text-white text-sm font-semibold uppercase tracking-widest mb-4 block">
                Newsletter
              </span>
              <h2 className="text-5xl lg:text-7xl font-bold text-white leading-none mb-6">
                Subscribe
                <span className="block text-white/90 mt-3">to our</span>
                <span className="block text-white/80 mt-3">newsletter</span>
              </h2>
            </div>
          </motion.div>

          {/* Right: Content & Form Overlay */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            <p className="text-[rgb(54,62,73)] text-xl leading-relaxed">
              Stay updated with the latest news, offers, and exclusive deals
              directly in your inbox.
            </p>
            <NewsletterForm />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
