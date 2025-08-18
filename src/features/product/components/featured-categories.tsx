"use client";

import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  TrendingUp,
  Star,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState, useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import {
  Navigation,
  Pagination,
  Autoplay,
  EffectCoverflow,
} from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "swiper/css/effect-coverflow";
import Image from "next/image";
import { categories } from "../lib/mock-data";

const FloatingParticles = ({ isHovered }: { isHovered: boolean }) => {
  return (
    <AnimatePresence>
      {isHovered && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0, x: "50%", y: "50%" }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0, 1, 0],
                x: `${50 + (Math.random() - 0.5) * 100}%`,
                y: `${50 + (Math.random() - 0.5) * 100}%`,
              }}
              exit={{ opacity: 0, scale: 0 }}
              transition={{
                duration: 2,
                delay: i * 0.2,
                repeat: Infinity,
                repeatDelay: 1,
              }}
              className="absolute w-1 h-1 bg-white/60 rounded-full"
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
};

const CategoryCard = ({
  category,
  index,
}: {
  category: any;
  index: number;
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useTransform(mouseY, [-300, 300], [10, -10]);
  const rotateY = useTransform(mouseX, [-300, 300], [-10, 10]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    mouseX.set(event.clientX - centerX);
    mouseY.set(event.clientY - centerY);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setIsHovered(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 60, rotateX: -15 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{
        duration: 0.8,
        delay: index * 0.1,
        type: "spring",
        stiffness: 100,
        damping: 12,
      }}
      viewport={{ once: true }}
      style={{
        rotateX: rotateX,
        rotateY: rotateY,
        transformStyle: "preserve-3d",
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      whileHover={{ z: 50 }}
      className="group perspective-1000 w-full h-full"
    >
      <Link href={`/categories/${category.slug}`}>
        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm shadow-xl hover:shadow-2xl transition-all duration-700 group-hover:scale-[1.02] transform-gpu h-80 py-0">
          {/* Animated Background Gradient */}
          <motion.div
            className={`absolute inset-0 bg-gradient-to-br ${category.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}
          />

          {/* Floating Particles */}
          <FloatingParticles isHovered={isHovered} />

          {/* Shine Effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 transform translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"
            style={{ width: "50%" }}
          />

          <CardContent className="p-0 relative h-full">
            <div className="relative overflow-hidden rounded-lg h-full">
              {/* Main Image Container */}
              <motion.div
                className="relative h-full overflow-hidden"
                whileHover={{ scale: 1.1 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              >
                <Image
                  src={category.banners[0] || "/placeholder.svg"}
                  alt={category.title}
                  width={500}
                  height={500}
                  className="w-full h-full object-cover transition-all duration-700 group-hover:brightness-110"
                />

                {/* Multi-layered Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${category.color} opacity-20 group-hover:opacity-40 transition-opacity duration-500`}
                />

                {/* Animated Border */}
                <motion.div
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  transition={{ duration: 2, delay: index * 0.1 }}
                  className="absolute inset-2"
                >
                  <svg className="absolute inset-0 w-full h-full">
                    <rect
                      x="0"
                      y="0"
                      width="100%"
                      height="100%"
                      fill="none"
                      stroke={category.accent}
                      strokeWidth="2"
                      strokeDasharray="20,10"
                      className="opacity-0 group-hover:opacity-60 transition-opacity duration-500"
                    />
                  </svg>
                </motion.div>
              </motion.div>

              {/* Content Overlay */}
              <div className="absolute inset-0 p-6 flex flex-col justify-end">
                {/* Stats Badge */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 + 0.3 }}
                  className="absolute top-4 left-4 bg-white/20 backdrop-blur-md rounded-full px-3 py-1 border border-white/30"
                >
                  <div className="flex items-center gap-1 text-white text-xs font-medium">
                    <TrendingUp className="w-3 h-3" />
                    <span>{category.productCount}</span>
                  </div>
                </motion.div>

                {/* Premium Badge */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 + 0.4 }}
                  className="absolute top-4 right-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full p-2"
                >
                  <Star className="w-3 h-3 text-white fill-white" />
                </motion.div>

                {/* Main Content */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 + 0.5 }}
                  className="space-y-3"
                >
                  {/* Category Name */}
                  <motion.h3
                    className="text-2xl font-bold text-white tracking-tight"
                    whileHover={{ scale: 1.05 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    {category.title}
                  </motion.h3>

                  {/* Description */}
                  <motion.p
                    className="text-white/90 text-sm leading-relaxed"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: index * 0.1 + 0.6 }}
                  >
                    {category.description}
                  </motion.p>

                  {/* CTA Button */}
                  <motion.div
                    className="flex items-center gap-2 text-white group-hover:text-accent transition-all duration-300"
                    whileHover={{ x: 5 }}
                  >
                    <motion.span
                      className="text-sm font-medium"
                      whileHover={{
                        textShadow: "0 0 8px rgba(255,255,255,0.8)",
                      }}
                    >
                      Explore Collection
                    </motion.span>
                    <motion.div
                      animate={{ x: isHovered ? 5 : 0 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </motion.div>
                    <motion.div
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{
                        scale: isHovered ? 1 : 0,
                        rotate: isHovered ? 0 : -180,
                      }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <Sparkles className="w-4 h-4 text-yellow-400" />
                    </motion.div>
                  </motion.div>

                  {/* Progress Bar */}
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: "100%" }}
                    transition={{ delay: index * 0.1 + 0.8, duration: 1 }}
                    className="h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent rounded-full"
                  />
                </motion.div>
              </div>
            </div>
          </CardContent>

          {/* Glow Effect */}
          <motion.div
            className="absolute -inset-0.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10"
            style={{
              background: `linear-gradient(45deg, ${category.accent}20, transparent, ${category.accent}20)`,
              filter: "blur(10px)",
            }}
          />
        </Card>
      </Link>
    </motion.div>
  );
};

export function FeaturedCategories() {
  const swiperRef = useRef<SwiperType>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const handlePrev = () => {
    swiperRef.current?.slidePrev();
  };

  const handleNext = () => {
    swiperRef.current?.slideNext();
  };

  return (
    <section className="relative py-20 lg:py-20 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-slate-100" />
      <motion.div
        animate={{
          background: [
            "radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)",
            "radial-gradient(circle at 80% 50%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)",
            "radial-gradient(circle at 40% 80%, rgba(34, 197, 94, 0.1) 0%, transparent 50%)",
            "radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)",
          ],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Header Section */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
            Discover by Category
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore our meticulously curated collections designed to elevate
            your lifestyle with premium quality.
          </p>
        </motion.div>

        {/* Navigation Controls */}
        <div className="flex justify-between items-center mb-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex items-center gap-2 text-sm text-gray-600"
          >
            <span>Swipe to explore</span>
            <motion.div
              animate={{ x: [0, 5, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <ArrowRight className="w-4 h-4" />
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex gap-2"
          >
            <motion.button
              onClick={handlePrev}
              disabled={isBeginning}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className={`p-3 rounded-full border-2 transition-all duration-300 ${
                isBeginning
                  ? "border-gray-200 text-gray-400 cursor-not-allowed"
                  : "border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300"
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.button>
            <motion.button
              onClick={handleNext}
              disabled={isEnd}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className={`p-3 rounded-full border-2 transition-all duration-300 ${
                isEnd
                  ? "border-gray-200 text-gray-400 cursor-not-allowed"
                  : "border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300"
              }`}
            >
              <ChevronRight className="w-5 h-5" />
            </motion.button>
          </motion.div>
        </div>

        {/* Swiper Container */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          viewport={{ once: true }}
          className="relative"
        >
          <Swiper
            modules={[Navigation, Pagination, Autoplay, EffectCoverflow]}
            spaceBetween={32}
            slidesPerView={1}
            centeredSlides={false}
            autoplay={{
              delay: 4000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            speed={800}
            breakpoints={{
              640: {
                slidesPerView: 2,
                spaceBetween: 24,
              },
              768: {
                slidesPerView: 2.5,
                spaceBetween: 28,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 32,
              },
              1280: {
                slidesPerView: 3.5,
                spaceBetween: 36,
              },
              1536: {
                slidesPerView: 4,
                spaceBetween: 40,
              },
            }}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => {
              setIsBeginning(swiper.isBeginning);
              setIsEnd(swiper.isEnd);
            }}
            className="!overflow-visible"
          >
            {categories.map((category, index) => (
              <SwiperSlide key={category.id} className="!h-auto">
                <CategoryCard category={category} index={index} />
              </SwiperSlide>
            ))}
          </Swiper>
        </motion.div>

        {/* Pagination Dots */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="flex justify-center mt-12 gap-2"
        >
          {categories.map((_, index) => (
            <motion.div
              key={index}
              className="w-2 h-2 rounded-full bg-gray-300"
              whileHover={{ scale: 1.2 }}
              animate={{
                backgroundColor: index === 0 ? "#3B82F6" : "#D1D5DB",
              }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </motion.div>

        {/* Bottom CTA */}
        {/* <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1 }}
          viewport={{ once: true }}
          className="text-center mt-20"
        >
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <span className="font-medium">View All Categories</span>
            <motion.div
              animate={{ x: [0, 5, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              <ArrowRight className="w-5 h-5" />
            </motion.div>
          </motion.div>
        </motion.div> */}
      </div>
    </section>
  );
}

// "use client";

// import { Card, CardContent } from "@/components/ui/card";
// import Link from "next/link";
// import { motion } from "framer-motion";
// import { ArrowRight } from "lucide-react";
// import { categories } from "../lib/product-data";

// export function FeaturedCategories() {
//   return (
//     <section className="py-16 lg:py-24 bg-muted/30">
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//         <motion.div
//           initial={{ opacity: 0, y: 20 }}
//           whileInView={{ opacity: 1, y: 0 }}
//           transition={{ duration: 0.6 }}
//           viewport={{ once: true }}
//           className="text-center mb-12"
//         >
//           <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
//             Shop by Category
//           </h2>
//           <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
//             Discover our carefully curated categories, each filled with premium
//             products selected just for you.
//           </p>
//         </motion.div>

//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
//           {categories.map((category, index) => (
//             <motion.div
//               key={category.id}
//               initial={{ opacity: 0, y: 30 }}
//               whileInView={{ opacity: 1, y: 0 }}
//               transition={{ duration: 0.6, delay: index * 0.1 }}
//               viewport={{ once: true }}
//               whileHover={{ y: -5 }}
//             >
//               <Link href={`/categories/${category.slug}`}>
//                 <Card className="group overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 ">
//                   <CardContent className="p-0">
//                     <div className="relative overflow-hidden">
//                       <img
//                         src={category.image || "/placeholder.svg"}
//                         alt={category.title}
//                         className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
//                       />
//                       <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
//                       <div className="absolute bottom-4 left-4 right-4">
//                         <h3 className="text-xl font-bold text-white mb-1">
//                           {category.title}
//                         </h3>
//                         <p className="text-white/80 text-sm mb-2">
//                           {category.productCount} products
//                         </p>
//                         <div className="flex items-center text-white text-sm group-hover:text-accent transition-colors">
//                           <span>Shop now</span>
//                           <ArrowRight className="ml-1 w-4 h-4 transition-transform group-hover:translate-x-1" />
//                         </div>
//                       </div>
//                     </div>
//                   </CardContent>
//                 </Card>
//               </Link>
//             </motion.div>
//           ))}
//         </div>
//       </div>
//     </section>
//   );
// }
