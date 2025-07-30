"use client";
import React, { useState } from "react";
import { categories, products } from "../data/mockData";
import Header from "./Header";
import HeroSection from "./HeroSection";
import AllCategoriesSection from "./AllCategoriesSection";
import ProductSlider from "./ProductSlider";
import Footer from "@/components/Footer/Footer";
import MobileBottomNav from "./MobileBottomNav";
import ScrollToTop from "./ScrollToTop";

function LandingPage() {
  const [selectedCategory, setSelectedCategory] = useState(categories[0]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);

  // Get products by category
  const getProductsByCategory = (categoryTitle: string) => {
    return products.filter((product) => product.category === categoryTitle);
  };

  return (
    <div className="min-h-screen bg-white pb-16 md:pb-0">
      {/* <Header
        isLoggedIn={isLoggedIn}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      /> */}

      <HeroSection
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
      />

      <AllCategoriesSection />

      {/* Featured Products Section */}
      <ProductSlider
        products={products.slice(0, 8)}
        title="Featured Products"
        showViewAll={true}
        autoSlide={true}
      />

      {/* Category-wise Product Sections */}
      {categories.slice(0, 6).map((category) => {
        const categoryProducts = getProductsByCategory(category.title);
        if (categoryProducts.length === 0) return null;

        return (
          <div key={category.id} className="bg-gray-50">
            <ProductSlider
              products={categoryProducts}
              title={category.title}
              showViewAll={true}
              autoSlide={false}
            />
          </div>
        );
      })}

      {/* <Footer /> */}

      <MobileBottomNav
        isLoggedIn={isLoggedIn}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        setCurrentBannerIndex={setCurrentBannerIndex}
      />

      <ScrollToTop />
    </div>
  );
}

export default LandingPage;
