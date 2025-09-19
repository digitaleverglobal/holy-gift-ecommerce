"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { formatCurrency } from "@/utils/formatCurrency";

interface Product {
  _id: string;
  title: string;
  slug: string;
  images: string[];
  regular_price: number;
  special_price?: number;
  status: string;
}

interface HeroSectionData {
  _id: string;
  banner_image: string;
  feature_product_1?: string;
  feature_product_2?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface HeroSectionResponse {
  success: boolean;
  data: {
    hero_sections: HeroSectionData[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
    };
  };
  timestamp: string;
}

export function HeroSection() {
  const [heroSection, setHeroSection] = useState<HeroSectionData | null>(null);
  const [featuredProducts, setFeaturedProducts] = useState<{
    product1?: Product;
    product2?: Product;
  }>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHeroSectionData = async () => {
      try {
        // Fetch hero section data
        const heroResponse = await fetch(
          "/api/admin/hero-section?status=active&limit=1"
        );
        const heroData: HeroSectionResponse = await heroResponse.json();

        if (heroData.success && heroData.data.hero_sections.length > 0) {
          const activeHeroSection = heroData.data.hero_sections[0];
          setHeroSection(activeHeroSection);

          // Fetch featured products if they exist
          const productIds = [
            activeHeroSection.feature_product_1,
            activeHeroSection.feature_product_2,
          ].filter(Boolean);

          if (productIds.length > 0) {
            const productsResponse = await fetch(
              "/api/admin/products?limit=100&status=active"
            );
            const productsData = await productsResponse.json();

            if (productsData.success) {
              const products = productsData.data?.products || [];
              const productMap: { product1?: Product; product2?: Product } = {};

              products.forEach((product: Product) => {
                if (product._id === activeHeroSection.feature_product_1) {
                  productMap.product1 = product;
                }
                if (product._id === activeHeroSection.feature_product_2) {
                  productMap.product2 = product;
                }
              });

              setFeaturedProducts(productMap);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching hero section data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHeroSectionData();
  }, []);

  if (loading) {
    return (
      <section className="bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="w-full h-[400px] bg-gray-200 rounded-lg animate-pulse" />
            </div>
            <div className="space-y-6">
              <div className="h-32 bg-gray-200 rounded-lg animate-pulse" />
              <div className="h-32 bg-gray-200 rounded-lg animate-pulse" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!heroSection) {
    return (
      <section className="bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <p className="text-gray-500">No hero section available</p>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Banner - Left Side */}
          <div className="lg:col-span-2">
            <div className="relative w-full h-[400px] rounded-lg overflow-hidden bg-gray-100">
              <img
                src={heroSection.banner_image}
                alt="Hero Banner"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right Side */}
          <div className="grid space-y-6">
            {/* Feature product 1 */}
            {featuredProducts.product1 ? (
              <Link href={`/products/${featuredProducts.product1.slug}`}>
                <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center space-x-4">
                    {featuredProducts.product1.images?.[0] && (
                      <img
                        src={featuredProducts.product1.images[0]}
                        alt={featuredProducts.product1.title}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 line-clamp-2">
                        {featuredProducts.product1.title}
                      </h3>
                      <div className="flex items-center space-x-2 mt-2">
                        {featuredProducts.product1.special_price ? (
                          <>
                            <span className="text-lg font-bold text-purple-600">
                              {formatCurrency(
                                featuredProducts.product1.special_price
                              )}
                            </span>
                            <span className="text-sm text-gray-500 line-through">
                              {formatCurrency(
                                featuredProducts.product1.regular_price
                              )}
                            </span>
                          </>
                        ) : (
                          <span className="text-lg font-bold text-purple-600">
                            {formatCurrency(
                              featuredProducts.product1.regular_price
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="bg-gray-100 rounded-2xl p-6 h-32 flex items-center justify-center">
                <p className="text-gray-500">No featured product available</p>
              </div>
            )}

            {/* Feature product 2 */}
            {featuredProducts.product2 ? (
              <Link href={`/products/${featuredProducts.product2.slug}`}>
                <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                  <div className="flex items-center space-x-4">
                    {featuredProducts.product2.images?.[0] && (
                      <img
                        src={featuredProducts.product2.images[0]}
                        alt={featuredProducts.product2.title}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800 line-clamp-2">
                        {featuredProducts.product2.title}
                      </h3>
                      <div className="flex items-center space-x-2 mt-2">
                        {featuredProducts.product2.special_price ? (
                          <>
                            <span className="text-lg font-bold text-purple-600">
                              {formatCurrency(
                                featuredProducts.product2.special_price
                              )}
                            </span>
                            <span className="text-sm text-gray-500 line-through">
                              {formatCurrency(
                                featuredProducts.product2.regular_price
                              )}
                            </span>
                          </>
                        ) : (
                          <span className="text-lg font-bold text-purple-600">
                            {formatCurrency(
                              featuredProducts.product2.regular_price
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="bg-gray-100 rounded-2xl p-6 h-32 flex items-center justify-center">
                <p className="text-gray-500">No featured product available</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
