import React, { useState } from "react";
import {
  Home,
  Grid3X3,
  User,
  UserCircle,
  ShoppingCart,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { categories, Category } from "../data/mockData";

interface MobileBottomNavProps {
  isLoggedIn: boolean;
  selectedCategory: Category;
  setSelectedCategory: (category: Category) => void;
  setCurrentBannerIndex: (index: number) => void;
}

export default function MobileBottomNav({
  isLoggedIn,
  selectedCategory,
  setSelectedCategory,
  setCurrentBannerIndex,
}: MobileBottomNavProps) {
  const [selectedSubcategory, setSelectedSubcategory] =
    useState<Category | null>(null);
  const [showSubcategories, setShowSubcategories] = useState(false);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg md:hidden z-40">
      <div className="grid grid-cols-3 h-16">
        <button className="flex flex-col items-center justify-center space-y-1 text-gray-600 hover:text-emerald-600 transition-colors">
          <Home className="h-5 w-5" />
          <span className="text-xs">Home</span>
        </button>

        <Sheet>
          <SheetTrigger asChild>
            <button className="flex flex-col items-center justify-center space-y-1 text-gray-600 hover:text-emerald-600 transition-colors">
              <Grid3X3 className="h-5 w-5" />
              <span className="text-xs">Categories</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[80vh]">
            <SheetHeader>
              <SheetTitle className="text-emerald-600">
                {showSubcategories
                  ? selectedSubcategory?.title || "Subcategories"
                  : "All Categories"}
              </SheetTitle>
            </SheetHeader>

            {!showSubcategories ? (
              <div className="mt-6 grid grid-cols-2 gap-4 overflow-y-auto h-full pb-20">
                {categories.map((category) => (
                  <Card
                    key={category.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => {
                      if (category.subcategories.length > 0) {
                        setSelectedSubcategory(category);
                        setShowSubcategories(true);
                      } else {
                        setSelectedCategory(category);
                        setCurrentBannerIndex(0);
                      }
                    }}
                  >
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-2">
                        {category.title}
                      </h3>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {category.description}
                      </p>
                      {category.subcategories.length > 0 && (
                        <Badge className="mt-2 bg-emerald-100 text-emerald-600">
                          {category.subcategories.length} items
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="mt-6 space-y-4 overflow-y-auto h-full pb-20">
                <Button
                  variant="outline"
                  onClick={() => setShowSubcategories(false)}
                  className="mb-4"
                >
                  ← Back to Categories
                </Button>
                {selectedSubcategory?.subcategories.map((subcategory) => (
                  <Card
                    key={subcategory.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => {
                      console.log(`Navigate to ${subcategory.title} page`);
                    }}
                  >
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-2">
                        {subcategory.title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {subcategory.description}
                      </p>
                      <div className="flex justify-between items-center mt-3">
                        <Badge className="bg-emerald-100 text-emerald-600">
                          View Products
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </SheetContent>
        </Sheet>

        <button className="flex flex-col items-center justify-center space-y-1 text-gray-600 hover:text-emerald-600 relative transition-colors">
          {isLoggedIn ? (
            <>
              <UserCircle className="h-5 w-5" />
              <span className="text-xs">Profile</span>
            </>
          ) : (
            <>
              <User className="h-5 w-5" />
              <span className="text-xs">Login</span>
            </>
          )}
          <ShoppingCart className="h-4 w-4 absolute -top-1 -right-1" />
          <Badge className="absolute -top-2 -right-2 h-4 w-4 rounded-full bg-emerald-600 text-xs">
            3
          </Badge>
        </button>
      </div>
    </div>
  );
}
