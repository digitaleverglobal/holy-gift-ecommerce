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
