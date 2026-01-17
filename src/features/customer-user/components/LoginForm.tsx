"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Mail, Lock, Phone, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "next-auth/react";
import { loginSchema } from "../validation/customer.auth.vailadtion";

type LoginFormData = z.infer<typeof loginSchema>;

export default function CustomerLoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const phoneOrEmail = watch("phoneOrEmail");
  const isEmail = phoneOrEmail && /^[\w.-]+@[\w.-]+\.\w+$/.test(phoneOrEmail);
  const isPhone =
    phoneOrEmail && /^01[3-9]\d{8}$/.test(phoneOrEmail.replace(/\D/g, ""));

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      // Clean phone number if it's a phone
      let cleanedInput = data.phoneOrEmail;
      if (!isEmail && isPhone) {
        cleanedInput = data.phoneOrEmail.replace(/\D/g, "");
      }

      // First, try direct API call to get proper error messages
      const loginResponse = await fetch("/api/customer/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phoneOrEmail: cleanedInput,
          password: data.password,
        }),
      });

      const loginData = await loginResponse.json();

      if (loginResponse.ok && loginData.success) {
        // If direct API call succeeds, use NextAuth signIn for session management
        const result = await signIn("customer-login", {
          phoneOrEmail: cleanedInput,
          password: data.password,
          redirect: false,
        });

        if (result?.ok) {
          toast.success("Login successful!");
          router.push("/customer/dashboard/profile");
          router.refresh();
        } else {
          toast.error("Session creation failed. Please try again.");
        }
      } else {
        const errorMessage =
          loginData.error?.message || loginData.message || "Login failed";
        toast.error(errorMessage);
      }
    } catch (error: any) {
      toast.error(error?.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      await signIn("google", {
        callbackUrl: "/customer/dashboard/profile",
        redirect: true,
      });
    } catch (error: any) {
      toast.error("Google sign-in failed. Please try again.");
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="bg-[url('/loginpattern.jpg')] bg-cover bg-center">
      <div className="min-h-screen flex items-center justify-center p-4 bg-white/80  py-12">
        <div className="w-full max-w-md ">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl p-8 border border-white/30 ring-1 ring-black/5 before:absolute before:inset-0 before:rounded-2xl before:bg-gradient-to-br before:from-white/20 before:to-transparent before:pointer-events-none relative overflow-hidden">
            {/* Header */}
            <div className="text-center mb-8 relative z-10">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Welcome Back
              </h1>
              <p className="text-gray-600">
                Sign in to your account to continue
              </p>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-5 relative z-10"
            >
              {/* Phone/Email Field */}
              <div className="space-y-2">
                <Label
                  htmlFor="phoneOrEmail"
                  className="block text-sm font-semibold text-gray-700"
                >
                  Phone Number or Email *
                </Label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    {isEmail ? (
                      <Mail
                        className={cn(
                          "h-5 w-5 transition-colors duration-200",
                          errors.phoneOrEmail
                            ? "text-red-500"
                            : "text-gray-400 group-focus-within:text-emerald-600"
                        )}
                      />
                    ) : (
                      <Phone
                        className={cn(
                          "h-5 w-5 transition-colors duration-200",
                          errors.phoneOrEmail
                            ? "text-red-500"
                            : "text-gray-400 group-focus-within:text-emerald-600"
                        )}
                      />
                    )}
                  </div>
                  <Input
                    type="text"
                    id="phoneOrEmail"
                    {...register("phoneOrEmail")}
                    className={cn(
                      "pl-12",
                      errors.phoneOrEmail
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/20 bg-red-50/50"
                        : "border-gray-300 focus:border-emerald-500 focus:ring-emerald-500/20"
                    )}
                    placeholder={
                      isEmail ? "your.email@example.com" : "01XXXXXXXXX"
                    }
                    disabled={isLoading}
                  />
                </div>
                {errors.phoneOrEmail && (
                  <p className="text-red-600 text-sm font-medium flex items-center gap-1.5">
                    <span className="inline-block w-1 h-1 rounded-full bg-red-600" />
                    {errors.phoneOrEmail.message}
                  </p>
                )}
                {phoneOrEmail && !isEmail && !isPhone && (
                  <p className="text-yellow-600 text-xs">
                    Please enter a valid phone number (01XXXXXXXXX) or email
                    address
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="block text-sm font-semibold text-gray-700"
                >
                  Password *
                </Label>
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
                  <Input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    {...register("password")}
                    className={cn(
                      "pl-12 pr-12",
                      errors.password
                        ? "border-red-300 focus:border-red-500 focus:ring-red-500/20 bg-red-50/50"
                        : "border-gray-300 focus:border-emerald-500 focus:ring-emerald-500/20"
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

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500">
                    Or continue with
                  </span>
                </div>
              </div>

              {/* Google Sign In Button */}
              <Button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading || isLoading}
                variant="outline"
                size="lg"
                className="w-full py-4 border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGoogleLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Connecting to Google...</span>
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-3">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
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
                    <span className="font-medium text-gray-700">
                      Sign in with Google
                    </span>
                  </span>
                )}
              </Button>
            </form>

            {/* Footer Links */}
            <div className="mt-6 text-center space-y-2 relative z-10">
              <p className="text-sm text-gray-600">
                Don't have an account?{" "}
                <Link
                  href="/registration"
                  className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline transition-colors duration-200"
                >
                  Create Account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
