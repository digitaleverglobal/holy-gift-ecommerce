"use client";

import type React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

export function NewsletterSection() {
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle newsletter signup
    console.log("Newsletter signup:", email);
    setEmail("");
  };

  const brands = [
    {
      name: "Google",
      logo: "https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg",
      className: "h-8",
    },
    {
      name: "Amazon",
      logo: "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg",
      className: "h-6",
    },
    {
      name: "Philips",
      logo: "https://upload.wikimedia.org/wikipedia/commons/5/52/Philips_logo_new.svg",
      className: "h-8",
    },
    {
      name: "Toshiba",
      logo: "https://upload.wikimedia.org/wikipedia/commons/3/3d/Toshiba_logo.svg",
      className: "h-6",
    },
    {
      name: "Samsung",
      logo: "https://upload.wikimedia.org/wikipedia/commons/2/24/Samsung_Logo.svg",
      className: "h-6",
    },
  ];

  return (
    <section className="py-16 lg:py-20 bg-slate-700 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/10 to-transparent"></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center"
        >
          {/* Main Heading */}
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
            Subscribe to our newsletter
          </h2>

          {/* Description */}
          <p className="text-gray-300 text-lg mb-12 max-w-2xl mx-auto leading-relaxed">
            Praesent fringilla erat a lacinia egestas. Donec vehicula tempor
            libero et cursus. Donec non quam urna. Quisque vitae porta ipsum.
          </p>

          {/* Newsletter Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
            className="max-w-lg mx-auto mb-16"
          >
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-lg p-2 flex items-center gap-2 shadow-lg"
            >
              <Input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 border-0 bg-transparent focus:ring-0 text-gray-700 placeholder:text-gray-500"
                required
              />
              <Button
                type="submit"
                className="bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-md flex items-center gap-2 group"
              >
                SUBSCRIBE
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </form>
          </motion.div>

          {/* Brand Logos */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
            className="flex items-center justify-center gap-8 lg:gap-12 flex-wrap"
          >
            {brands.map((brand, index) => (
              <motion.div
                key={brand.name}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 * index }}
                viewport={{ once: true }}
                className="flex items-center justify-center grayscale hover:grayscale-0 transition-all duration-300 opacity-60 hover:opacity-100"
              >
                {/* Using brand names as text since external images might not load */}
                <div className="text-white/70 hover:text-white font-medium text-lg tracking-wide transition-colors">
                  {brand.name === "Google" && (
                    <span style={{ fontFamily: "Product Sans, sans-serif" }}>
                      Google
                    </span>
                  )}
                  {brand.name === "Amazon" && (
                    <span style={{ fontFamily: "Arial, sans-serif" }}>
                      amazon
                    </span>
                  )}
                  {brand.name === "Philips" && (
                    <span style={{ fontFamily: "Arial, sans-serif" }}>
                      PHILIPS
                    </span>
                  )}
                  {brand.name === "Toshiba" && (
                    <span style={{ fontFamily: "Arial, sans-serif" }}>
                      TOSHIBA
                    </span>
                  )}
                  {brand.name === "Samsung" && (
                    <span style={{ fontFamily: "Arial, sans-serif" }}>
                      SAMSUNG
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
