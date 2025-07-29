import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { categories } from "../data/mockData";
import { Badge } from "@/components/ui/badge";

export default function AllCategoriesSection() {
  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Shop by Category
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Explore our wide range of art supplies organized by category to find
            exactly what you need
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {categories.map((category) => (
            <Card
              key={category.id}
              className="group cursor-pointer hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 border-2 hover:border-emerald-200"
            >
              <CardContent className="p-0">
                <div className="relative overflow-hidden">
                  <img
                    src={category.banners[0]}
                    alt={category.title}
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <h3 className="font-bold text-lg mb-1">{category.title}</h3>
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
          ))}
        </div>
      </div>
    </section>
  );
}
