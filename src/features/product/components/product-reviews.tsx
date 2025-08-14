"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Star, ThumbsUp } from "lucide-react";
import { Product } from "../types/product";

interface ProductReviewsProps {
  product: Product;
}

// Mock review data
const mockReviews = [
  {
    id: "1",
    author: "Sarah M.",
    rating: 5,
    date: "2024-01-15",
    title: "Excellent quality!",
    content:
      "Really impressed with the build quality and performance. Exactly as described and arrived quickly.",
    helpful: 12,
    verified: true,
  },
  {
    id: "2",
    author: "Mike R.",
    rating: 4,
    date: "2024-01-10",
    title: "Good value for money",
    content:
      "Solid product overall. Minor issues with setup but customer service was helpful.",
    helpful: 8,
    verified: true,
  },
  {
    id: "3",
    author: "Emma L.",
    rating: 5,
    date: "2024-01-05",
    title: "Love it!",
    content:
      "Perfect for my needs. The quality exceeded my expectations and it looks great too.",
    helpful: 15,
    verified: false,
  },
];

export function ProductReviews({ product }: ProductReviewsProps) {
  const ratingDistribution = [
    { stars: 5, count: 89, percentage: 70 },
    { stars: 4, count: 32, percentage: 25 },
    { stars: 3, count: 5, percentage: 4 },
    { stars: 2, count: 1, percentage: 1 },
    { stars: 1, count: 1, percentage: 0 },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-6">
          Customer Reviews
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Rating Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Overall Rating</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center mb-6">
                <div className="text-4xl font-bold text-foreground mb-2">
                  {product.rating}
                </div>
                <div className="flex items-center justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < Math.floor(product.rating)
                          ? "text-yellow-400 fill-current"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  {product.reviewCount} reviews
                </p>
              </div>

              <div className="space-y-2">
                {ratingDistribution.map((item) => (
                  <div
                    key={item.stars}
                    className="flex items-center space-x-2 text-sm"
                  >
                    <span className="w-8">{item.stars}★</span>
                    <Progress value={item.percentage} className="flex-1" />
                    <span className="w-8 text-muted-foreground">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Reviews List */}
          <div className="lg:col-span-2 space-y-4">
            {mockReviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium">{review.author}</span>
                        {review.verified && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < review.rating
                                  ? "text-yellow-400 fill-current"
                                  : "text-gray-300"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {review.date}
                        </span>
                      </div>
                    </div>
                  </div>

                  <h4 className="font-medium mb-2">{review.title}</h4>
                  <p className="text-muted-foreground mb-4">{review.content}</p>

                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground"
                    >
                      <ThumbsUp className="w-4 h-4 mr-1" />
                      Helpful ({review.helpful})
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="text-center">
              <Button variant="outline">Load More Reviews</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
