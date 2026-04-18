<<<<<<< HEAD
"use client";
import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, Search, RefreshCw } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-pink-400/20 to-orange-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-blue-600/10 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 text-center max-w-2xl mx-auto">
        {/* 404 Animation */}
        <div className="mb-8 relative">
          <div className="text-8xl sm:text-9xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent animate-pulse">
            404
          </div>

          {/* Floating Elements */}
          <div className="absolute -top-4 -left-4 w-8 h-8 bg-blue-500/20 rounded-full animate-bounce delay-300"></div>
          <div className="absolute -top-2 -right-8 w-6 h-6 bg-purple-500/20 rounded-full animate-bounce delay-700"></div>
          <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-pink-500/20 rounded-full animate-bounce delay-1000"></div>
        </div>

        {/* Error Message */}
        <div className="mb-8 space-y-4">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 dark:text-slate-100 mb-4">
            Oops! Page Not Found
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-300 mb-2">
            The page you're looking for seems to have wandered off into the
            digital void.
          </p>
          <p className="text-base text-slate-500 dark:text-slate-400">
            Don't worry, even the best explorers sometimes take a wrong turn.
          </p>
        </div>

        {/* Illustration */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center shadow-lg">
              <Search className="w-16 h-16 text-blue-500 dark:text-blue-400 animate-pulse" />
            </div>

            {/* Orbiting Elements */}
            <div
              className="absolute inset-0 animate-spin"
              style={{ animationDuration: "10s" }}
            >
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-blue-400 rounded-full"></div>
            </div>
            <div
              className="absolute inset-0 animate-spin"
              style={{
                animationDuration: "15s",
                animationDirection: "reverse",
              }}
            >
              <div className="absolute top-1/2 -right-2 transform -translate-y-1/2 w-2 h-2 bg-purple-400 rounded-full"></div>
            </div>
            <div
              className="absolute inset-0 animate-spin"
              style={{ animationDuration: "12s" }}
            >
              <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-2.5 h-2.5 bg-pink-400 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
          <Link href="/">
            <Button
              size="lg"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            >
              <Home className="w-5 h-5 mr-2" />
              Back to Home
            </Button>
          </Link>

          <Button
            variant="outline"
            size="lg"
            onClick={() => window.history.back()}
            className="border-2 border-slate-300 dark:border-slate-600 hover:border-blue-500 dark:hover:border-blue-400 transition-all duration-300 transform hover:scale-105"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Go Back
          </Button>

          <Button
            variant="ghost"
            size="lg"
            onClick={() => window.location.reload()}
            className="hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300 transform hover:scale-105"
          >
            <RefreshCw className="w-5 h-5 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Help Section */}
        <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/20 dark:border-slate-700/50 shadow-xl">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-3">
            Need Help?
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="text-center p-3 rounded-lg bg-blue-50/50 dark:bg-blue-900/20 hover:bg-blue-100/50 dark:hover:bg-blue-900/30 transition-colors cursor-pointer">
              <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <Home className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                Visit Homepage
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Start fresh from our main page
              </p>
            </div>

            <div className="text-center p-3 rounded-lg bg-purple-50/50 dark:bg-purple-900/20 hover:bg-purple-100/50 dark:hover:bg-purple-900/30 transition-colors cursor-pointer">
              <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <Search className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                Search Site
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Find what you're looking for
              </p>
            </div>

            <div className="text-center p-3 rounded-lg bg-pink-50/50 dark:bg-pink-900/20 hover:bg-pink-100/50 dark:hover:bg-pink-900/30 transition-colors cursor-pointer">
              <div className="w-8 h-8 bg-pink-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <RefreshCw className="w-4 h-4 text-pink-600 dark:text-pink-400" />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                Contact Support
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                We're here to help you
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-sm text-slate-500 dark:text-slate-400">
          <p>Error Code: 404 | Page Not Found</p>
        </div>
      </div>
    </div>
  );
}
=======
"use client";
import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, Search, RefreshCw } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-pink-400/20 to-orange-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-400/10 to-blue-600/10 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 text-center max-w-2xl mx-auto">
        {/* 404 Animation */}
        <div className="mb-8 relative">
          <div className="text-8xl sm:text-9xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent animate-pulse">
            404
          </div>

          {/* Floating Elements */}
          <div className="absolute -top-4 -left-4 w-8 h-8 bg-blue-500/20 rounded-full animate-bounce delay-300"></div>
          <div className="absolute -top-2 -right-8 w-6 h-6 bg-purple-500/20 rounded-full animate-bounce delay-700"></div>
          <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-pink-500/20 rounded-full animate-bounce delay-1000"></div>
        </div>

        {/* Error Message */}
        <div className="mb-8 space-y-4">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 dark:text-slate-100 mb-4">
            Oops! Page Not Found
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-300 mb-2">
            The page you're looking for seems to have wandered off into the
            digital void.
          </p>
          <p className="text-base text-slate-500 dark:text-slate-400">
            Don't worry, even the best explorers sometimes take a wrong turn.
          </p>
        </div>

        {/* Illustration */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center shadow-lg">
              <Search className="w-16 h-16 text-blue-500 dark:text-blue-400 animate-pulse" />
            </div>

            {/* Orbiting Elements */}
            <div
              className="absolute inset-0 animate-spin"
              style={{ animationDuration: "10s" }}
            >
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-blue-400 rounded-full"></div>
            </div>
            <div
              className="absolute inset-0 animate-spin"
              style={{
                animationDuration: "15s",
                animationDirection: "reverse",
              }}
            >
              <div className="absolute top-1/2 -right-2 transform -translate-y-1/2 w-2 h-2 bg-purple-400 rounded-full"></div>
            </div>
            <div
              className="absolute inset-0 animate-spin"
              style={{ animationDuration: "12s" }}
            >
              <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-2.5 h-2.5 bg-pink-400 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
          <Link href="/">
            <Button
              size="lg"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            >
              <Home className="w-5 h-5 mr-2" />
              Back to Home
            </Button>
          </Link>

          <Button
            variant="outline"
            size="lg"
            onClick={() => window.history.back()}
            className="border-2 border-slate-300 dark:border-slate-600 hover:border-blue-500 dark:hover:border-blue-400 transition-all duration-300 transform hover:scale-105"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Go Back
          </Button>

          <Button
            variant="ghost"
            size="lg"
            onClick={() => window.location.reload()}
            className="hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300 transform hover:scale-105"
          >
            <RefreshCw className="w-5 h-5 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Help Section */}
        <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/20 dark:border-slate-700/50 shadow-xl">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-3">
            Need Help?
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="text-center p-3 rounded-lg bg-blue-50/50 dark:bg-blue-900/20 hover:bg-blue-100/50 dark:hover:bg-blue-900/30 transition-colors cursor-pointer">
              <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <Home className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                Visit Homepage
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Start fresh from our main page
              </p>
            </div>

            <div className="text-center p-3 rounded-lg bg-purple-50/50 dark:bg-purple-900/20 hover:bg-purple-100/50 dark:hover:bg-purple-900/30 transition-colors cursor-pointer">
              <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <Search className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                Search Site
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Find what you're looking for
              </p>
            </div>

            <div className="text-center p-3 rounded-lg bg-pink-50/50 dark:bg-pink-900/20 hover:bg-pink-100/50 dark:hover:bg-pink-900/30 transition-colors cursor-pointer">
              <div className="w-8 h-8 bg-pink-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <RefreshCw className="w-4 h-4 text-pink-600 dark:text-pink-400" />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                Contact Support
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                We're here to help you
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-sm text-slate-500 dark:text-slate-400">
          <p>Error Code: 404 | Page Not Found</p>
        </div>
      </div>
    </div>
  );
}
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
