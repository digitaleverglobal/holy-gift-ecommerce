"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, Package } from "lucide-react";
import { products } from "../lib/mock-data";
import Image from "next/image";
import { ProductCard } from "./ProductCard";

export function FeaturedProducts() {
  const featuredProducts = products.slice(0, 6);

  return (
    <section className="py-16 ">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl font-medium text-gray-900 tracking-wide">
            Our Featured Picks
          </h2>
          <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto font-light">
            Carefully curated products that blend quality and style.
          </p>
        </motion.div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>

        {/* View All Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: "easeOut" }}
          viewport={{ once: true }}
          className="text-center mt-10"
        >
          <Button
            asChild
            size="lg"
            className="bg-gray-900 text-white hover:bg-gray-800 rounded-md px-6 font-medium tracking-tight transition-colors"
          >
            <Link href="/search">Explore All Products</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
