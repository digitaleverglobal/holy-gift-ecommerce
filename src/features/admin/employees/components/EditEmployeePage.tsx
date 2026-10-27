"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Save,
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Lock,
  Camera,
  X,
  CheckCircle,
  Banknote,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { adminService } from "../service/adminService";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { IRole } from "../../role/types/role.types";
import { IAdmin } from "../../admins/types/admin.types";

// Form validation schema
const editAdminSchema = z
  .object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(50, "Name must be less than 50 characters"),
    email: z.string().email("Please enter a valid email address"),
    phone: z
      .string()
      .min(10, "Phone number must be at least 10 digits")
      .regex(
        /^[\+]?[1-9][\d]{9,15}$/,
        "Please enter a valid phone number with country code (e.g., +8801234567890)",
      ),
    address: z
      .string()
      .min(10, "Address must be at least 10 characters")
      .max(200, "Address must be less than 200 characters"),
    admin_role: z.string().min(1, "Please select a role"),
    basic_salary: z.number().min(0, "Salary must be 0 or greater").optional(),
    employee_id: z.string().trim().optional(),
    isActive: z.boolean(),
    password: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine(
        (value) => !value || value.length === 0 || value.length >= 8,
        "Password must be at least 8 characters",
      )
      .refine(
        (value) =>
          !value ||
          value.length === 0 ||
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value),
        "Password must contain at least one uppercase letter, one lowercase letter, and one number",
      ),
    confirmPassword: z.string().optional().or(z.literal("")),
  })
  .refine(
    (data) =>
      !data.password ||
      data.password.length === 0 ||
      data.password === data.confirmPassword,
    {
      message: "Passwords don't match",
      path: ["confirmPassword"],
    },
  );

type EditAdminForm = z.infer<typeof editAdminSchema>;

interface EditEmployeePageProps {
  adminData: IAdmin;
  adminRoles: IRole[];
}

export default function EditEmployeePage({
  adminData,
  adminRoles,
}: EditEmployeePageProps) {
  const [profileImage, setProfileImage] = useState<string | null>(
    adminData.image || null,
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();
  const isSuperAdmin = adminData.role === "superadmin";

  const form = useForm<EditAdminForm>({
    resolver: zodResolver(editAdminSchema),
    defaultValues: {
      name: adminData.name || "",
      email: adminData.email || "",
      phone: adminData.phone || "",
      address: adminData.address || "",
      admin_role: (adminData.admin_role as any)?.id || "",
      basic_salary: (adminData as any).basic_salary || 0,
      employee_id: (adminData as any).employee_id || "",
      isActive: adminData.isActive ?? true,
      password: "",
      confirmPassword: "",
    },
  });

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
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

    const reader = new FileReader();
    reader.onload = (e) => {
      setProfileImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    try {
      setUploading(true);
      const cloudinaryRes = await uploadToCloudinary(file);

      if (cloudinaryRes) {
        setProfileImage(cloudinaryRes);
      }
    } catch (err: any) {
      toast.error("Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    setProfileImage(null);
    setImageFile(null);
  };

  const onSubmit = async (data: EditAdminForm) => {
    const formData: any = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      address: data.address,
      admin_role: data.admin_role,
      basic_salary: data.basic_salary || 0,
      employee_id: data.employee_id?.trim() || "",
      isActive: data.isActive,
      ...(profileImage && { image: profileImage }),
    };

    // Only include password if it's not empty
    if (data.password && data.password.trim().length > 0) {
      formData.password = data.password;
    }

    try {
      const response = await adminService.update(adminData.id, formData);
      if (response.success) {
        toast.success("Admin updated successfully!");
        router.push("/admin/user-management/admins");
      }
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    }
  };

  return (
    <div className=" mx-auto ">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Edit Admin</h1>
            <p className="text-sm text-gray-600 mt-1">
              Update administrator details
            </p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <Card className="border border-gray-200 rounded-lg shadow-none pt-0  ">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-gray-900">
                  {/* Admin Details */}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Profile Picture Section */}
                  <div className="md:col-span-1 flex flex-col items-center space-y-4">
                    <Avatar className="h-24 w-24 border-2 border-gray-200">
                      <AvatarImage src={profileImage || undefined} />
                      <AvatarFallback className="bg-gray-100 text-gray-400">
                        <User className="h-12 w-12" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col items-center space-y-2">
                      <Label
                        htmlFor="profile-image"
                        className={
                          isSuperAdmin
                            ? "cursor-not-allowed opacity-50"
                            : "cursor-pointer"
                        }
                      >
                        <div className="flex items-center gap-2 px-3 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors">
                          <Camera className="h-4 w-4" />
                          <span>
                            {uploading ? "Uploading..." : "Upload Image"}
                          </span>
                        </div>
                      </Label>
                      <Input
                        id="profile-image"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                        disabled={uploading || isSuperAdmin}
                      />
                      {profileImage && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 border-red-300"
                          onClick={removeImage}
                          disabled={isSuperAdmin}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Remove
                        </Button>
                      )}
                      <p className="text-xs text-gray-500 text-center">
                        JPG, PNG, GIF (Max 5MB) - Optional
                      </p>
                    </div>
                  </div>

                  {/* Form Fields */}
                  <div className="md:col-span-2 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Full Name *
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                  placeholder="Enter full name"
                                  className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                  disabled={isSuperAdmin}
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Email Address *
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                  placeholder="Enter email address"
                                  className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                  disabled={isSuperAdmin}
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            {isSuperAdmin && (
                              <p className="text-xs text-gray-500 mt-1">
                                Superadmin email cannot be changed
                              </p>
                            )}
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Phone Number (with country code) *
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                  placeholder="+8801234567891"
                                  className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                  disabled={isSuperAdmin}
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="employee_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Employee ID
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g. EMP-001"
                                className="border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                {...field}
                              />
                            </FormControl>
                            <p className="text-xs text-gray-600 mt-1">
                              A unique code for this employee — duplicates are
                              rejected
                            </p>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="admin_role"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Role *
                            </FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              disabled={isSuperAdmin}
                            >
                              <FormControl>
                                <SelectTrigger className="border-gray-200 w-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md">
                                  <div className="flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-gray-400" />
                                    <SelectValue placeholder="Select a role" />
                                  </div>
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {adminRoles?.map((role) => (
                                  <SelectItem
                                    key={String(role._id)}
                                    value={String(role._id)}
                                  >
                                    {role.role_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="basic_salary"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Basic Salary (Agent Incentive)
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Banknote className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                  type="number"
                                  placeholder="Enter monthly salary"
                                  className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                  disabled={isSuperAdmin}
                                  {...field}
                                  onChange={(e) =>
                                    field.onChange(
                                      e.target.value
                                        ? parseFloat(e.target.value)
                                        : 0,
                                    )
                                  }
                                />
                              </div>
                            </FormControl>
                            <p className="text-xs text-gray-600 mt-1">
                              For agent incentive calculation, please put the
                              salary of this agent
                            </p>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="isActive"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Status *
                            </FormLabel>
                            <Select
                              onValueChange={(value) =>
                                field.onChange(value === "true")
                              }
                              defaultValue={field.value ? "true" : "false"}
                              disabled={isSuperAdmin}
                            >
                              <FormControl>
                                <SelectTrigger className="border-gray-200 w-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle className="h-4 w-4 text-gray-400" />
                                    <SelectValue placeholder="Select status" />
                                  </div>
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="true">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    Active
                                  </div>
                                </SelectItem>
                                <SelectItem value="false">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                    Inactive
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Address *
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                              <Textarea
                                placeholder="Enter full address"
                                className="pl-10 min-h-[80px] border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                disabled={isSuperAdmin}
                                {...field}
                              />
                            </div>
                          </FormControl>
                          <FormMessage className="text-xs text-red-600" />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Password
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                  type="password"
                                  placeholder="Enter new password (optional)"
                                  className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                  disabled={isSuperAdmin}
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <p className="text-xs text-gray-600 mt-1">
                              {isSuperAdmin
                                ? "Superadmin password cannot be changed"
                                : "To save please enter a new password or previous password"}
                            </p>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="confirmPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-gray-700">
                              Confirm Password
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                  type="password"
                                  placeholder="Confirm new password"
                                  className="pl-10 border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-md transition-colors"
                                  disabled={isSuperAdmin}
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage className="text-xs text-red-600" />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Form Actions */}
            <div className="flex justify-end gap-4 pt-4">
              <Link href="/admin/user-management/admins">
                <Button
                  type="button"
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-100 rounded-md px-4 py-2"
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                className="bg-blue-600 text-white hover:bg-blue-700 rounded-md px-4 py-2 transition-colors"
                disabled={
                  form.formState.isSubmitting || uploading || isSuperAdmin
                }
              >
                <Save className="w-4 h-4 mr-2" />
                {form.formState.isSubmitting ? "Updating..." : "Update Admin"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
