"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { toast } from "sonner";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Calendar,
  Camera,
  Lock,
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
  Upload,
  X,
} from "lucide-react";
import {
  ProfileUpdateData,
  PasswordUpdateData,
  profileUpdateSchema,
  passwordUpdateSchema,
} from "../schema/profile.schema";
import { profileClient, AdminProfile } from "../lib/profileClient";
import { IUserSession } from "@/hook/useHasPermission";
import { uploadToCloudinary } from "@/lib/cloudinary";

interface ProfileSettingsContainerProps {
  user: IUserSession;
}

export const ProfileSettingsContainer: React.FC<
  ProfileSettingsContainerProps
> = ({ user }) => {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Profile form
  const profileForm = useForm<ProfileUpdateData>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      image: "",
    },
  });

  // Password form
  const passwordForm = useForm<PasswordUpdateData>({
    resolver: zodResolver(passwordUpdateSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Fetch profile data
  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await profileClient.getProfile();
      if (response.success && response.data) {
        setProfile(response.data);
        profileForm.reset({
          name: response.data.name || "",
          email: response.data.email,
          phone: response.data.phone || "",
          address: response.data.address || "",
          image: response.data.image || "",
        });
      } else {
        toast.error(response.message || "Failed to fetch profile");
      }
    } catch (error) {
      toast.error("Error fetching profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Clean up object URL when image file changes or component unmounts
  useEffect(() => {
    return () => {
      if (imageFile) {
        URL.revokeObjectURL(URL.createObjectURL(imageFile));
      }
    };
  }, [imageFile]);

  // Handle profile update
  const onProfileSubmit = async (data: ProfileUpdateData) => {
    try {
      setUpdating(true);

      // Upload image to Cloudinary if a new file is selected
      let imageUrl = data.image;
      if (imageFile) {
        try {
          imageUrl = await uploadToCloudinary(imageFile);
          toast.success("Image uploaded successfully");
        } catch (error) {
          toast.error("Failed to upload image");
          setUpdating(false);
          return;
        }
      }

      // Update the data with the new image URL
      const updateData = {
        ...data,
        image: imageUrl,
      };

      const response = await profileClient.updateProfile(updateData);

      if (response.success) {
        toast.success("Profile updated successfully");
        if (response.data) {
          setProfile(response.data);
          // Update form with new image URL
          profileForm.setValue("image", response.data.image || "");
        }
        // Clear the file selection
        setImageFile(null);
        const input = document.getElementById(
          "profile-image-input"
        ) as HTMLInputElement;
        if (input) input.value = "";
      } else {
        toast.error(response.message || "Failed to update profile");
      }
    } catch (error) {
      toast.error("Error updating profile");
    } finally {
      setUpdating(false);
    }
  };

  // Handle password update
  const onPasswordSubmit = async (data: PasswordUpdateData) => {
    try {
      setUpdating(true);
      const response = await profileClient.updatePassword(data);

      if (response.success) {
        toast.success("Password updated successfully");
        passwordForm.reset();
      } else {
        toast.error(response.message || "Failed to update password");
      }
    } catch (error) {
      toast.error("Error updating password");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading profile...</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <Card className="border-red-200">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-700 mb-2">
              Failed to Load Profile
            </h3>
            <p className="text-red-600 mb-4">
              Unable to fetch your profile information.
            </p>
            <Button onClick={fetchProfile} variant="outline">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto space-y-6">
      {/* Profile Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center space-x-6">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage
                  src={profile.image}
                  alt={profile.name || "Admin"}
                  className="object-cover"
                />
                <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                  {profile.name?.charAt(0).toUpperCase() || "A"}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900">
                {profile.name || "Admin User"}
              </h1>
              <p className="text-gray-500 mb-2">{profile.email}</p>
              <div className="flex items-center space-x-4">
                <Badge
                  variant={
                    profile.role === "superadmin" ? "default" : "secondary"
                  }
                >
                  <Shield className="h-3 w-3 mr-1" />
                  {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                </Badge>
                {profile.admin_role && (
                  <Badge variant="outline">{profile.admin_role.name}</Badge>
                )}
                <Badge
                  variant={profile.isActive ? "default" : "destructive"}
                  className="bg-emerald-500"
                >
                  {profile.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile Details and Settings */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">Profile Information</TabsTrigger>
          <TabsTrigger value="security">Security Settings</TabsTrigger>
          <TabsTrigger value="activity">Account Activity</TabsTrigger>
        </TabsList>

        {/* Profile Information Tab */}
        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                Personal Information
              </CardTitle>
              <CardDescription>
                Update your personal details and contact information. Role and
                access permissions cannot be modified.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...profileForm}>
                <form
                  onSubmit={profileForm.handleSubmit(onProfileSubmit)}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={profileForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Full Name
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter your full name"
                              {...field}
                              className="h-11 transition-colors focus:border-blue-500 focus:ring-blue-500"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={profileForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Email Address
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                              <Input
                                placeholder="Enter your email"
                                {...field}
                                disabled
                                className="h-11  pl-10 transition-colors focus:border-blue-500 focus:ring-blue-500"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={profileForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Phone Number
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                              <Input
                                placeholder="Enter your phone number"
                                {...field}
                                className="h-11 pl-10 transition-colors focus:border-blue-500 focus:ring-blue-500"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={profileForm.control}
                      name="image"
                      render={({ field }) => (
                        <FormItem className="col-span-full">
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Profile Image
                          </FormLabel>
                          <FormControl>
                            <div className="space-y-4">
                              {/* Upload Area */}
                              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 transition-colors hover:border-gray-400 bg-gray-50/50">
                                {imageFile ? (
                                  /* New Image Preview */
                                  <div className="relative">
                                    <div className="w-full max-w-xs mx-auto">
                                      <img
                                        src={URL.createObjectURL(imageFile)}
                                        alt="New profile preview"
                                        className="w-full h-48 object-cover rounded-lg border-2 border-gray-200 shadow-sm"
                                      />
                                      <Button
                                        type="button"
                                        variant="destructive"
                                        size="icon"
                                        className="absolute -top-2 -right-2 h-8 w-8 rounded-full shadow-lg"
                                        onClick={() => {
                                          URL.revokeObjectURL(
                                            URL.createObjectURL(imageFile)
                                          );
                                          setImageFile(null);
                                          const input = document.getElementById(
                                            "profile-image-input"
                                          ) as HTMLInputElement;
                                          if (input) input.value = "";
                                        }}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                    <div className="text-center mt-4">
                                      <Badge
                                        variant="default"
                                        className="bg-green-600"
                                      >
                                        New Image Selected
                                      </Badge>
                                      <p className="text-xs text-gray-500 mt-2">
                                        Click save to update your profile image
                                      </p>
                                    </div>
                                  </div>
                                ) : (
                                  /* Upload Interface */
                                  <div className="text-center space-y-3">
                                    <div className="mx-auto w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                                      <Upload className="h-6 w-6 text-blue-600" />
                                    </div>
                                    <div>
                                      <p className="text-sm font-medium text-gray-900 mb-1">
                                        Click to upload or drag and drop
                                      </p>
                                      <p className="text-xs text-gray-500">
                                        PNG, JPG, GIF up to 10MB
                                      </p>
                                    </div>
                                    <div className="flex gap-2 justify-center">
                                      <Button
                                        type="button"
                                        onClick={() =>
                                          document
                                            .getElementById(
                                              "profile-image-input"
                                            )
                                            ?.click()
                                        }
                                        size="sm"
                                        className="h-9"
                                      >
                                        <Upload className="h-4 w-4 mr-2" />
                                        Choose File
                                      </Button>
                                    </div>
                                  </div>
                                )}
                                <Input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      if (file.type.startsWith("image/")) {
                                        setImageFile(file);
                                      } else {
                                        toast.error(
                                          "Only image files are allowed"
                                        );
                                        e.target.value = "";
                                      }
                                    }
                                  }}
                                  className="hidden"
                                  id="profile-image-input"
                                />
                              </div>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={profileForm.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Address
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                            <Textarea
                              placeholder="Enter your address"
                              className="min-h-[80px] pl-10 transition-colors focus:border-blue-500 focus:ring-blue-500 resize-none"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Separator />

                  <div className="flex justify-end pt-4">
                    <Button
                      type="submit"
                      disabled={updating}
                      className="min-w-[120px] bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
                    >
                      {updating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Lock className="h-5 w-5 mr-2" />
                Change Password
              </CardTitle>
              <CardDescription>
                Update your password to keep your account secure. Use a strong
                password with at least 8 characters.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...passwordForm}>
                <form
                  onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
                  className="space-y-6"
                >
                  <FormField
                    control={passwordForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Current Password
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                            <Input
                              type="password"
                              placeholder="Enter your current password"
                              {...field}
                              className="h-11 pl-10 transition-colors focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={passwordForm.control}
                      name="newPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            New Password
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Enter new password"
                              {...field}
                              className="h-11 transition-colors focus:border-blue-500 focus:ring-blue-500"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={passwordForm.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Confirm New Password
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Confirm new password"
                              {...field}
                              className="h-11 transition-colors focus:border-blue-500 focus:ring-blue-500"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <div className="flex items-start">
                      <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 mr-3" />
                      <div>
                        <h4 className="text-sm font-medium text-blue-800 mb-1">
                          Password Requirements
                        </h4>
                        <ul className="text-sm text-blue-700 space-y-1">
                          <li>• At least 8 characters long</li>
                          <li>• Contains at least one uppercase letter</li>
                          <li>• Contains at least one lowercase letter</li>
                          <li>• Contains at least one number</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-end pt-4">
                    <Button
                      type="submit"
                      disabled={updating}
                      className="min-w-[140px] bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
                    >
                      {updating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4 mr-2" />
                          Update Password
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Account Activity Tab */}
        <TabsContent value="activity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Account Information
              </CardTitle>
              <CardDescription>
                View your account details and activity information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">
                      Account Status
                    </Label>
                    <div className="flex items-center mt-1">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      <span className="text-sm font-medium">
                        {profile.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-500">
                      Role
                    </Label>
                    <div className="mt-1">
                      <Badge
                        variant={
                          profile.role === "superadmin"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {profile.role.charAt(0).toUpperCase() +
                          profile.role.slice(1)}
                      </Badge>
                    </div>
                  </div>

                  {profile.admin_role && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">
                        Admin Role
                      </Label>
                      <div className="mt-1">
                        <Badge variant="outline">
                          {profile.admin_role.name}
                        </Badge>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">
                      Account Created
                    </Label>
                    <p className="text-sm mt-1">
                      {new Date(profile.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-500">
                      Last Updated
                    </Label>
                    <p className="text-sm mt-1">
                      {new Date(profile.updatedAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
