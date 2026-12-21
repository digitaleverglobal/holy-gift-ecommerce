"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Mail, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FaLaptop, FaStar } from "react-icons/fa";
import { ISiteConfig } from "@/features/admin/content-management/types/navbar.types";
import { getFullUrl } from "@/lib/uploadToCloud";

// Zod Schema
const schema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(6, "Password must be at least 6 characters"),
});

type FormData = z.infer<typeof schema>;

// Browser-side device type, used only for the admin login device gate.
// Desktop-site mode keeps a touch screen as the primary pointer, and iPad
// desktop-site mode reports Macintosh with multiple touch points.
const detectClientDeviceType = (): "mobile" | "tablet" | "desktop" => {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return "desktop";
  }
  const ua = navigator.userAgent || "";
  const touchPoints = navigator.maxTouchPoints || 0;
  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches;

  if (/ipad|tablet|playbook|silk|kindle/i.test(ua)) return "tablet";
  if (/android/i.test(ua) && !/mobile/i.test(ua)) return "tablet";
  if (/iphone|ipod|mobile|windows phone|blackberry|android/i.test(ua)) {
    return "mobile";
  }
  if (/macintosh/i.test(ua) && touchPoints > 1) return "tablet";
  if (coarsePointer) return window.innerWidth < 768 ? "mobile" : "tablet";
  return "desktop";
};

const LoginForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [siteConfig, setSiteConfig] = useState<ISiteConfig | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams?.get("redirect") || "/admin/dashboard";

  // Fetch site config on component mount
  useEffect(() => {
    const fetchSiteConfig = async () => {
      try {
        const response = await fetch(
          "/api/admin/content-management/site-config"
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

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    // A phone or tablet in "Desktop site" mode reports a desktop User-Agent,
    // so the browser sends what it actually is. The server cannot tell from
    // the User-Agent alone.
    const deviceType = detectClientDeviceType();
    try {
      // First, try direct API call to get proper error messages
      const loginResponse = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-device-type": deviceType,
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
        }),
      });

      const loginData = await loginResponse.json();

      if (loginResponse.ok && loginData.success) {
        // If direct API call succeeds, use NextAuth signIn for session management
        const res = await signIn("admin-login", {
          redirect: false,
          email: data.email,
          password: data.password,
          deviceType,
        });

        if (res?.ok) {
          toast.success("Admin login successfully");
          router.push(redirectPath);
          router.refresh();
        } else {
          toast.error("Session creation failed. Please try again.");
        }
      } else {
        // Show the specific error message from the API
        const errorMessage =
          loginData.message || loginData.error?.message || "Login failed";
        toast.error(errorMessage);
      }
    } catch (error: any) {
      toast.error(error?.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Side - Image Section */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative overflow-hidden">
        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage:
              "url('https://res.cloudinary.com/dlhp1vm7x/image/upload/v1757656335/HOLYGIFT_Cover_qrjmjk.png')",
          }}
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/90 via-emerald-800/85 to-teal-900/90" />

        {/* Content Overlay */}
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          {/* Logo/Brand */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 bg-white/20 backdrop-blur-sm ">
              <Image
                src={getFullUrl(siteConfig?.logo || "/logo.png")}
                alt={`${siteConfig?.site_name || "HolyGift"} Logo`}
                layout="fill"
                objectFit="cover"
                className="rounded"
              />
            </div>
            <span className="text-xl font-bold">
              {siteConfig?.site_name || "HolyGift"}
            </span>
          </div>

          {/* Center Content */}
          <div className="space-y-6 max-w-xl">
            <h2 className="text-4xl xl:text-5xl font-bold leading-tight">
              Corporate and promotional gift item supplier in Bangladesh
            </h2>
            <p className="text-lg text-emerald-100/90 leading-relaxed campaign-title-bengali">
              ঠিকানা : 500/3 - C (খিলগাঁও মডেল কলেজের পিছনের রাস্তা), খিলগাঁও
              ঢাকা ১২১৯ ।
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center gap-2 text-sm text-emerald-100/70">
            <FaLaptop className="w-4 h-4" />
            <span>Developed by Soft Hexis.</span>
          </div>
        </div>
      </div>

      {/* Right Side - Form Section */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 lg:p-12 bg-white">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center mb-4">
              <div className="flex items-center justify-center w-12 h-12 bg-white/20 backdrop-blur-sm ">
                <Image
                  src={getFullUrl(siteConfig?.logo || "/logo.png")}
                  alt={`${siteConfig?.site_name || "HolyGift"} Logo`}
                  layout="fill"
                  objectFit="cover"
                  className="rounded"
                />
              </div>
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {siteConfig?.site_name || "HolyGift"} Admin
            </h1>
          </div>

          {/* Form Header */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-[#333333] mb-2">
              Welcome back
            </h2>
            <p className="text-gray-600">
              Sign in to access your admin dashboard
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-gray-700"
              >
                Email Address
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail
                    className={cn(
                      "h-5 w-5 transition-colors duration-200",
                      errors.email
                        ? "text-red-500"
                        : "text-gray-400 group-focus-within:text-emerald-600"
                    )}
                  />
                </div>
                <input
                  type="email"
                  id="email"
                  {...register("email")}
                  className={cn(
                    "w-full pl-12 pr-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0",
                    errors.email
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20 bg-red-50/50"
                      : "border-gray-300 focus:border-emerald-500 focus:ring-emerald-500/20 hover:border-gray-400"
                  )}
                  placeholder="admin@company.com"
                  disabled={isLoading}
                />
              </div>
              {errors.email && (
                <p className="text-red-600 text-sm font-medium flex items-center gap-1.5">
                  <span className="inline-block w-1 h-1 rounded-full bg-red-600" />
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-gray-700"
              >
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock
                    className={cn(
                      "h-5 w-5 transition-colors duration-200",
                      errors.password
                        ? "text-red-500"
                        : "text-gray-400 group-focus-within:text-emerald-600"
                    )}
                  />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  {...register("password")}
                  className={cn(
                    "w-full pl-12 pr-12 py-3 border rounded-lg text-gray-900 placeholder-gray-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0",
                    errors.password
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20 bg-red-50/50"
                      : "border-gray-300 focus:border-emerald-500 focus:ring-emerald-500/20 hover:border-gray-400"
                  )}
                  placeholder="Enter your password"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200 focus:outline-none"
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
                <p className="text-red-600 text-sm font-medium flex items-center gap-1.5">
                  <span className="inline-block w-1 h-1 rounded-full bg-red-600" />
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            {/* <div className="flex items-center justify-between pt-1">
              <label className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-2 focus:ring-emerald-500/30 focus:ring-offset-0 transition-all duration-200 cursor-pointer"
                />
                <span className="ml-2.5 text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors duration-200">
                  Remember me
                </span>
              </label>
              <a
                href="#"
                className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 transition-colors duration-200 focus:outline-none focus:underline"
              >
                Forgot password?
              </a>
            </div> */}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              size="lg"
              className="w-full py-4 bg-gradient-to-tr from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Signing in...</span>
                </span>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          {/* Footer Links */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-600">
              Need access?{" "}
              <Link
                href="/support"
                className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors duration-200 focus:outline-none focus:underline"
              >
                Contact Support
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
