import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { categories } from "../data/mockData";

export default function CategorySlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemsPerView, setItemsPerView] = useState(4);

  // Responsive items per view
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) setItemsPerView(1);
      else if (window.innerWidth < 768) setItemsPerView(2);
      else if (window.innerWidth < 1024) setItemsPerView(3);
      else setItemsPerView(4);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const nextSlide = () => {
    const maxIndex = Math.max(0, categories.length - itemsPerView);
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const prevSlide = () => {
    const maxIndex = Math.max(0, categories.length - itemsPerView);
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const canGoPrev = currentIndex > 0;
  const canGoNext =
    currentIndex < Math.max(0, categories.length - itemsPerView);

  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="py-12 mt-10 bg-white">
      <div className="container mx-auto px-4">
        {/* <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Shop by Category
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Explore our wide range of art supplies organized by category to find
            exactly what you need
          </p>
        </div> */}

        <div className="relative">
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-in-out gap-6"
              style={{
                transform: `translateX(-${
                  currentIndex * (100 / itemsPerView)
                }%)`,
                width: `${(categories.length / itemsPerView) * 100}%`,
              }}
            >
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex-shrink-0  max-w-72"
                  style={{ width: `${100 / itemsPerView}%` }}
                >
                  <Card className="group cursor-pointer hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 border-2 hover:border-emerald-200">
                    <CardContent className="p-0">
                      <div className="relative overflow-hidden">
                        <img
                          src={category.banners[0]}
                          alt={category.title}
                          className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <h3 className="font-bold text-lg mb-1">
                            {category.title}
                          </h3>
                          <p className="text-sm opacity-90 line-clamp-2">
                            {category.description}
                          </p>
                        </div>
                        {category.subcategories.length > 0 && (
                          <Badge className="absolute top-3 right-3 bg-emerald-600 text-white">
                            {category.subcategories.length} items
                          </Badge>
                        )}
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-emerald-600 font-semibold group-hover:text-emerald-700 transition-colors">
                            Explore Collection
                          </span>
                          <div className="transform group-hover:translate-x-1 transition-transform">
                            →
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Buttons */}
          {categories.length > itemsPerView && (
            <>
              <Button
                variant="outline"
                size="sm"
                className={`absolute left-4 top-1/2 transform -translate-y-1/2 bg-white shadow-lg z-10 transition-opacity ${
                  !canGoPrev
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:bg-gray-50"
                }`}
                onClick={prevSlide}
                disabled={!canGoPrev}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className={`absolute right-4 top-1/2 transform -translate-y-1/2 bg-white shadow-lg z-10 transition-opacity ${
                  !canGoNext
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:bg-gray-50"
                }`}
                onClick={nextSlide}
                disabled={!canGoNext}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}

          {/* Dots Indicator */}
          {categories.length > itemsPerView && (
            <div className="flex justify-center mt-6 space-x-2">
              {Array.from({
                length: Math.ceil(categories.length / itemsPerView),
              }).map((_, index) => (
                <button
                  key={index}
                  className={`w-2 h-2 rounded-full transition-all ${
                    Math.floor(currentIndex / itemsPerView) === index
                      ? "bg-emerald-600 w-6"
                      : "bg-gray-300"
                  }`}
                  onClick={() => setCurrentIndex(index * itemsPerView)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
