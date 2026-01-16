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

type RegistrationFormData = z.infer<typeof registrationSchema>;

export default function RegistrationForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [availableThanas, setAvailableThanas] = useState<string[]>([]);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);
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

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50 py-12">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Create Your Account
            </h1>
            <p className="text-gray-600">
              Join us today and start shopping with ease
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Name Field */}
            <div className="space-y-2">
              <Label
                htmlFor="name"
                className="text-sm font-semibold text-gray-700"
              >
                Full Name *
              </Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  id="name"
                  {...register("name")}
                  className={cn(
                    "pl-12",
                    errors.name && "border-red-500 focus:ring-red-500"
                  )}
                  placeholder="Enter your full name"
                  disabled={isLoading}
                />
              </div>
              {errors.name && (
                <p className="text-red-600 text-sm">{errors.name.message}</p>
              )}
            </div>

            {/* Phone Field */}
            <div className="space-y-2">
              <Label
                htmlFor="phone"
                className="text-sm font-semibold text-gray-700"
              >
                Phone Number *
              </Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Phone className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  id="phone"
                  {...register("phone")}
                  className={cn(
                    "pl-12",
                    errors.phone && "border-red-500 focus:ring-red-500"
                  )}
                  placeholder="01XXXXXXXXX"
                  disabled={isLoading}
                />
              </div>
              {errors.phone && (
                <p className="text-red-600 text-sm">{errors.phone.message}</p>
              )}
            </div>

            {/* Email Field (Optional) */}
            <div className="space-y-2">
              <Label
                htmlFor="email"
                className="text-sm font-semibold text-gray-700"
              >
                Email Address <span className="text-gray-400">(Optional)</span>
              </Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  id="email"
                  type="email"
                  {...register("email")}
                  className={cn(
                    "pl-12",
                    errors.email && "border-red-500 focus:ring-red-500"
                  )}
                  placeholder="your.email@example.com"
                  disabled={isLoading}
                />
              </div>
              {errors.email && (
                <p className="text-red-600 text-sm">{errors.email.message}</p>
              )}
            </div>

            {/* Password Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="text-sm font-semibold text-gray-700"
                >
                  Password *
                </Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    {...register("password")}
                    className={cn(
                      "pl-12 pr-12",
                      errors.password && "border-red-500 focus:ring-red-500"
                    )}
                    placeholder="At least 8 characters"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-600 text-sm">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="confirmPassword"
                  className="text-sm font-semibold text-gray-700"
                >
                  Confirm Password *
                </Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    {...register("confirmPassword")}
                    className={cn(
                      "pl-12 pr-12",
                      errors.confirmPassword &&
                        "border-red-500 focus:ring-red-500"
                    )}
                    placeholder="Confirm your password"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-red-600 text-sm">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            {/* Address Field */}
            <div className="space-y-2">
              <Label
                htmlFor="address"
                className="text-sm font-semibold text-gray-700"
              >
                Delivery Address *
              </Label>
              <div className="relative">
                <div className="absolute top-3 left-4 pointer-events-none">
                  <MapPin className="h-5 w-5 text-gray-400" />
                </div>
                <Textarea
                  id="address"
                  {...register("address")}
                  className={cn(
                    "pl-12 min-h-[100px]",
                    errors.address && "border-red-500 focus:ring-red-500"
                  )}
                  placeholder="Enter your complete address"
                  disabled={isLoading}
                />
              </div>
              {errors.address && (
                <p className="text-red-600 text-sm">{errors.address.message}</p>
              )}
            </div>

            {/* District and Thana Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold text-gray-700">
                  District *
                </Label>
                <Popover open={districtOpen} onOpenChange={setDistrictOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={districtOpen}
                      className={cn(
                        "w-full justify-between",
                        errors.district && "border-red-500"
                      )}
                      disabled={isLoading}
                    >
                      {selectedDistrict
                        ? bangladeshCities.find(
                            (city) => city === selectedDistrict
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
                                  : "opacity-0"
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
                  <p className="text-red-600 text-sm">
                    {errors.district.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-gray-700">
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
                        "w-full justify-between",
                        errors.thana && "border-red-500"
                      )}
                    >
                      {selectedThana
                        ? availableThanas.find(
                            (thana) => thana === selectedThana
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
                                  : "opacity-0"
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
                  <p className="text-red-600 text-sm">{errors.thana.message}</p>
                )}
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <Checkbox
                  id="agreeTerms"
                  checked={watch("agreeTerms")}
                  onCheckedChange={(checked) =>
                    setValue("agreeTerms", checked as boolean, {
                      shouldValidate: true,
                    })
                  }
                  className={cn("mt-1", errors.agreeTerms && "border-red-500")}
                  disabled={isLoading}
                />
                <Label
                  htmlFor="agreeTerms"
                  className="text-sm text-gray-700 cursor-pointer leading-relaxed"
                >
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    className="text-blue-600 hover:underline font-semibold"
                    target="_blank"
                  >
                    Terms and Conditions
                  </Link>
                </Label>
              </div>
              <input type="hidden" {...register("agreeTerms")} />
              {errors.agreeTerms && (
                <p className="text-red-600 text-sm">
                  {errors.agreeTerms.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              size="lg"
              className="w-full bg-gradient-to-tr from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Creating Account...</span>
                </span>
              ) : (
                "Create Account"
              )}
            </Button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
              >
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
