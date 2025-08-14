"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Star,
  Heart,
  Share2,
  Truck,
  Shield,
  RotateCcw,
  User,
  Package,
  CreditCard,
  Phone,
  CircleUserRound,
  MapPinHouse,
  Rocket,
  HandCoins,
  Landmark,
  Smartphone,
} from "lucide-react";
import { motion } from "framer-motion";
import { Product, ProductVariant } from "../types/product";
import { categories } from "../lib/product-data";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { ProductImageGallery } from "./product-image-gallery";
import { ProductVariantSelector } from "./product-variant-selector";

interface ProductDetailsProps {
  product: Product;
}

export function ProductDetails({ product }: ProductDetailsProps) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(
    product.variants[0]
  );
  const [quantity, setQuantity] = useState(1);

  // Order form state
  const [orderForm, setOrderForm] = useState({
    userName: "",
    phoneNumber: "",
    address: "",
    courierOption: "",
    paymentMethod: "",
    agreeToTerms: false,
  });

  const category = categories.find((c) => c.slug === product.category);

  // Dynamic content based on selected variant
  const currentPrice = selectedVariant.price;
  const currentImage = selectedVariant.image;
  const isOnSale = currentPrice < product.basePrice;

  // Enhanced product name and description based on variant
  const enhancedName = useMemo(() => {
    let name = product.name;
    if (selectedVariant.color && selectedVariant.size) {
      name = `${product.name} - ${selectedVariant.color} (${selectedVariant.size})`;
    } else if (selectedVariant.color) {
      name = `${product.name} - ${selectedVariant.color}`;
    } else if (selectedVariant.size) {
      name = `${product.name} - ${selectedVariant.size}`;
    }
    return name;
  }, [product.name, selectedVariant]);

  const enhancedDescription = useMemo(() => {
    let description = product.description;

    // Add variant-specific descriptions
    if (selectedVariant.color === "Blue" && product.id === "1") {
      description =
        "Premium noise-cancelling wireless headphones in stunning blue finish with 30-hour battery life and crystal-clear audio quality. The blue variant features enhanced bass response.";
    } else if (selectedVariant.color === "Gray" && product.id === "2") {
      description =
        "Soft, breathable cotton t-shirt in sophisticated gray. Made from 100% organic cotton with a modern fit that's perfect for both casual and semi-formal occasions.";
    } else if (selectedVariant.size === "Outdoor" && product.id === "3") {
      description =
        "1080p HD security camera with night vision, motion detection, and smartphone app integration. The outdoor variant features weatherproof housing and enhanced night vision capabilities.";
    } else if (selectedVariant.color === "Pink" && product.id === "5") {
      description =
        "Non-slip yoga mat made from eco-friendly materials in energizing pink. 6mm thick for optimal comfort and support. The pink variant includes alignment guides for better posture.";
    }

    return description;
  }, [product.description, selectedVariant, product.id]);

  const totalPrice = currentPrice * quantity;
  const courierFee = orderForm.courierOption === "outside-dhaka" ? 120 : 60;
  const finalTotal = totalPrice + courierFee;

  const handleOrderFormChange = (field: string, value: string | boolean) => {
    setOrderForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePlaceOrder = () => {
    if (
      !orderForm.userName ||
      !orderForm.phoneNumber ||
      !orderForm.address ||
      !orderForm.courierOption ||
      !orderForm.paymentMethod ||
      !orderForm.agreeToTerms
    ) {
      alert(
        "Please fill in all required fields and agree to terms and conditions."
      );
      return;
    }

    // Handle order placement logic here
    console.log("Order placed:", {
      product: enhancedName,
      variant: selectedVariant,
      quantity,
      totalPrice: finalTotal,
      orderForm,
    });
    alert("Order placed successfully! We will contact you soon.");
  };

  return (
    <div className="py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Categories", href: "/categories" },
            {
              label: category?.name || "Products",
              href: `/categories/${product.category}`,
            },
            { label: product.name, href: `/products/${product.id}` },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-8">
          {/* Product Images */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <ProductImageGallery
              images={[
                currentImage,
                ...product.images.filter((img) => img !== currentImage),
              ]}
              productName={enhancedName}
            />
          </motion.div>

          {/* Product Info */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="space-y-6"
          >
            {/* Rating */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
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
              <span className="text-sm text-muted-foreground">
                {product.rating} rating
              </span>
            </div>

            {/* Product Name */}
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                {enhancedName}
              </h1>
              <div className="flex items-center space-x-2">
                {product.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Price */}
            <div className="flex items-center space-x-4">
              <span className="text-3xl font-bold text-foreground">
                ${currentPrice}
              </span>
              {isOnSale && (
                <span className="text-xl text-muted-foreground line-through">
                  ${product.basePrice}
                </span>
              )}
              {isOnSale && (
                <Badge className="bg-destructive text-destructive-foreground">
                  Save ${product.basePrice - currentPrice}
                </Badge>
              )}
            </div>

            {/* Description */}
            <p className="text-muted-foreground leading-relaxed">
              {enhancedDescription}
            </p>

            {/* Variant Selector */}
            <ProductVariantSelector
              variants={product.variants}
              selectedVariant={selectedVariant}
              onVariantChange={setSelectedVariant}
            />

            {/* Quantity */}
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <label htmlFor="quantity" className="text-sm font-medium">
                  Quantity:
                </label>
                <div className="flex items-center border rounded-md">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    -
                  </Button>
                  <span className="px-4 py-2 text-sm">{quantity}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setQuantity(Math.min(selectedVariant.stock, quantity + 1))
                    }
                    disabled={quantity >= selectedVariant.stock}
                  >
                    +
                  </Button>
                </div>
                <span className="text-sm text-muted-foreground">
                  {selectedVariant.stock} in stock
                </span>
              </div>

              <div className="flex space-x-4">
                <Button variant="outline" size="lg">
                  <Heart className="w-5 h-5" />
                </Button>
                <Button variant="outline" size="lg">
                  <Share2 className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Features */}
            <Card>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Truck className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Fast Delivery</p>
                      <p className="text-xs text-muted-foreground">
                        Within Dhaka 1-2 days
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                      <Shield className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Quality Guarantee</p>
                      <p className="text-xs text-muted-foreground">
                        100% authentic
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-chart-3/10 rounded-full flex items-center justify-center">
                      <RotateCcw className="w-5 h-5 text-chart-3" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Easy Returns</p>
                      <p className="text-xs text-muted-foreground">
                        7-day return policy
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <Separator className="my-12" />

        {/* Order Form */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="max-w-4xl mx-auto"
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-center">
                Place Your Order
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Customer Information */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Customer Information
                  </h3>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="userName">
                        <CircleUserRound className="w-5 h-5" /> Full Name *
                      </Label>
                      <Input
                        id="userName"
                        value={orderForm.userName}
                        onChange={(e) =>
                          handleOrderFormChange("userName", e.target.value)
                        }
                        placeholder="Enter your full name"
                        className="mt-1"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phoneNumber">
                        <Phone className="w-5 h-5" />
                        Phone Number *
                      </Label>
                      <Input
                        id="phoneNumber"
                        value={orderForm.phoneNumber}
                        onChange={(e) =>
                          handleOrderFormChange("phoneNumber", e.target.value)
                        }
                        placeholder="Enter your phone number"
                        className="mt-1"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address">
                        <MapPinHouse className="w-5 h-5" />
                        Delivery Address *
                      </Label>
                      <Textarea
                        id="address"
                        value={orderForm.address}
                        onChange={(e) =>
                          handleOrderFormChange("address", e.target.value)
                        }
                        placeholder="Enter your complete delivery address"
                        className="mt-1"
                        rows={3}
                      />
                    </div>
                  </div>

                  {/* Courier Selection */}
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Package className="w-4 h-4" />
                      Courier Options *
                    </h4>
                    <div className="grid grid-cols-1 gap-3">
                      <Card
                        className={`cursor-pointer transition-all ${
                          orderForm.courierOption === "inside-dhaka"
                            ? "ring-2 ring-primary"
                            : ""
                        }`}
                        onClick={() =>
                          handleOrderFormChange("courierOption", "inside-dhaka")
                        }
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div>
                                <Truck className="text-primary" />
                              </div>
                              <div>
                                <p className="font-medium">Inside Dhaka</p>
                                <p className="text-sm text-muted-foreground">
                                  1-2 business days
                                </p>
                              </div>
                            </div>
                            <p className="font-bold">৳60</p>
                          </div>
                        </CardContent>
                      </Card>

                      <Card
                        className={`cursor-pointer transition-all ${
                          orderForm.courierOption === "outside-dhaka"
                            ? "ring-2 ring-primary"
                            : ""
                        }`}
                        onClick={() =>
                          handleOrderFormChange(
                            "courierOption",
                            "outside-dhaka"
                          )
                        }
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div>
                                <Rocket className="text-primary" />
                              </div>
                              <div>
                                <p className="font-medium">Outside Dhaka</p>
                                <p className="text-sm text-muted-foreground">
                                  3-5 business days
                                </p>
                              </div>
                            </div>
                            <p className="font-bold">৳120</p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      Payment Method *
                    </h4>
                    <div className="grid grid-cols-1 gap-3">
                      <Card
                        className={`cursor-pointer transition-all ${
                          orderForm.paymentMethod === "cash-on-delivery"
                            ? "ring-2 ring-primary"
                            : ""
                        }`}
                        onClick={() =>
                          handleOrderFormChange(
                            "paymentMethod",
                            "cash-on-delivery"
                          )
                        }
                      >
                        <CardContent className="p-4 flex items-center space-x-4">
                          <div>
                            <HandCoins className="text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">Cash on Delivery</p>
                            <p className="text-sm text-muted-foreground">
                              Pay when you receive the product
                            </p>
                          </div>
                        </CardContent>
                      </Card>

                      <Card
                        className={`cursor-pointer transition-all ${
                          orderForm.paymentMethod === "ssl-commerze"
                            ? "ring-2 ring-primary"
                            : ""
                        }`}
                        onClick={() =>
                          handleOrderFormChange("paymentMethod", "ssl-commerze")
                        }
                      >
                        <CardContent className="p-4 flex items-center space-x-4">
                          <div>
                            <Landmark className="text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">SSL Commerze</p>
                            <p className="text-sm text-muted-foreground">
                              Secure online payment
                            </p>
                          </div>
                        </CardContent>
                      </Card>

                      <Card
                        className={`cursor-pointer transition-all ${
                          orderForm.paymentMethod === "bkash"
                            ? "ring-2 ring-primary"
                            : ""
                        }`}
                        onClick={() =>
                          handleOrderFormChange("paymentMethod", "bkash")
                        }
                      >
                        <CardContent className="p-4 flex items-center space-x-4">
                          <div>
                            <Smartphone className="text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">bKash</p>
                            <p className="text-sm text-muted-foreground">
                              Mobile financial service
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold">Order Summary</h3>

                  <Card>
                    <CardContent className="p-6 space-y-4">
                      <div className="flex items-center space-x-4">
                        <img
                          src={currentImage || "/placeholder.svg"}
                          alt={enhancedName}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium line-clamp-2">
                            {enhancedName}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {selectedVariant.color &&
                              `Color: ${selectedVariant.color}`}
                            {selectedVariant.color &&
                              selectedVariant.size &&
                              " • "}
                            {selectedVariant.size &&
                              `Size: ${selectedVariant.size}`}
                          </p>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Price per item:</span>
                          <span>${currentPrice}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Quantity:</span>
                          <span>{quantity}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Subtotal:</span>
                          <span>${totalPrice.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Delivery Fee:</span>
                          <span>৳{courierFee}</span>
                        </div>

                        <Separator />

                        <div className="flex justify-between font-bold text-lg">
                          <span>Total:</span>
                          <span>
                            ${totalPrice.toFixed(2)} + ৳{courierFee}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Terms and Conditions */}
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="terms"
                      checked={orderForm.agreeToTerms}
                      onCheckedChange={(checked) =>
                        handleOrderFormChange(
                          "agreeToTerms",
                          checked as boolean
                        )
                      }
                    />
                    <Label htmlFor="terms" className="text-sm leading-relaxed">
                      I agree to the{" "}
                      <a href="/terms" className="text-primary hover:underline">
                        Terms and Conditions
                      </a>{" "}
                      and{" "}
                      <a
                        href="/privacy"
                        className="text-primary hover:underline"
                      >
                        Privacy Policy
                      </a>
                    </Label>
                  </div>

                  {/* Place Order Button */}
                  <Button
                    size="lg"
                    className="w-full"
                    onClick={handlePlaceOrder}
                    disabled={
                      !orderForm.userName ||
                      !orderForm.phoneNumber ||
                      !orderForm.address ||
                      !orderForm.courierOption ||
                      !orderForm.paymentMethod ||
                      !orderForm.agreeToTerms
                    }
                  >
                    Confirm Order
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
