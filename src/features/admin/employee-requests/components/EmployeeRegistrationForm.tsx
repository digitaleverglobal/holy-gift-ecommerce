"use client";

import { useState } from "react";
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
  Calendar,
  FileText,
  Upload,
  Briefcase,
  Building,
  IdCard,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { employeeRequestService, CreateRequestData } from "../service/employeeRequestService";
import { cn } from "@/lib/utils";

// Form validation schema
const employeeRegistrationSchema = z
  .object({
    fullName: z
      .string()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name cannot exceed 100 characters"),
    email: z.string().email("Please enter a valid email address"),
    phone: z
      .string()
      .min(11, "Phone number must be at least 11 characters")
      .max(15, "Phone number cannot exceed 15 characters"),
    dateOfBirth: z.string().refine(
      (val) => {
        const date = new Date(val);
        const today = new Date();
        const minDate = new Date(
          today.getFullYear() - 70,
          today.getMonth(),
          today.getDate()
        );
        const maxDate = new Date(
          today.getFullYear() - 16,
          today.getMonth(),
          today.getDate()
        );
        return (
          !isNaN(date.getTime()) && date >= minDate && date <= maxDate
        );
      },
      "Please enter a valid date of birth (must be between 16 and 70 years old)"
    ),
    nationalId: z.string().optional(),
    address: z
      .string()
      .min(10, "Address must be at least 10 characters")
      .max(500, "Address cannot exceed 500 characters"),
    positionApplied: z
      .string()
      .min(1, "Position applied is required"),
    department: z.string().min(1, "Department is required"),
    expectedJoiningDate: z.string().optional(),
    username: z
      .string()
      .regex(
        /^[a-zA-Z0-9_]{3,30}$/,
        "Username must be 3-30 characters (letters, numbers, underscore only)"
      )
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    image: z.string().optional(),
    cvUrl: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type EmployeeRegistrationFormData = z.infer<
  typeof employeeRegistrationSchema
>;

export default function EmployeeRegistrationForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvFileName, setCvFileName] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
  } = useForm<EmployeeRegistrationFormData>({
    resolver: zodResolver(employeeRegistrationSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      dateOfBirth: "",
      nationalId: "",
      address: "",
      positionApplied: "",
      department: "",
      expectedJoiningDate: "",
      username: "",
      password: "",
      confirmPassword: "",
      image: "",
      cvUrl: "",
    },
  });

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    setImageFile(file);

    try {
      setUploadingImage(true);
      const cloudinaryRes = await uploadToCloudinary(file);

      if (cloudinaryRes) {
        setProfileImage(cloudinaryRes);
        setValue("image", cloudinaryRes);
      }
    } catch (err: any) {
      toast.error("Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const removeImage = () => {
    setProfileImage(null);
    setImageFile(null);
    setValue("image", "");
  };

  const handleCvUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!validTypes.includes(file.type)) {
      toast.error("Please upload a PDF or DOC/DOCX file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("CV file size must be less than 10MB");
      return;
    }

    setCvFile(file);
    setCvFileName(file.name);

    try {
      setUploadingCv(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append(
        "upload_preset",
        process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "your_upload_preset"
      );
      formData.append("resource_type", "raw");

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/raw/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error("Failed to upload CV");
      }

      const data = await response.json();
      const cvUrl = data.secure_url;

      setValue("cvUrl", cvUrl);
      toast.success("CV uploaded successfully");
    } catch (err: any) {
      toast.error("CV upload failed");
      setCvFile(null);
      setCvFileName("");
    } finally {
      setUploadingCv(false);
    }
  };

  const removeCv = () => {
    setCvFile(null);
    setCvFileName("");
    setValue("cvUrl", "");
  };

  const onSubmit = async (data: EmployeeRegistrationFormData) => {
    setIsLoading(true);
    try {
      const submitData: CreateRequestData = {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        nationalId: data.nationalId || undefined,
        address: data.address,
        positionApplied: data.positionApplied,
        department: data.department,
        expectedJoiningDate: data.expectedJoiningDate || undefined,
        username: data.username || undefined,
        password: data.password,
        confirmPassword: data.confirmPassword,
        image: data.image || undefined,
        cvUrl: data.cvUrl || undefined,
      };

      const response = await employeeRequestService.createRequest(
        submitData
      );

      if (response.success) {
        toast.success(response.message || "Application submitted successfully!");
        // Reset form and all states
        reset();
        setProfileImage(null);
        setImageFile(null);
        setCvFile(null);
        setCvFileName("");
        router.push("/employee-registration?success=true");
      }
    } catch (err: any) {
      toast.error(err.message || "Submission failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            Employee Registration
          </h1>
          <p className="text-gray-600">
            Join our team - Submit your application
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 p-8">
            {/* Profile Image Section */}
            <div className="flex flex-col items-center space-y-4 pb-6 border-b border-gray-200">
              <Avatar className="h-24 w-24 border-2 border-gray-200">
                <AvatarImage src={profileImage || undefined} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-2xl">
                  <User className="h-12 w-12" />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col items-center space-y-2">
                <Label
                  htmlFor="profile-image"
                  className="cursor-pointer text-sm font-medium text-gray-700"
                >
                  <div className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors">
                    <Upload className="h-4 w-4" />
                    <span>
                      {uploadingImage ? "Uploading..." : "Upload Photo"}
                    </span>
                  </div>
                </Label>
                <Input
                  id="profile-image"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={uploadingImage || isLoading}
                />
                {profileImage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-red-600 hover:text-red-700 border-red-300"
                    onClick={removeImage}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Remove
                  </Button>
                )}
                <p className="text-xs text-gray-500 text-center">
                  JPG, PNG (Max 5MB) - Optional
                </p>
              </div>
            </div>

            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <User className="h-4 w-4" />
                Personal Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="fullName"
                    className="text-sm font-medium text-gray-700"
                  >
                    Full Name *
                  </Label>
                  <Input
                    id="fullName"
                    {...register("fullName")}
                    className={cn(
                      "bg-white",
                      errors.fullName && "border-red-500"
                    )}
                    placeholder="Enter your full name"
                    disabled={isLoading}
                  />
                  {errors.fullName && (
                    <p className="text-red-600 text-xs">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="email"
                    className="text-sm font-medium text-gray-700"
                  >
                    Email Address *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    {...register("email")}
                    className={cn(
                      "bg-white",
                      errors.email && "border-red-500"
                    )}
                    placeholder="your.email@example.com"
                    disabled={isLoading}
                  />
                  {errors.email && (
                    <p className="text-red-600 text-xs">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="phone"
                    className="text-sm font-medium text-gray-700"
                  >
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    {...register("phone")}
                    className={cn(
                      "bg-white",
                      errors.phone && "border-red-500"
                    )}
                    placeholder="01XXXXXXXXX"
                    disabled={isLoading}
                  />
                  {errors.phone && (
                    <p className="text-red-600 text-xs">
                      {errors.phone.message}
                    </p>
                  )}
                </div>

                {/* Date of Birth */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="dateOfBirth"
                    className="text-sm font-medium text-gray-700"
                  >
                    Date of Birth *
                  </Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    {...register("dateOfBirth")}
                    className={cn(
                      "bg-white",
                      errors.dateOfBirth && "border-red-500"
                    )}
                    disabled={isLoading}
                  />
                  {errors.dateOfBirth && (
                    <p className="text-red-600 text-xs">
                      {errors.dateOfBirth.message}
                    </p>
                  )}
                </div>

                {/* National ID */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="nationalId"
                    className="text-sm font-medium text-gray-700"
                  >
                    National ID/Passport{" "}
                    <span className="text-gray-400">(Optional)</span>
                  </Label>
                  <Input
                    id="nationalId"
                    {...register("nationalId")}
                    className={cn(
                      "bg-white",
                      errors.nationalId && "border-red-500"
                    )}
                    placeholder="Enter your National ID or Passport number"
                    disabled={isLoading}
                  />
                  {errors.nationalId && (
                    <p className="text-red-600 text-xs">
                      {errors.nationalId.message}
                    </p>
                  )}
                </div>

                {/* Address */}
                <div className="space-y-1.5 sm:col-span-2">
                  <Label
                    htmlFor="address"
                    className="text-sm font-medium text-gray-700"
                  >
                    Current Address *
                  </Label>
                  <Textarea
                    id="address"
                    {...register("address")}
                    className={cn(
                      "min-h-[80px] bg-white resize-none",
                      errors.address && "border-red-500"
                    )}
                    placeholder="Enter your complete address"
                    disabled={isLoading}
                  />
                  {errors.address && (
                    <p className="text-red-600 text-xs">
                      {errors.address.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Position Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Position Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Position Applied */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="positionApplied"
                    className="text-sm font-medium text-gray-700"
                  >
                    Position Applied For *
                  </Label>
                  <Input
                    id="positionApplied"
                    {...register("positionApplied")}
                    className={cn(
                      "bg-white",
                      errors.positionApplied && "border-red-500"
                    )}
                    placeholder="e.g., Sales Executive"
                    disabled={isLoading}
                  />
                  {errors.positionApplied && (
                    <p className="text-red-600 text-xs">
                      {errors.positionApplied.message}
                    </p>
                  )}
                </div>

                {/* Department */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="department"
                    className="text-sm font-medium text-gray-700"
                  >
                    Department *
                  </Label>
                  <Input
                    id="department"
                    {...register("department")}
                    className={cn(
                      "bg-white",
                      errors.department && "border-red-500"
                    )}
                    placeholder="e.g., Sales"
                    disabled={isLoading}
                  />
                  {errors.department && (
                    <p className="text-red-600 text-xs">
                      {errors.department.message}
                    </p>
                  )}
                </div>

                {/* Expected Joining Date */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="expectedJoiningDate"
                    className="text-sm font-medium text-gray-700"
                  >
                    Expected Joining Date{" "}
                    <span className="text-gray-400">(Optional)</span>
                  </Label>
                  <Input
                    id="expectedJoiningDate"
                    type="date"
                    {...register("expectedJoiningDate")}
                    className={cn(
                      "bg-white",
                      errors.expectedJoiningDate && "border-red-500"
                    )}
                    disabled={isLoading}
                  />
                  {errors.expectedJoiningDate && (
                    <p className="text-red-600 text-xs">
                      {errors.expectedJoiningDate.message}
                    </p>
                  )}
                </div>

                {/* Username */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="username"
                    className="text-sm font-medium text-gray-700"
                  >
                    Username <span className="text-gray-400">(Optional)</span>
                  </Label>
                  <Input
                    id="username"
                    {...register("username")}
                    className={cn(
                      "bg-white",
                      errors.username && "border-red-500"
                    )}
                    placeholder="Choose a username (3-30 characters)"
                    disabled={isLoading}
                  />
                  {errors.username && (
                    <p className="text-red-600 text-xs">
                      {errors.username.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Account Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Password */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="password"
                    className="text-sm font-medium text-gray-700"
                  >
                    Password *
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      {...register("password")}
                      className={cn(
                        "pr-10 bg-white",
                        errors.password && "border-red-500"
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

                {/* Confirm Password */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="confirmPassword"
                    className="text-sm font-medium text-gray-700"
                  >
                    Confirm Password *
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={
                        showConfirmPassword ? "text" : "password"
                      }
                      {...register("confirmPassword")}
                      className={cn(
                        "pr-10 bg-white",
                        errors.confirmPassword && "border-red-500"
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
            </div>

            {/* Documents */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Documents
              </h3>

              {/* CV Upload */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="cv-file"
                  className="text-sm font-medium text-gray-700"
                >
                  CV/Resume (PDF/DOC/DOCX){" "}
                  <span className="text-gray-400">(Optional)</span>
                </Label>
                <div className="flex items-center gap-3">
                  <Label
                    htmlFor="cv-file"
                    className="cursor-pointer flex-1"
                  >
                    <div
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 border-2 border-dashed rounded-md transition-colors",
                        uploadingCv || isLoading
                          ? "bg-gray-100 border-gray-300 cursor-not-allowed"
                          : "bg-white border-gray-300 hover:border-emerald-500 hover:bg-emerald-50"
                      )}
                    >
                      <Upload className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-700">
                        {uploadingCv
                          ? "Uploading..."
                          : cvFileName
                            ? cvFileName
                            : "Choose file..."}
                      </span>
                    </div>
                  </Label>
                  <Input
                    id="cv-file"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={handleCvUpload}
                    disabled={uploadingCv || isLoading}
                  />
                  {cvFileName && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 border-red-300"
                      onClick={removeCv}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  Max file size: 10MB. Accepted formats: PDF, DOC, DOCX
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <Button
                type="submit"
                disabled={isLoading || uploadingImage || uploadingCv}
                className="w-full h-12 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-medium text-lg"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Submitting Application...</span>
                  </span>
                ) : (
                  "Submit Application"
                )}
              </Button>
            </div>

            {/* Login Link */}
            <div className="text-center pt-2">
              <p className="text-sm text-gray-600">
                Already have an account?{" "}
                <Link
                  href="/admin/login"
                  className="font-medium text-emerald-600 hover:text-emerald-700 hover:underline"
                >
                  Sign In
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
