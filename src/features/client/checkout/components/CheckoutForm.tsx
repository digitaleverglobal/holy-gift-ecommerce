"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  User,
  Package,
  CreditCard,
  Loader2,
  MapPin,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { getFullUrl } from "@/lib/uploadToCloud";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";
import { DeliveryCharge, PaymentGateway } from "../types/checkoutTypes";

export function CheckoutForm() {
  const router = useRouter();
  const { items, getTotal, clearCart, sessionId } = useCartStore();

  const [isMounted, setIsMounted] = useState(false);
  const [orderForm, setOrderForm] = useState({
    userName: "",
    phoneNumber: "",
    address: "",
    district: "",
    thana: "",
    notes: "",
    courierOption: "",
    paymentMethod: "",
    agreeToTerms: false,
  });

  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryCharge[]>([]);
  const [loadingCharges, setLoadingCharges] = useState(false);
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [loadingGateways, setLoadingGateways] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [availableThanas, setAvailableThanas] = useState<string[]>([]);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);

  // Handle mount state
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Redirect if cart is empty
  useEffect(() => {
    if (isMounted && items.length === 0) {
      // toast.error("Your cart is empty");
      router.push("/");
    }
  }, [isMounted, items, router]);

  // Update available thanas when district changes
  useEffect(() => {
    if (orderForm.district) {
      setAvailableThanas(thanasByCity[orderForm.district] || []);
      if (
        orderForm.thana &&
        !thanasByCity[orderForm.district]?.includes(orderForm.thana)
      ) {
        setOrderForm((prev) => ({ ...prev, thana: "" }));
      }
    } else {
      setAvailableThanas([]);
    }
  }, [orderForm.district, orderForm.thana]);

  // Fetch delivery charges
  useEffect(() => {
    const fetchDeliveryCharges = async () => {
      setLoadingCharges(true);
      try {
        const res = await fetch("/api/delivery-charge", { cache: "no-store" });
        const json = await res.json();
        if (!json?.success) throw new Error(json?.error?.message || "Failed");
        setDeliveryOptions(json.data || []);
        // Auto-select first option if none selected
        if (!orderForm.courierOption && json.data?.length) {
          setOrderForm((prev) => ({
            ...prev,
            courierOption: json.data[0].location,
          }));
        }
      } catch (error) {
        console.error("Error fetching delivery charges:", error);
        toast.error("Failed to load delivery options");
      } finally {
        setLoadingCharges(false);
      }
    };

    fetchDeliveryCharges();
  }, []);

  // Fetch payment gateways
  useEffect(() => {
    const fetchGateways = async () => {
      setLoadingGateways(true);
      try {
        const res = await fetch("/api/gateway", { cache: "no-store" });
        const json = await res.json();
        if (!json?.success) throw new Error(json?.error?.message || "Failed");
        setGateways(json.data || []);
        // Auto-select first option if none selected
        if (!orderForm.paymentMethod && json.data?.length) {
          setOrderForm((prev) => ({
            ...prev,
            paymentMethod: json.data[0].type,
          }));
        }
      } catch (error) {
        console.error("Error fetching payment gateways:", error);
        toast.error("Failed to load payment methods");
      } finally {
        setLoadingGateways(false);
      }
    };

    fetchGateways();
  }, []);

  const validatePhoneNumber = (phone: string) => {
    const cleaned = phone.replace(/\D/g, "");
    const validPrefixes = ["013", "014", "015", "016", "017", "018", "019"];
    const isValid =
      cleaned.length === 11 &&
      validPrefixes.some((prefix) => cleaned.startsWith(prefix));
    return { isValid, cleaned };
  };

  const handlePlaceOrder = async () => {
    if (
      !orderForm.userName ||
      !orderForm.phoneNumber ||
      !orderForm.address ||
      !orderForm.district ||
      !orderForm.thana ||
      !orderForm.courierOption ||
      !orderForm.paymentMethod ||
      !orderForm.agreeToTerms
    ) {
      toast.error("Please fill in all required fields and agree to terms");
      return;
    }

    const validation = validatePhoneNumber(orderForm.phoneNumber);
    if (!validation.isValid) {
      toast.error("Please enter a valid Bangladesh mobile number");
      return;
    }

    if (orderForm.address.length < 5) {
      toast.error("Please enter a valid address (minimum 5 characters)");
      return;
    }

    setIsPlacingOrder(true);

    try {
      // Prepare order items from cart
      const orderItems = items.map((item) => ({
        product_variant_id: item.product_variant_id,
        quantity: item.quantity,
        unit_price:
          item.variant_special_price ||
          item.variant_price ||
          item.product_id.special_price ||
          item.product_id.regular_price,
      }));

      // Calculate subtotal
      const subtotal = items.reduce((total, item) => {
        const price =
          item.variant_special_price ||
          item.variant_price ||
          item.product_id.special_price ||
          item.product_id.regular_price;
        return total + price * item.quantity;
      }, 0);

      const payload = {
        phone: orderForm.phoneNumber,
        email: "",
        address: orderForm.address,
        district: orderForm.district,
        thana: orderForm.thana,
        name: orderForm.userName,
        items: orderItems,
        order_source: null,
        order_tag: null,
        customer_tag: null,
        order_status: "pending",
        payment_method: orderForm.paymentMethod,
        payment_status: "unpaid",
        subtotal: subtotal,
        delivery_location:
          orderForm.courierOption === "inside_dhaka"
            ? "inside_dhaka"
            : "outside_dhaka",
        notes: orderForm.notes || undefined,
      };

      // Get device fingerprint
      const fpPromise = FingerprintJS.load();
      const fp = await fpPromise;
      const result = await fp.get();

      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, device_id: result?.visitorId }),
      });

      const json = await res.json();

      if (!json?.success) {
        const errorMessage =
          json?.error?.details?.[0]?.message ||
          json?.error?.message ||
          "Failed to create order";
        toast.error(errorMessage);
        setIsPlacingOrder(false);
        return;
      }

      toast.success("Order placed successfully!");

      // Clear cart after successful order
      clearCart();

      // Redirect based on payment method
      if (orderForm.paymentMethod === "cod") {
        const orderId = json.data?.order?._id || json.data?._id;
        router.push(`/order-success?orderId=${orderId}`);
      } else if (json.data?.paymentUrl) {
        window.location.href = json.data.paymentUrl;
      } else {
        const orderId = json.data?.order?._id || json.data?._id;
        router.push(`/order-success?orderId=${orderId}`);
      }
    } catch (error: any) {
      console.error("Error placing order:", error);
      toast.error(error.message || "Failed to place order");
      setIsPlacingOrder(false);
    }
  };

  const subtotal = getTotal();
  const selectedDeliveryCharge = deliveryOptions.find(
    (opt) => opt.location === orderForm.courierOption,
  );
  const deliveryFee = selectedDeliveryCharge?.amount || 0;
  const total = subtotal + deliveryFee;

  // Show loading state until mounted to prevent hydration mismatch
  if (!isMounted) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 md:py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 md:py-8">
      {/* Header */}
      <div className="text-center mb-6 md:mb-8 flex flex-col items-center">
        <h1 className="text-2xl bg-gradient-to-br from-emerald-600 via-emerald-400 to-emerald-600 w-fit text-white sm:text-3xl font-bold px-2  mb-1 md:mb-2">
          Complete Your Order
        </h1>
        <p className="text-sm sm:text-base text-gray-600">
          Fill in your details to complete your purchase
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        {/* Left Column - Form */}
        <div className="lg:col-span-2 space-y-5 md:space-y-6">
          {/* Customer Information */}
          <Card className="gap-0">
            <CardHeader className="pb-3 md:pb-4">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <User className="w-4 h-4 md:w-5 md:h-5 text-blue-600" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 md:space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="userName">Full Name *</Label>
                  <Input
                    id="userName"
                    placeholder="Enter your full name"
                    value={orderForm.userName}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, userName: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone Number *</Label>
                  <div className="flex">
                    <div className="flex items-center px-3 bg-gray-100 border border-r-0 rounded-l-md">
                      <span className="text-sm font-medium">+88</span>
                    </div>
                    <Input
                      id="phoneNumber"
                      placeholder="018XX-XXX-XXX"
                      value={orderForm.phoneNumber}
                      onChange={(e) => {
                        const value = e.target.value;
                        const cleanValue = value.replace(/\D/g, "");
                        if (cleanValue.length <= 11) {
                          setOrderForm({
                            ...orderForm,
                            phoneNumber: cleanValue,
                          });
                        }
                        if (phoneError) setPhoneError(null);
                      }}
                      onBlur={() => {
                        if (orderForm.phoneNumber) {
                          const validation = validatePhoneNumber(
                            orderForm.phoneNumber,
                          );
                          if (!validation.isValid) {
                            setPhoneError("Please enter a valid mobile number");
                          }
                        }
                      }}
                      className={cn(
                        "rounded-l-none",
                        phoneError && "border-red-500",
                      )}
                      maxLength={11}
                    />
                  </div>
                  {phoneError && (
                    <p className="text-sm text-red-600">{phoneError}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card className="gap-0 bg-gradient-to-br from-gray-200 via-white to-gray-200">
            <CardHeader className="pb-3 md:pb-4">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <MapPin className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 md:space-y-4">
              <div className="space-y-2">
                <Label htmlFor="address">Street Address *</Label>
                <Textarea
                  id="address"
                  placeholder="House number, street name, area"
                  value={orderForm.address}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, address: e.target.value })
                  }
                  rows={3}
                  className="bg-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>District *</Label>
                  <Popover open={districtOpen} onOpenChange={setDistrictOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className="w-full justify-between bg-white"
                      >
                        {orderForm.district || "Select district"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search district..." />
                        <CommandEmpty>No district found.</CommandEmpty>
                        <CommandGroup className="max-h-64 overflow-auto">
                          {bangladeshCities.map((city) => (
                            <CommandItem
                              key={city}
                              value={city}
                              onSelect={(value) => {
                                setOrderForm({
                                  ...orderForm,
                                  district: value,
                                  thana: "", // Reset thana when district changes
                                  courierOption:
                                    value.toLowerCase() === "dhaka city" ||
                                    value.toLowerCase() === "dhaka sub-urban"
                                      ? "inside_dhaka"
                                      : "outside_dhaka",
                                });
                                setDistrictOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  orderForm.district === city
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {city}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Thana/Upazila *</Label>
                  <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        className="w-full justify-between"
                        disabled={!orderForm.district}
                      >
                        {orderForm.thana || "Select thana"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search thana..." />
                        <CommandEmpty>No thana found.</CommandEmpty>
                        <CommandGroup className="max-h-64 overflow-auto">
                          {availableThanas.map((thana) => (
                            <CommandItem
                              key={thana}
                              value={thana}
                              onSelect={(value) => {
                                setOrderForm({ ...orderForm, thana: value });
                                setThanaOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  orderForm.thana === thana
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {thana}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Options */}
          <Card className="gap-0">
            <CardHeader className="pb-3 md:pb-4">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <Package className="w-4 h-4 md:w-5 md:h-5 text-orange-600" />
                Delivery Method
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingCharges ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading delivery options...</span>
                </div>
              ) : deliveryOptions.length > 0 ? (
                <RadioGroup
                  value={orderForm.courierOption}
                  onValueChange={(value) =>
                    setOrderForm({ ...orderForm, courierOption: value })
                  }
                  className="grid md:grid-cols-2 gap-3"
                >
                  {deliveryOptions.map((opt) => (
                    <div
                      key={opt._id}
                      className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50"
                    >
                      <RadioGroupItem
                        value={opt.location}
                        id={`delivery-${opt._id}`}
                      />
                      <Label
                        htmlFor={`delivery-${opt._id}`}
                        className="flex-1 cursor-pointer flex justify-between"
                      >
                        <span className="font-medium">
                          {opt.location === "inside_dhaka"
                            ? "Inside Dhaka"
                            : "Outside Dhaka"}
                        </span>
                        <span className="font-semibold text-blue-600">
                          ৳{opt.amount}
                        </span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <p className="text-center text-gray-500 py-4">
                  No delivery options available
                </p>
              )}
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card className="gap-0 bg-gradient-to-br from-gray-200 via-white to-gray-200">
            <CardHeader className="pb-3 md:pb-4">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <CreditCard className="w-4 h-4 md:w-5 md:h-5 text-purple-600" />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="">
              {loadingGateways ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span className="text-sm text-gray-600">
                    Loading payment methods...
                  </span>
                </div>
              ) : gateways.length > 0 ? (
                <RadioGroup
                  value={orderForm.paymentMethod}
                  onValueChange={(value) =>
                    setOrderForm({ ...orderForm, paymentMethod: value })
                  }
                  className="space-y-2 md:space-y-0 grid md:grid-cols-3"
                >
                  {gateways.map((g) => (
                    <div
                      key={g.type}
                      className="flex items-center space-x-3 p-4 border bg-white border-gray-200 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      <RadioGroupItem value={g.type} id={`payment-${g.type}`} />
                      <Label
                        htmlFor={`payment-${g.type}`}
                        className="flex-1 cursor-pointer flex items-center gap-3"
                      >
                        <div className="w-8 h-8 flex items-center justify-center">
                          {g.type === "cod" && (
                            <Image
                              src="/cod.png"
                              alt="COD"
                              width={32}
                              height={32}
                              className="rounded"
                            />
                          )}
                          {g.type === "bkash" && (
                            <Image
                              src="/bkash.png"
                              alt="Bkash"
                              width={32}
                              height={32}
                              className="rounded"
                            />
                          )}
                          {g.type === "sslcommerz" && (
                            <Image
                              src="/sslcommerz.png"
                              alt="SSLCommerz"
                              width={32}
                              height={32}
                              className="rounded"
                            />
                          )}
                        </div>
                        <span className="font-medium text-gray-900">
                          {g.title}
                        </span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <p className="text-center text-gray-500 py-4">
                  No payment methods available
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Order Summary */}
        <div className="space-y-3 md:space-y-4 ">
          {/* Cart Items */}
          <Card className="gap-0 ">
            <CardHeader className="pb-2 md:pb-3">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <ShoppingBag className="w-4 h-4 md:w-5 md:h-5" />
                Order Summary ({items.length} items)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 md:space-y-3">
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {items.map((item) => {
                  const price =
                    item.variant_special_price ||
                    item.variant_price ||
                    item.product_id.special_price ||
                    item.product_id.regular_price;
                  const variantText = item.selected_attributes
                    ?.map((attr) => attr.item_name)
                    .join(" / ");

                  return (
                    <div
                      key={item.product_variant_id}
                      className="flex gap-2 sm:gap-3 p-2 sm:p-3 border rounded-lg"
                    >
                      <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded bg-gray-100 flex-shrink-0">
                        <Image
                          src={getFullUrl(
                            item.variant_image || item.product_id.images[0],
                          )}
                          alt={item.product_id.title}
                          fill
                          className="object-cover rounded"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm line-clamp-2">
                          {item.product_id.title}
                        </h4>
                        {variantText && (
                          <p className="text-xs text-gray-500 mt-1">
                            {variantText}
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-gray-600">
                            Qty: {item.quantity}
                          </span>
                          <span className="font-semibold text-sm">
                            ৳{(price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">
                    ৳{subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Delivery:</span>
                  <span className="font-medium">
                    {orderForm.courierOption
                      ? `৳${deliveryFee.toLocaleString()}`
                      : "TBD"}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="font-semibold">Total:</span>
                  <span className="font-bold text-lg text-blue-600">
                    ৳{total.toLocaleString()}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Terms and Place Order */}
          <Card className="gap-0 py-0">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-start gap-2">
                <Checkbox
                  id="terms"
                  checked={orderForm.agreeToTerms}
                  onCheckedChange={(checked) =>
                    setOrderForm({
                      ...orderForm,
                      agreeToTerms: checked as boolean,
                    })
                  }
                  className="mt-0.5"
                />
                <Label htmlFor="terms" className="text-sm cursor-pointer">
                  I agree to the{" "}
                  <a
                    href="/terms"
                    className="text-blue-600 hover:underline"
                    target="_blank"
                  >
                    Terms
                  </a>{" "}
                  and{" "}
                  <a
                    href="/privacy"
                    className="text-blue-600 hover:underline"
                    target="_blank"
                  >
                    Privacy Policy
                  </a>
                </Label>
              </div>

              <Button
                size="lg"
                className="w-full bg-gradient-to-br from-emerald-600 via-emerald-400 to-emerald-600 text-white hover:from-emerald-700 hover:via-emerald-500 hover:to-emerald-700"
                onClick={handlePlaceOrder}
                disabled={
                  isPlacingOrder ||
                  !orderForm.userName ||
                  !orderForm.phoneNumber ||
                  !orderForm.address ||
                  !orderForm.district ||
                  !orderForm.thana ||
                  !orderForm.courierOption ||
                  !orderForm.paymentMethod ||
                  !orderForm.agreeToTerms ||
                  !!phoneError
                }
              >
                {isPlacingOrder ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Placing Order...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5 mr-2" />
                    Place Order
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
