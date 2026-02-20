"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Eye,
  EyeOff,
  Loader2,
  User,
  Phone,
  Mail,
  Lock,
  MapPin,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ISiteConfig } from "@/features/admin/content-management/types/navbar.types";
import { getFullUrl } from "@/lib/uploadToCloud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";
import { validatePhoneNumber } from "@/features/client/product/util";
import { registrationSchema } from "../validation/customer.auth.vailadtion";
import { signIn } from "next-auth/react";

type RegistrationFormData = z.infer<typeof registrationSchema>;

export default function RegistrationForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [availableThanas, setAvailableThanas] = useState<string[]>([]);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);
  const [siteConfig, setSiteConfig] = useState<ISiteConfig | null>(null);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      agreeTerms: false,
      email: "",
    },
  });

  const selectedDistrict = watch("district");
  const selectedThana = watch("thana");

  // Fetch site config on component mount
  useEffect(() => {
    const fetchSiteConfig = async () => {
      try {
        const response = await fetch(
          "/api/admin/content-management/site-config",
        );
        if (response.ok) {
          const data = await response.json();
          if (data.status && data.data?.site_config) {
            setSiteConfig(data.data.site_config);
          }
        }
      } catch (error) {
        console.error("Error fetching site config:", error);
      }
    };

    fetchSiteConfig();
  }, []);

  // Update available thanas when district changes
  useEffect(() => {
    if (selectedDistrict) {
      setAvailableThanas(thanasByCity[selectedDistrict] || []);
      // Reset thana selection when district changes
      if (
        selectedThana &&
        !thanasByCity[selectedDistrict]?.includes(selectedThana)
      ) {
        setValue("thana", "");
      }
    } else {
      setAvailableThanas([]);
    }
  }, [selectedDistrict, selectedThana, setValue]);

  const onSubmit = async (data: RegistrationFormData) => {
    setIsLoading(true);
    try {
      // Clean phone number
      const phoneValidation = validatePhoneNumber(data.phone);
      const cleanPhone = phoneValidation.cleanPhone;

      const response = await fetch("/api/customer/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          phone: cleanPhone,
          email: data.email || undefined,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast.success("Registration successful! Please login to continue.");
        router.push("/login");
      } else {
        const errorMessage =
          result.error?.message || result.message || "Registration failed";
        toast.error(errorMessage);
      }
    } catch (error: any) {
      toast.error(error?.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setIsGoogleLoading(true);
    try {
      await signIn("google", {
        callbackUrl: "/customer/dashboard/profile",
        redirect: true,
      });
    } catch (error: any) {
      toast.error("Google sign-up failed. Please try again.");
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="w-full">
        <div className="grid lg:grid-cols-5 min-h-screen">
          {/* Left Side - Image (hidden on mobile) */}
          <div className="hidden lg:flex lg:flex-col lg:justify-center lg:items-center relative overflow-hidden lg:col-span-3">
            <div className="absolute inset-0 bg-[url('/loginpattern.jpg')] bg-cover bg-center"></div>

            {/* Brand Content */}
            <div className="relative z-10 bg-white/70 backdrop-blur-md rounded-2xl shadow-2xl p-8 border border-white/30 ring-1 ring-black/5 before:absolute before:inset-0 before:rounded-2xl before:bg-gradient-to-br before:from-white/20 before:to-transparent before:pointer-events-none  overflow-hidden">
              <div className="space-y-6">
                {/* Logo and Brand Name */}
                <div className="flex flex-col items-center space-x-3">
                  <div className="w-10 h-10 bg-white/10 rounded flex items-center justify-center backdrop-blur-sm overflow-hidden relative">
                    {siteConfig?.logo ? (
                      <Image
                        src={getFullUrl(siteConfig.logo)}
                        alt={`${siteConfig?.site_name || "HolyGift"} Logo`}
                        fill
                        className="object-contain"
                      />
                    ) : (
                      <span className="text-2xl">🎁</span>
                    )}
                  </div>
                  <span className="font-bold text-2xl">
                    {siteConfig?.site_name || "HolyGift"}
                  </span>
                </div>

                {/* Customer Support */}
                <div className="space-y-1 text-center">
                  <p className="text-sm text-gray-800">Customer Supports:</p>
                  <p className="font-semibold text-lg">
                    {siteConfig?.customer_support_number || "+8801700000000"}
                  </p>
                </div>

                {/* Company Description */}
                <div className="space-y-2 text-sm text-center text-gray-800 leading-relaxed">
                  <p>
                    {siteConfig?.footer_sub_header ||
                      "Corporate and promotional gift item supplier in Bangladesh"}
                  </p>
                  {siteConfig?.office_address ? (
                    <div className="whitespace-pre-line">
                      {siteConfig.office_address}
                    </div>
                  ) : (
                    <>
                      <p>
                        ট্রেড লাই: 500/C (ঢাকা দক্ষিণ সিটি কর্পোরেশন এলাকা),
                        মিরপুর ঢাকা ১২১৬
                      </p>
                      <p>ট্রেড লাইসেন্স নং: TRAD/ DSCC/009284/2024</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Form */}
          <div className="bg-slate-50 overflow-y-auto lg:col-span-2">
            <div className="max-w-2xl mx-auto w-full py-8 px-4 sm:px-6 lg:px-8">
              {/* Header */}
              <div className="text-center mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                  Create Your Account
                </h1>
                <p className="text-sm sm:text-base text-gray-600">
                  Join us today and start shopping with ease
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Name Field */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="name"
                    className="text-sm font-medium text-gray-700"
                  >
                    Full Name *
                  </Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-gray-400" />
                    </div>
                    <Input
                      id="name"
                      {...register("name")}
                      className={cn(
                        "pl-10 bg-white h-10",
                        errors.name && "border-red-500 focus:ring-red-500",
                      )}
                      placeholder="Enter your full name"
                      disabled={isLoading}
                    />
                  </div>
                  {errors.name && (
                    <p className="text-red-600 text-xs">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Phone Field */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="phone"
                      className="text-sm font-medium text-gray-700"
                    >
                      Phone Number *
                    </Label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Phone className="h-4 w-4 text-gray-400" />
                      </div>
                      <Input
                        id="phone"
                        {...register("phone")}
                        className={cn(
                          "pl-10 bg-white h-10",
                          errors.phone && "border-red-500 focus:ring-red-500",
                        )}
                        placeholder="01XXXXXXXXX"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.phone && (
                      <p className="text-red-600 text-xs">
                        {errors.phone.message}
                      </p>
                    )}
                  </div>

                  {/* Email Field (Optional) */}
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="email"
                      className="text-sm font-medium text-gray-700"
                    >
                      Email <span className="text-gray-400">(Optional)</span>
                    </Label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail className="h-4 w-4 text-gray-400" />
                      </div>
                      <Input
                        id="email"
                        type="email"
                        {...register("email")}
                        className={cn(
                          "pl-10 bg-white h-10",
                          errors.email && "border-red-500 focus:ring-red-500",
                        )}
                        placeholder="your.email@example.com"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.email && (
                      <p className="text-red-600 text-xs">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>
                {/* Password Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="password"
                      className="text-sm font-medium text-gray-700"
                    >
                      Password *
                    </Label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-gray-400" />
                      </div>
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        {...register("password")}
                        className={cn(
                          "pl-10 pr-10 bg-white h-10",
                          errors.password &&
                            "border-red-500 focus:ring-red-500",
                        )}
                        placeholder="At least 8 characters"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-red-600 text-xs">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="confirmPassword"
                      className="text-sm font-medium text-gray-700"
                    >
                      Confirm Password *
                    </Label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-gray-400" />
                      </div>
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        {...register("confirmPassword")}
                        className={cn(
                          "pl-10 pr-10 bg-white h-10",
                          errors.confirmPassword &&
                            "border-red-500 focus:ring-red-500",
                        )}
                        placeholder="Confirm your password"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-red-600 text-xs">
                        {errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Address Field */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="address"
                    className="text-sm font-medium text-gray-700"
                  >
                    Delivery Address *
                  </Label>
                  <div className="relative">
                    <div className="absolute top-2.5 left-3 pointer-events-none">
                      <MapPin className="h-4 w-4 text-gray-400" />
                    </div>
                    <Textarea
                      id="address"
                      {...register("address")}
                      className={cn(
                        "pl-10 min-h-[80px] bg-white resize-none",
                        errors.address && "border-red-500 focus:ring-red-500",
                      )}
                      placeholder="Enter your complete address"
                      disabled={isLoading}
                    />
                  </div>
                  {errors.address && (
                    <p className="text-red-600 text-xs">
                      {errors.address.message}
                    </p>
                  )}
                </div>

                {/* District and Thana Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-gray-700">
                      District *
                    </Label>
                    <Popover open={districtOpen} onOpenChange={setDistrictOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={districtOpen}
                          className={cn(
                            "w-full justify-between h-10 bg-white",
                            errors.district && "border-red-500",
                          )}
                          disabled={isLoading}
                        >
                          {selectedDistrict
                            ? bangladeshCities.find(
                                (city) => city === selectedDistrict,
                              )
                            : "Select district..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 max-h-[60vh]">
                        <Command>
                          <CommandInput placeholder="Search district..." />
                          <CommandEmpty>No district found.</CommandEmpty>
                          <CommandGroup className="max-h-[50vh] overflow-y-auto">
                            {bangladeshCities.map((city) => (
                              <CommandItem
                                key={city}
                                value={city}
                                onSelect={() => {
                                  setValue("district", city, {
                                    shouldValidate: true,
                                  });
                                  setDistrictOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedDistrict === city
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
                    <input
                      type="hidden"
                      {...register("district")}
                      value={selectedDistrict || ""}
                    />
                    {errors.district && (
                      <p className="text-red-600 text-xs">
                        {errors.district.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-gray-700">
                      Thana *
                    </Label>
                    <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={thanaOpen}
                          disabled={
                            !selectedDistrict ||
                            availableThanas.length === 0 ||
                            isLoading
                          }
                          className={cn(
                            "w-full justify-between h-10 bg-white",
                            errors.thana && "border-red-500",
                          )}
                        >
                          {selectedThana
                            ? availableThanas.find(
                                (thana) => thana === selectedThana,
                              )
                            : selectedDistrict
                              ? "Select thana..."
                              : "Select district first"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 max-h-[60vh]">
                        <Command>
                          <CommandInput placeholder="Search thana..." />
                          <CommandEmpty>No thana found.</CommandEmpty>
                          <CommandGroup className="max-h-[50vh] overflow-y-auto">
                            {availableThanas.map((thana) => (
                              <CommandItem
                                key={thana}
                                value={thana}
                                onSelect={() => {
                                  setValue("thana", thana, {
                                    shouldValidate: true,
                                  });
                                  setThanaOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedThana === thana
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
                    <input
                      type="hidden"
                      {...register("thana")}
                      value={selectedThana || ""}
                    />
                    {errors.thana && (
                      <p className="text-red-600 text-xs">
                        {errors.thana.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Terms and Conditions */}
                <div className="space-y-1.5">
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="agreeTerms"
                      checked={watch("agreeTerms")}
                      onCheckedChange={(checked) =>
                        setValue("agreeTerms", checked as boolean, {
                          shouldValidate: true,
                        })
                      }
                      className={cn(
                        "mt-0.5",
                        errors.agreeTerms && "border-red-500",
                      )}
                      disabled={isLoading}
                    />
                    <Label
                      htmlFor="agreeTerms"
                      className="text-sm text-gray-700 cursor-pointer leading-tight"
                    >
                      I agree to the{" "}
                      <Link
                        href="/terms"
                        className="text-emerald-600 hover:underline font-medium"
                        target="_blank"
                      >
                        Terms and Conditions
                      </Link>
                    </Label>
                  </div>
                  <input type="hidden" {...register("agreeTerms")} />
                  {errors.agreeTerms && (
                    <p className="text-red-600 text-xs">
                      {errors.agreeTerms.message}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="w-full h-10 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-medium"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Account...</span>
                    </span>
                  ) : (
                    "Create Account"
                  )}
                </Button>

                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-slate-50 text-gray-500">
                      Or continue with
                    </span>
                  </div>
                </div>

                {/* Google Sign Up Button */}
                <Button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={isGoogleLoading || isLoading}
                  variant="outline"
                  className="w-full h-10 border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGoogleLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Connecting to Google...</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      <span className="font-medium text-gray-700 text-sm">
                        Sign up with Google
                      </span>
                    </span>
                  )}
                </Button>
              </form>

              {/* Login Link */}
              <div className="mt-4 text-center pb-4">
                <p className="text-sm text-gray-600">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-emerald-600 hover:text-emerald-700 hover:underline"
                  >
                    Sign In
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
