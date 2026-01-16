"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "next-auth/react";
import Link from "next/link";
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
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";
import { validatePhoneNumber } from "@/features/client/product/util";

const editProfileSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .min(2, "Name must be at least 2 characters long")
      .max(100, "Name cannot exceed 100 characters"),
    phone: z
      .string()
      .min(1, "Phone is required")
      .refine(
        (val) => {
          const validation = validatePhoneNumber(val);
          return validation.isValid;
        },
        {
          message: "Please enter a valid Bangladesh phone number",
        }
      ),
    email: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine(
        (val) => {
          if (!val || val === "") return true;
          return z.string().email().safeParse(val).success;
        },
        {
          message: "Please enter a valid email address",
        }
      ),
    address: z
      .string()
      .min(1, "Address is required")
      .min(5, "Address must be at least 5 characters long")
      .max(500, "Address cannot exceed 500 characters"),
    district: z.string().min(1, "District is required"),
    thana: z.string().min(1, "Thana is required"),
  })
  .refine(
    (data) => {
      if (!data.district) return false;
      const availableThanas = thanasByCity[data.district] || [];
      return availableThanas.includes(data.thana);
    },
    {
      message: "Please select a valid thana for the selected district",
      path: ["thana"],
    }
  );

type EditProfileFormData = z.infer<typeof editProfileSchema>;

export default function EditProfilePage() {
  const { data: session, status } = useSession();
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    reset,
  } = useForm<EditProfileFormData>({
    resolver: zodResolver(editProfileSchema),
  });

  const selectedDistrict = watch("district");
  const selectedThana = watch("thana");
  const customerUser = session?.user;

  useEffect(() => {
    // Redirect if not authenticated or not a customer
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (
      status === "authenticated" &&
      session?.user?.role !== "customer"
    ) {
      router.push("/login");
    }
  }, [status, session, router]);

  useEffect(() => {
    if (customerUser) {
      reset({
        name: customerUser.name || "",
        phone: customerUser.phone || "",
        email: customerUser.email || "",
        address: customerUser.address || "",
        district: customerUser.district || "",
        thana: customerUser.thana || "",
      });
      if (customerUser.district) {
        setAvailableThanas(thanasByCity[customerUser.district] || []);
      }
    }
  }, [customerUser, reset]);

  // Update available thanas when district changes
  useEffect(() => {
    if (selectedDistrict) {
      setAvailableThanas(thanasByCity[selectedDistrict] || []);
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

  const onSubmit = async (data: EditProfileFormData) => {
    setIsSubmitting(true);
    try {
      // Clean phone number
      const phoneValidation = validatePhoneNumber(data.phone);
      const cleanPhone = phoneValidation.cleanPhone;

      const response = await fetch("/api/customer/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          phone: cleanPhone,
          email: data.email || undefined,
          customerId: customerUser._id,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast.success("Profile updated successfully!");
        router.push("/customer/dashboard/profile");
        router.refresh();
      } else {
        const errorMessage =
          result.error?.message || result.message || "Update failed";
        toast.error(errorMessage);
      }
    } catch (error: any) {
      toast.error(error?.message || "Update failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!customerUser) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/customer/dashboard/profile"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Profile
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Edit Profile</h1>
        <p className="text-gray-600 mt-1">Update your profile information</p>
      </div>

      {/* Edit Form */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                {...register("name")}
                className={cn(errors.name && "border-red-500")}
                placeholder="Enter your full name"
                disabled={isSubmitting}
              />
              {errors.name && (
                <p className="text-red-600 text-sm">{errors.name.message}</p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                {...register("phone")}
                className={cn(errors.phone && "border-red-500")}
                placeholder="01XXXXXXXXX"
                disabled={isSubmitting}
              />
              {errors.phone && (
                <p className="text-red-600 text-sm">{errors.phone.message}</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address (Optional)</Label>
              <Input
                id="email"
                type="email"
                {...register("email")}
                className={cn(errors.email && "border-red-500")}
                placeholder="your.email@example.com"
                disabled={isSubmitting}
              />
              {errors.email && (
                <p className="text-red-600 text-sm">{errors.email.message}</p>
              )}
            </div>

            {/* Address */}
            <div className="space-y-2">
              <Label htmlFor="address">Delivery Address *</Label>
              <Textarea
                id="address"
                {...register("address")}
                className={cn(errors.address && "border-red-500")}
                placeholder="Enter your complete address"
                rows={4}
                disabled={isSubmitting}
              />
              {errors.address && (
                <p className="text-red-600 text-sm">{errors.address.message}</p>
              )}
            </div>

            {/* District and Thana */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>District *</Label>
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
                      disabled={isSubmitting}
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
                <Label>Thana *</Label>
                <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={thanaOpen}
                      disabled={
                        !selectedDistrict ||
                        availableThanas.length === 0 ||
                        isSubmitting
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

            {/* Submit Button */}
            <div className="flex items-center space-x-4 pt-4">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Profile"
                )}
              </Button>
              <Link href="/customer/dashboard/profile">
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
