"use client";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button as UIButton } from "@/components/ui/button";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { categories, Category, heroBanners } from "../lib/mock-data";

interface HeroSectionProps {
  selectedCategory?: Category;
  setSelectedCategory?: (category: Category) => void;
}

export function HeroSection({
  selectedCategory = categories[0],
  setSelectedCategory = () => {},
}: HeroSectionProps) {
  const router = useRouter();
  const [hoveredCategory, setHoveredCategory] = useState<Category | null>(null);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [mobileCategoryIndex, setMobileCategoryIndex] = useState(0);
  const [showSubcategories, setShowSubcategories] = useState(false);

  useEffect(() => {
    if (!showSubcategories && heroBanners.length > 1) {
      const interval = setInterval(() => {
        setCurrentBannerIndex((prev) =>
          prev === heroBanners.length - 1 ? 0 : prev + 1
        );
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [showSubcategories]);

  useEffect(() => {
    if (!hoveredCategory && !activeCategory) {
      setCurrentBannerIndex(0);
      setShowSubcategories(false);
    } else {
      const category = hoveredCategory || activeCategory;
      setShowSubcategories((category?.subcategories?.length ?? 0) > 0);
    }
  }, [hoveredCategory, activeCategory]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMobileCategoryIndex((prev) =>
        prev === categories.length - 1 ? 0 : prev + 1
      );
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const nextBanner = () => {
    setCurrentBannerIndex((prev) =>
      prev === heroBanners.length - 1 ? 0 : prev + 1
    );
  };

  const prevBanner = () => {
    setCurrentBannerIndex((prev) =>
      prev === 0 ? heroBanners.length - 1 : prev - 1
    );
  };

  const handleCategoryClick = (category: Category) => {
    setSelectedCategory(category);
    setHoveredCategory(null);
    setActiveCategory(category);
    setShowSubcategories(category.subcategories.length > 0);
  };

  const handleCategoryHover = (category: Category) => {
    setHoveredCategory(category);
    setShowSubcategories(category.subcategories.length > 0);
  };

  const handleHeroLeave = () => {
    setHoveredCategory(null);
    if (activeCategory) {
      setShowSubcategories(activeCategory.subcategories.length > 0);
    } else {
      setShowSubcategories(false);
    }
  };

  const handleBannerClick = (redirectUrl: string) => {
    router.push(redirectUrl);
  };

  const handleSubcategoryClick = (subcategory: any, categorySlug: string) => {
    router.push(`/categories/${categorySlug}?subcategory=${subcategory.id}`);
  };

  const handleViewAllClick = (categorySlug: string) => {
    router.push(`/categories/${categorySlug}`);
  };

  return (
    <section className="bg-amber-50">
      <div className="container mx-auto pb-8">
        {/* Desktop View */}
        <div
          className="hidden md:grid grid-cols-5 h-[450px]"
          onMouseLeave={handleHeroLeave}
        >
          {/* Categories Sidebar */}
          <div className="col-span-1">
            <Card className="h-full rounded-none p-0 ">
              <CardContent className="p-0 max-h-full flex flex-col ">
                <div className="bg-emerald-600 text-white px-4 py-2 font-semibold flex items-center gap-1">
                  <LayoutGrid size={20} /> All Categories
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-hide ">
                  <div className="divide-y">
                    {categories.map((category) => (
                      <button
                        key={category.id}
                        onClick={() => handleCategoryClick(category)}
                        onMouseEnter={() => handleCategoryHover(category)}
                        className={`w-full flex items-center gap-2 text-left px-4 py-2 hover:cursor-pointer hover:bg-emerald-50 transition-colors ${
                          selectedCategory.id === category.id
                            ? "bg-emerald-50 text-emerald-600 font-medium"
                            : ""
                        }`}
                      >
                        <div>
                          <Image
                            src={category.banners[0] || "/placeholder.svg"}
                            alt={category.title}
                            width={20}
                            height={20}
                            className="w-5 h-5 rounded-full object-cover"
                          />
                        </div>
                        <div className="text-sm font-medium">
                          {category.title}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="col-span-4">
            <Card className="h-full rounded-none p-0">
              <CardContent className="px-0  h-full flex flex-col">
                <div className="flex-1">
                  {showSubcategories && (hoveredCategory || activeCategory) ? (
                    (() => {
                      const displayCategory = hoveredCategory || activeCategory;
                      return (
                        <div className="h-full p-6">
                          <div className="mb-4 flex justify-between items-start">
                            <div>
                              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                                {displayCategory?.title}
                              </h2>
                              <p className="text-gray-600 text-sm">
                                {displayCategory?.fullDescription}
                              </p>
                            </div>
                            <UIButton
                              onClick={() =>
                                handleViewAllClick(displayCategory?.slug || "")
                              }
                              className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              View All
                            </UIButton>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {displayCategory?.subcategories.map(
                              (subcategory) => (
                                <Card
                                  key={subcategory.id}
                                  className="hover:shadow-md transition-shadow cursor-pointer group"
                                  onClick={() =>
                                    handleSubcategoryClick(
                                      subcategory,
                                      displayCategory?.slug || ""
                                    )
                                  }
                                >
                                  <CardContent className="p-4 flex justify-center gap-2">
                                    <Image
                                      src={
                                        subcategory.image || "/placeholder.svg"
                                      }
                                      alt={subcategory.title}
                                      width={50}
                                      height={50}
                                      className="w-16 h-16 object-cover rounded-full group-hover:scale-105 transition-transform duration-300"
                                    />
                                    <div>
                                      <h3 className="font-semibold text-gray-900 my-1 group-hover:text-emerald-600 transition-colors">
                                        {subcategory.title}
                                      </h3>
                                      <p className="text-sm text-gray-600">
                                        {subcategory.description}
                                      </p>
                                    </div>
                                  </CardContent>
                                </Card>
                              )
                            )}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="relative h-full">
                      <div
                        className="h-[450px] overflow-hidden cursor-pointer group"
                        onClick={() =>
                          handleBannerClick(
                            heroBanners[currentBannerIndex].redirectUrl
                          )
                        }
                      >
                        <Image
                          src={
                            heroBanners[currentBannerIndex].image ||
                            "/placeholder.svg"
                          }
                          alt={
                            heroBanners[currentBannerIndex].title ||
                            "Hero banner"
                          }
                          width={800}
                          height={450}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      {heroBanners.length > 1 && (
                        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                          {heroBanners.map((_, index) => (
                            <button
                              key={index}
                              className={`w-2 h-2 rounded-full transition-colors ${
                                index === currentBannerIndex
                                  ? "bg-white"
                                  : "bg-white/50"
                              }`}
                              onClick={() => setCurrentBannerIndex(index)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Mobile View */}
        <div className="md:hidden space-y-4">
          {/* Category Slider */}
          <div className="relative">
            <div className="overflow-hidden rounded-lg">
              <div
                className="flex transition-transform duration-500 ease-in-out"
                style={{
                  transform: `translateX(-${mobileCategoryIndex * 100}%)`,
                }}
              >
                {categories.map((category) => (
                  <div key={category.id} className="w-full flex-shrink-0">
                    <Card className="mx-2">
                      <CardContent className="p-4 text-center">
                        <h3 className="font-bold text-lg text-emerald-600 mb-2">
                          {category.title}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {category.description}
                        </p>
                        <UIButton
                          size="sm"
                          className="mt-3 bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => {
                            router.push(`/categories/${category.slug}`);
                          }}
                        >
                          View Category
                        </UIButton>
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center mt-3 space-x-2">
              {categories.map((_, index) => (
                <button
                  key={index}
                  className={`w-2 h-2 rounded-full ${
                    index === mobileCategoryIndex
                      ? "bg-emerald-600"
                      : "bg-gray-300"
                  }`}
                  onClick={() => setMobileCategoryIndex(index)}
                />
              ))}
            </div>
          </div>

          {/* Hero Banner for Mobile */}
          <Card>
            <CardContent className="p-0">
              <div
                className="relative aspect-video cursor-pointer"
                onClick={() =>
                  handleBannerClick(heroBanners[currentBannerIndex].redirectUrl)
                }
              >
                <img
                  src={
                    heroBanners[currentBannerIndex].image || "/placeholder.svg"
                  }
                  alt={heroBanners[currentBannerIndex].title || "Hero banner"}
                  className="w-full h-full object-cover rounded-lg"
                />

                {heroBanners[currentBannerIndex].title && (
                  <div className="absolute inset-0 bg-black/20 flex items-end p-4 rounded-lg">
                    <div className="text-white">
                      <h3 className="text-lg font-bold mb-1">
                        {heroBanners[currentBannerIndex].title}
                      </h3>
                      {heroBanners[currentBannerIndex].description && (
                        <p className="text-sm opacity-90">
                          {heroBanners[currentBannerIndex].description}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {heroBanners.length > 1 && (
                  <>
                    <UIButton
                      variant="outline"
                      size="sm"
                      className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        prevBanner();
                      }}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </UIButton>
                    <UIButton
                      variant="outline"
                      size="sm"
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        nextBanner();
                      }}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </UIButton>
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                      {heroBanners.map((_, index) => (
                        <button
                          key={index}
                          className={`w-2 h-2 rounded-full ${
                            index === currentBannerIndex
                              ? "bg-white"
                              : "bg-white/50"
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCurrentBannerIndex(index);
                          }}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
