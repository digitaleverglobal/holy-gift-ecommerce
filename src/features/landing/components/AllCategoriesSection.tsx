// import React, { useState, useEffect } from "react";
// import { Card, CardContent } from "@/components/ui/card";
// import { Badge } from "@/components/ui/badge";
// import { Button } from "@/components/ui/button";
// import { ChevronLeft, ChevronRight } from "lucide-react";
// import { categories } from "../data/mockData";

// export default function CategorySlider() {
//   const [currentIndex, setCurrentIndex] = useState(0);
//   const [itemsPerView, setItemsPerView] = useState(4);

//   // Responsive items per view
//   useEffect(() => {
//     const handleResize = () => {
//       if (window.innerWidth < 640) setItemsPerView(1);
//       else if (window.innerWidth < 768) setItemsPerView(2);
//       else if (window.innerWidth < 1024) setItemsPerView(3);
//       else setItemsPerView(4);
//     };

//     handleResize();
//     window.addEventListener("resize", handleResize);
//     return () => window.removeEventListener("resize", handleResize);
//   }, []);

//   const nextSlide = () => {
//     const maxIndex = Math.max(0, categories.length - itemsPerView);
//     setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
//   };

//   const prevSlide = () => {
//     const maxIndex = Math.max(0, categories.length - itemsPerView);
//     setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
//   };

//   const canGoPrev = currentIndex > 0;
//   const canGoNext =
//     currentIndex < Math.max(0, categories.length - itemsPerView);

//   if (categories.length === 0) {
//     return null;
//   }

//   return (
//     <section className="py-12 mt-10 bg-white">
//       <div className="container mx-auto px-4">
//         {/* <div className="text-center mb-8">
//           <h2 className="text-3xl font-bold text-gray-900 mb-4">
//             Shop by Category
//           </h2>
//           <p className="text-gray-600 max-w-2xl mx-auto">
//             Explore our wide range of art supplies organized by category to find
//             exactly what you need
//           </p>
//         </div> */}

//         <div className="relative">
//           <div className="overflow-hidden">
//             <div
//               className="flex transition-transform duration-500 ease-in-out gap-6"
//               style={{
//                 transform: `translateX(-${
//                   currentIndex * (100 / itemsPerView)
//                 }%)`,
//                 width: `${(categories.length / itemsPerView) * 100}%`,
//               }}
//             >
//               {categories.map((category) => (
//                 <div
//                   key={category.id}
//                   className="flex-shrink-0  max-w-72"
//                   style={{ width: `${100 / itemsPerView}%` }}
//                 >
//                   <Card className="group cursor-pointer hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 border-2 hover:border-emerald-200">
//                     <CardContent className="p-0">
//                       <div className="relative overflow-hidden">
//                         <img
//                           src={category.banners[0]}
//                           alt={category.title}
//                           className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
//                         />
//                         <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
//                         <div className="absolute bottom-4 left-4 right-4 text-white">
//                           <h3 className="font-bold text-lg mb-1">
//                             {category.title}
//                           </h3>
//                           <p className="text-sm opacity-90 line-clamp-2">
//                             {category.description}
//                           </p>
//                         </div>
//                         {category.subcategories.length > 0 && (
//                           <Badge className="absolute top-3 right-3 bg-emerald-600 text-white">
//                             {category.subcategories.length} items
//                           </Badge>
//                         )}
//                       </div>
//                       <div className="p-4">
//                         <div className="flex items-center justify-between">
//                           <span className="text-emerald-600 font-semibold group-hover:text-emerald-700 transition-colors">
//                             Explore Collection
//                           </span>
//                           <div className="transform group-hover:translate-x-1 transition-transform">
//                             →
//                           </div>
//                         </div>
//                       </div>
//                     </CardContent>
//                   </Card>
//                 </div>
//               ))}
//             </div>
//           </div>

//           {/* Navigation Buttons */}
//           {categories.length > itemsPerView && (
//             <>
//               <Button
//                 variant="outline"
//                 size="sm"
//                 className={`absolute left-4 top-1/2 transform -translate-y-1/2 bg-white shadow-lg z-10 transition-opacity ${
//                   !canGoPrev
//                     ? "opacity-50 cursor-not-allowed"
//                     : "hover:bg-gray-50"
//                 }`}
//                 onClick={prevSlide}
//                 disabled={!canGoPrev}
//               >
//                 <ChevronLeft className="h-4 w-4" />
//               </Button>
//               <Button
//                 variant="outline"
//                 size="sm"
//                 className={`absolute right-4 top-1/2 transform -translate-y-1/2 bg-white shadow-lg z-10 transition-opacity ${
//                   !canGoNext
//                     ? "opacity-50 cursor-not-allowed"
//                     : "hover:bg-gray-50"
//                 }`}
//                 onClick={nextSlide}
//                 disabled={!canGoNext}
//               >
//                 <ChevronRight className="h-4 w-4" />
//               </Button>
//             </>
//           )}

//           {/* Dots Indicator */}
//           {categories.length > itemsPerView && (
//             <div className="flex justify-center mt-6 space-x-2">
//               {Array.from({
//                 length: Math.ceil(categories.length / itemsPerView),
//               }).map((_, index) => (
//                 <button
//                   key={index}
//                   className={`w-2 h-2 rounded-full transition-all ${
//                     Math.floor(currentIndex / itemsPerView) === index
//                       ? "bg-emerald-600 w-6"
//                       : "bg-gray-300"
//                   }`}
//                   onClick={() => setCurrentIndex(index * itemsPerView)}
//                 />
//               ))}
//             </div>
//           )}
//         </div>
//       </div>
//     </section>
//   );
// }
import React, { useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import {
  Navigation,
  Pagination,
  Autoplay,
  EffectCoverflow,
} from "swiper/modules";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ArrowRight, Eye } from "lucide-react";
import { categories } from "../data/mockData";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "swiper/css/effect-coverflow";
import "swiper/css/autoplay";
import Image from "next/image";

export default function CategorySlider() {
  const swiperRef = useRef<any>(null);

  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-gradient-to-br from-gray-50 via-white to-gray-50 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-emerald-400 to-blue-500 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full blur-3xl"></div>
      </div>

      <div className="container mx-auto px-4     relative z-10">
        {/* Header Section */}
        <div className="text-center mb-12 ">
          <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Eye className="w-4 h-4" />
            Explore Categories
          </div>
          <h2 className="text-4xl md:text-5xl font-bold  mb-4 bg-gradient-to-r from-gray-900 via-emerald-700 to-gray-900 bg-clip-text text-transparent">
            Shop by Category
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg leading-relaxed">
            Discover our curated collection of premium art supplies, organized
            by category to help you find exactly what you need for your creative
            journey
          </p>
        </div>

        {/* Custom Navigation */}
        {/* <div className="flex justify-between items-center mb-8">
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              className="swiper-button-prev-custom group bg-white hover:bg-emerald-50 border-2 hover:border-emerald-200 transition-all duration-300 shadow-lg hover:shadow-xl"
              onClick={() => swiperRef.current?.slidePrev()}
            >
              <ChevronLeft className="h-4 w-4 group-hover:text-emerald-600 transition-colors" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="swiper-button-next-custom group bg-white hover:bg-emerald-50 border-2 hover:border-emerald-200 transition-all duration-300 shadow-lg hover:shadow-xl"
              onClick={() => swiperRef.current?.slideNext()}
            >
              <ChevronRight className="h-4 w-4 group-hover:text-emerald-600 transition-colors" />
            </Button>
          </div>

          <div className="swiper-pagination-custom flex gap-2"></div>
        </div> */}

        {/* Swiper Component */}
        <Swiper
          ref={swiperRef}
          modules={[Navigation, Pagination, Autoplay, EffectCoverflow]}
          spaceBetween={24}
          slidesPerView={1}
          centeredSlides={false}
          autoplay={{
            delay: 4000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          pagination={{
            el: ".swiper-pagination-custom",
            clickable: true,
            bulletClass:
              "w-2 h-2 bg-gray-300 rounded-full cursor-pointer transition-all duration-300",
            bulletActiveClass: "!bg-emerald-600 !w-8",
          }}
          breakpoints={{
            640: {
              slidesPerView: 1.5,
              spaceBetween: 20,
            },
            768: {
              slidesPerView: 2.5,
              spaceBetween: 24,
            },
            1024: {
              slidesPerView: 3.5,
              spaceBetween: 28,
            },
            1280: {
              slidesPerView: 4,
              spaceBetween: 32,
            },
          }}
          className="category-swiper"
        >
          {categories.map((category) => (
            <SwiperSlide key={category.id}>
              <Card className="group py-0 mb-4 cursor-pointer h-full bg-white hover:bg-gradient-to-br hover:from-white hover:to-emerald-50/30 transition-all duration-500 transform hover:-translate-y-3 hover:shadow-2xl border-0 shadow-lg hover:shadow-emerald-200/25 rounded-2xl overflow-hidden">
                <CardContent className="p-0 h-full">
                  <div className="relative overflow-hidden">
                    {/* Image Container */}
                    <div className="relative h-56 overflow-hidden">
                      <img
                        src={category.banners[0]}
                        alt={category.title}
                        className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110 group-hover:rotate-1"
                      />

                      {/* Gradient Overlays */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-70 group-hover:opacity-60 transition-opacity duration-300" />
                      <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                      {/* Category Badge */}
                      {category.subcategories.length > 0 && (
                        <Badge className="absolute top-4 right-4 bg-white/95 text-emerald-700 hover:bg-white transition-all duration-300 shadow-lg backdrop-blur-sm border-0 font-semibold">
                          {category.subcategories.length} items
                        </Badge>
                      )}

                      {/* Title and Description Overlay */}
                      {/* <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                        <h3 className="font-bold text-xl mb-2 group-hover:text-emerald-100 transition-colors duration-300">
                          {category.title}
                        </h3>
                        <p className="text-sm opacity-90 line-clamp-2 leading-relaxed group-hover:opacity-100 transition-opacity duration-300">
                          {category.description}
                        </p>
                      </div> */}
                    </div>

                    {/* Bottom Section */}
                    <div className="p-6 bg-gradient-to-r from-white to-gray-50/50 group-hover:from-emerald-50/50 group-hover:to-white transition-all duration-500">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-emerald-600 font-bold text-lg group-hover:text-emerald-700 transition-colors duration-300">
                            {category.title}
                          </span>
                          <span className="text-gray-500 text-sm group-hover:text-gray-600 transition-colors duration-300">
                            {category.subcategories.length} subcategories
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-emerald-600 group-hover:text-emerald-700 transition-all duration-300">
                          <span className="text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            View
                          </span>
                          <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center group-hover:bg-emerald-200 group-hover:scale-110 transition-all duration-300">
                            <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform duration-300" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* View All Categories Button */}
        {/* <div className="text-center mt-12">
          <Button
            size="lg"
            className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white px-8 py-6 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300 group"
          >
            View All Categories
            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform duration-300" />
          </Button>
        </div> */}
      </div>

      <style jsx>{`
        .category-swiper {
          padding-bottom: 20px;
        }

        .category-swiper .swiper-slide {
          height: auto;
        }

        .swiper-pagination-custom .swiper-pagination-bullet {
          margin: 0 4px;
        }
      `}</style>
    </section>
  );
}
