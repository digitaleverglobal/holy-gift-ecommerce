// "use client";
// import React, { useState } from "react";
// import { useForm } from "react-hook-form";
// import { z } from "zod";
// import { zodResolver } from "@hookform/resolvers/zod";
// import { Eye, EyeOff, Mail, Lock, ShoppingBag, Loader2 } from "lucide-react";
// import { toast } from "sonner";
// import { useRouter, useSearchParams } from "next/navigation";
// import { signIn } from "next-auth/react";

// // Zod Schema
// const schema = z.object({
//   email: z.string().min(1, "Email is required").email("Invalid email address"),
//   password: z
//     .string()
//     .min(1, "Password is required")
//     .min(6, "Password must be at least 6 characters"),
// });

// type FormData = z.infer<typeof schema>;

// const LoginForm = () => {
//   const [showPassword, setShowPassword] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);

//   const router = useRouter();
//   const searchParams = useSearchParams();

//   const redirectPath = searchParams.get("redirect") || "/admin/dashboard";

//   const {
//     register,
//     handleSubmit,
//     formState: { errors },
//   } = useForm<FormData>({
//     resolver: zodResolver(schema),
//   });

//   const onSubmit = async (data: FormData) => {
//     setIsLoading(true);
//     try {
//       const res = await signIn("credentials", {
//         redirect: false,
//         email: data.email,
//         password: data.password,
//       });
//       if (res?.ok) {
//         // Redirect to admin dashboard
//         router.push(redirectPath);
//         toast.success("Admin login successfully");
//         router.refresh();
//       } else {
//         toast.error(res?.error || "Login failed");
//       }
//     } catch (error) {
//       toast.error("Login failed. Please try again.");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen relative overflow-hidden">
//       {/* Background */}
//       <div
//         className="absolute inset-0 bg-cover bg-center bg-no-repeat"
//         style={{
//           backgroundImage: `url('https://res.cloudinary.com/dlhp1vm7x/image/upload/v1757656335/HOLYGIFT_Cover_qrjmjk.png')`,
//         }}
//       >
//         <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/50 via-green-900/45 to-teal-900/9=50 backdrop-blur-xs"></div>
//       </div>

//       {/* Form Container */}
//       <div className="relative z-20 min-h-screen flex items-center justify-center p-4">
//         <div className="w-full max-w-md">
//           <div className="text-center mb-8 animate-fade-in">
//             <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-emerald-600 to-green-600 rounded-2xl mb-4 transform hover:scale-110 transition-transform duration-300 shadow-lg">
//               <ShoppingBag className="w-8 h-8 text-white" />
//             </div>
//             <h1 className="text-2xl font-semibold text-white mb-2">
//               Admin Portal
//             </h1>
//             <p className="text-green-100">Welcome back to your dashboard</p>
//           </div>

//           <div className="bg-white/15 backdrop-blur-xl border border-white/25 rounded-xl p-8 shadow-2xl transform  transition-all duration-300">
//             <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
//               {/* Email */}
//               <div className="space-y-2">
//                 <label
//                   htmlFor="email"
//                   className="block text-sm font-medium text-green-100"
//                 >
//                   Email Address
//                 </label>
//                 <div className="relative">
//                   <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
//                     <Mail className="h-5 w-5 text-green-300" />
//                   </div>
//                   <input
//                     type="email"
//                     id="email"
//                     {...register("email")}
//                     className={`w-full pl-12 pr-4 py-3 bg-white/10 border ${
//                       errors.email ? "border-red-400" : "border-white/20"
//                     } rounded-xl text-white placeholder-green-200 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition-all duration-300`}
//                     placeholder="admin@company.com"
//                   />
//                 </div>
//                 {errors.email && (
//                   <p className="text-red-400 text-sm animate-shake">
//                     {errors.email.message}
//                   </p>
//                 )}
//               </div>

//               {/* Password */}
//               <div className="space-y-2">
//                 <label
//                   htmlFor="password"
//                   className="block text-sm font-medium text-green-100"
//                 >
//                   Password
//                 </label>
//                 <div className="relative">
//                   <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
//                     <Lock className="h-5 w-5 text-green-300" />
//                   </div>
//                   <input
//                     type={showPassword ? "text" : "password"}
//                     id="password"
//                     {...register("password")}
//                     className={`w-full pl-12 pr-12 py-3 bg-white/10 border ${
//                       errors.password ? "border-red-400" : "border-white/20"
//                     } rounded-xl text-white placeholder-green-200 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition-all duration-300`}
//                     placeholder="Enter your password"
//                   />
//                   <button
//                     type="button"
//                     onClick={() => setShowPassword(!showPassword)}
//                     className="absolute inset-y-0 right-0 pr-4 flex items-center text-green-300 hover:text-white transition-colors duration-200"
//                   >
//                     {showPassword ? (
//                       <EyeOff className="h-5 w-5" />
//                     ) : (
//                       <Eye className="h-5 w-5" />
//                     )}
//                   </button>
//                 </div>
//                 {errors.password && (
//                   <p className="text-red-400 text-sm animate-shake">
//                     {errors.password.message}
//                   </p>
//                 )}
//               </div>

//               {/* Remember Me */}
//               <div className="flex items-center justify-between">
//                 <label className="flex items-center">
//                   <input
//                     type="checkbox"
//                     className="rounded border-white/20 bg-white/10 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-0"
//                   />
//                   <span className="ml-2 text-sm text-green-200">
//                     Remember me
//                   </span>
//                 </label>
//                 <a
//                   href="#"
//                   className="text-sm text-emerald-300 hover:text-emerald-200 transition-colors duration-200"
//                 >
//                   Forgot password?
//                 </a>
//               </div>

//               {/* Submit */}
//               <button
//                 type="submit"
//                 disabled={isLoading}
//                 className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-emerald-700 hover:to-green-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-transparent transform hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
//               >
//                 {isLoading ? (
//                   <div className="flex items-center justify-center">
//                     <Loader2 className="w-5 h-5 animate-spin mr-2" />
//                     Signing in...
//                   </div>
//                 ) : (
//                   "Sign In"
//                 )}
//               </button>
//             </form>

//             <div className="mt-6 text-center">
//               <p className="text-sm text-slate-400">
//                 Protected by enterprise security
//               </p>
//             </div>
//           </div>

//           {/* Additional Info */}
//           <div className="text-center mt-6">
//             <p className="text-green-200 text-sm">
//               Need access?{" "}
//               <a
//                 href="#"
//                 className="text-emerald-300 hover:text-emerald-200 transition-colors duration-200"
//               >
//                 Contact IT Support
//               </a>
//             </p>
//           </div>
//         </div>
//       </div>

//       {/* Animations */}
//       <style jsx>{`
//         @keyframes fade-in {
//           from {
//             opacity: 0;
//             transform: translateY(-20px);
//           }
//           to {
//             opacity: 1;
//             transform: translateY(0);
//           }
//         }

//         @keyframes shake {
//           0%,
//           100% {
//             transform: translateX(0);
//           }
//           25% {
//             transform: translateX(-5px);
//           }
//           75% {
//             transform: translateX(5px);
//           }
//         }

//         .animate-fade-in {
//           animation: fade-in 0.6s ease-out;
//         }

//         .animate-shake {
//           animation: shake 0.5s ease-in-out;
//         }
//       `}</style>
//     </div>
//   );
// };

// export default LoginForm;
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ShoppingBag,
  Loader2,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FaLaptop, FaStar } from "react-icons/fa";

// Zod Schema
const schema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(6, "Password must be at least 6 characters"),
});

type FormData = z.infer<typeof schema>;

const LoginForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/admin/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: data.email,
        password: data.password,
      });

      if (res?.ok) {
        toast.success("Admin login successfully");
        router.push(redirectPath);
        router.refresh();
      } else {
        toast.error(res?.error || "Login failed");
      }
    } catch (error) {
      toast.error("Login failed. Please try again.");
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
                src="/logo.png"
                alt="HolyGift Logo"
                layout="fill"
                objectFit="cover"
                className="rounded"
              />
            </div>
            <span className="text-xl font-bold">HolyGift</span>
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
                  src="/logo.png"
                  alt="HolyGift Logo"
                  layout="fill"
                  objectFit="cover"
                  className="rounded"
                />
              </div>
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">
              HolyGift Admin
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
            <div className="flex items-center justify-between pt-1">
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
