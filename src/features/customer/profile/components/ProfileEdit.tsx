"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Upload, X, User, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  updateProfileSchema,
  UpdateProfileFormData,
} from "../validation/profile.validation";
import { CustomerProfile } from "../types/profile.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ProfileEditProps {
  profile: CustomerProfile;
}

export function ProfileEdit({ profile }: ProfileEditProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableThanas, setAvailableThanas] = useState<string[]>([]);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: profile.name || "",
      phone: profile.phone || "",
      email: profile.email || "",
      address: profile.address || "",
      district: profile.district || "",
      thana: profile.thana || "",
      photo: profile.photo || "",
    },
  });

  const selectedDistrict = watch("district");
  const selectedThana = watch("thana");

  // Set initial thanas based on profile district
  useEffect(() => {
    if (profile.district) {
      setAvailableThanas(thanasByCity[profile.district] || []);
    }
  }, [profile.district]);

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

  // Clean up object URLs when component unmounts
  useEffect(() => {
    return () => {
      files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
    };
  }, [files]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles) {
      const newFiles = Array.from(selectedFiles).filter((file) =>
        file.type.startsWith("image/"),
      );
      if (selectedFiles.length > newFiles.length) {
        toast.error("Only image files are allowed");
      }
      // Only keep the first file for profile photo
      setFiles(newFiles.slice(0, 1));
      event.target.value = "";
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => {
      const newFiles = prev.filter((_, i) => i !== index);
      // Revoke object URL for the removed file
      URL.revokeObjectURL(URL.createObjectURL(prev[index]));
      return newFiles;
    });
  };

  const onSubmit = async (data: UpdateProfileFormData) => {
    setIsSubmitting(true);
    try {
      // Create FormData
      const formData = new FormData();
      formData.append("customerId", profile._id);
      formData.append("name", data.name);
      formData.append("phone", data.phone);
      formData.append("address", data.address);
      formData.append("district", data.district);
      formData.append("thana", data.thana);
      if (data.email) formData.append("email", data.email);

      // Add image file if selected
      if (files.length > 0) {
        formData.append("image_file", files[0]);
      }

      const response = await fetch("/api/customer/auth/profile", {
        method: "PUT",
        body: formData,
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

  return (
    <div className="space-y-4 p-4 lg:p-6">
      {/* Header */}
      <div>
        <Link
          href="/customer/dashboard/profile"
          className="inline-flex items-center text-sm text-gray-600 hover:text-emerald-600 mb-3 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Profile
        </Link>
        <h1 className="text-xl lg:text-2xl font-semibold text-gray-900">
          Edit Profile
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Update your profile information
        </p>
      </div>

      {/* Edit Form */}
      <Card className="border border-gray-200">
        <CardHeader className="border-b border-gray-100 py-3 px-4">
          <CardTitle className="text-base font-semibold">
            Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 lg:p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Photo Upload Section */}
            <div className="space-y-3">
              <Label className="text-sm font-medium text-gray-700">
                Profile Photo
              </Label>
              <div className="flex flex-col items-center gap-4 p-6 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-100">
                {/* Current/Preview Image */}
                <div className="relative">
                  {files.length > 0 ? (
                    <div className="relative">
                      <img
                        src={URL.createObjectURL(files[0])}
                        alt="Preview"
                        className="w-28 h-28 rounded-full object-cover ring-4 ring-white shadow-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeFile(0)}
                        className="absolute -top-1 -right-1 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-md"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : profile.photo ? (
                    <img
                      src={getFullUrl(profile.photo)}
                      alt="Profile"
                      className="w-28 h-28 rounded-full object-cover ring-4 ring-white shadow-lg"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg ring-4 ring-white">
                      <User className="w-14 h-14 text-white" />
                    </div>
                  )}
                </div>

                {/* Upload Controls */}
                <div className="w-full max-w-xs">
                  {files.length > 0 ? (
                    <div className="text-center space-y-2">
                      <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="h-6 w-6 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {files[0].name}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Ready to upload • Click save to confirm
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center space-y-3">
                      <div className="mx-auto w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                        <Camera className="h-6 w-6 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">
                          Upload Profile Photo
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          PNG, JPG, GIF up to 10MB
                        </p>
                      </div>
                      <Button
                        type="button"
                        onClick={() =>
                          document.getElementById("photo-input")?.click()
                        }
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Choose Photo
                      </Button>
                    </div>
                  )}
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    id="photo-input"
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            {/* Personal Information Grid */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <div className="w-1 h-4 bg-emerald-600 rounded-full"></div>
                Personal Information
              </h3>

              {/* Name - Full Width */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="name"
                  className="text-sm font-medium text-gray-700"
                >
                  Full Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  {...register("name")}
                  placeholder="Enter your full name"
                  className={cn(
                    "h-10",
                    errors.name && "border-red-500 focus-visible:ring-red-500",
                  )}
                />
                {errors.name && (
                  <p className="text-sm text-red-500">{errors.name.message}</p>
                )}
              </div>

              {/* Phone & Email - Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Phone */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="phone"
                    className="text-sm font-medium text-gray-700"
                  >
                    Phone Number <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="phone"
                    {...register("phone")}
                    placeholder="01XXXXXXXXX"
                    className={cn(
                      "h-10",
                      errors.phone &&
                        "border-red-500 focus-visible:ring-red-500",
                    )}
                  />
                  {errors.phone && (
                    <p className="text-sm text-red-500">
                      {errors.phone.message}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="email"
                    className="text-sm font-medium text-gray-700"
                  >
                    Email{" "}
                    <span className="text-gray-400 text-xs">(Optional)</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    {...register("email")}
                    placeholder="your.email@example.com"
                    className={cn(
                      "h-10",
                      errors.email &&
                        "border-red-500 focus-visible:ring-red-500",
                    )}
                  />
                  {errors.email && (
                    <p className="text-sm text-red-500">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <div className="w-1 h-4 bg-emerald-600 rounded-full"></div>
                Address Information
              </h3>

              {/* Address - Full Width */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="address"
                  className="text-sm font-medium text-gray-700"
                >
                  Street Address <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="address"
                  {...register("address")}
                  placeholder="House/Flat, Road, Area"
                  rows={3}
                  className={cn(
                    errors.address &&
                      "border-red-500 focus-visible:ring-red-500",
                  )}
                />
                {errors.address && (
                  <p className="text-sm text-red-500">
                    {errors.address.message}
                  </p>
                )}
              </div>

              {/* District & Thana - Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* District */}
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-gray-700">
                    District <span className="text-red-500">*</span>
                  </Label>
                  <Popover open={districtOpen} onOpenChange={setDistrictOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={districtOpen}
                        className={cn(
                          "w-full justify-between h-10",
                          !selectedDistrict && "text-muted-foreground",
                          errors.district && "border-red-500",
                        )}
                      >
                        {selectedDistrict || "Select district"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search district..." />
                        <CommandEmpty>No district found.</CommandEmpty>
                        <CommandGroup className="max-h-64 overflow-auto">
                          {bangladeshCities.map((district) => (
                            <CommandItem
                              key={district}
                              value={district}
                              onSelect={(value) => {
                                setValue(
                                  "district",
                                  value === selectedDistrict ? "" : value,
                                );
                                setDistrictOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  selectedDistrict === district
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {district}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {errors.district && (
                    <p className="text-sm text-red-500">
                      {errors.district.message}
                    </p>
                  )}
                </div>

                {/* Thana */}
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-gray-700">
                    Thana <span className="text-red-500">*</span>
                  </Label>
                  <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={thanaOpen}
                        disabled={!selectedDistrict}
                        className={cn(
                          "w-full justify-between h-10",
                          !selectedThana && "text-muted-foreground",
                          errors.thana && "border-red-500",
                        )}
                      >
                        {selectedThana || "Select thana"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search thana..." />
                        <CommandEmpty>No thana found.</CommandEmpty>
                        <CommandGroup className="max-h-64 overflow-auto">
                          {availableThanas.map((thana) => (
                            <CommandItem
                              key={thana}
                              value={thana}
                              onSelect={(value) => {
                                setValue(
                                  "thana",
                                  value === selectedThana ? "" : value,
                                );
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
                  {errors.thana && (
                    <p className="text-sm text-red-500">
                      {errors.thana.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/customer/dashboard/profile")}
                disabled={isSubmitting}
                className="flex-1 sm:flex-none sm:w-32 h-11"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 h-11 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
