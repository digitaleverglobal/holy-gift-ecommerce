"use client";

import { useState, useEffect } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Edit2,
  Calendar,
  Shield,
  ShoppingBag,
  CheckCircle,
  Clock,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getFullUrl } from "@/lib/uploadToCloud";
import Link from "next/link";
import { format } from "date-fns";
import { CustomerProfile } from "../types/profile.types";
import Image from "next/image";

interface ProfileViewProps {
  profile: CustomerProfile;
}

interface CustomerStats {
  total_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  pending_orders: number;
  success_rate: number;
}

export function ProfileView({ profile }: ProfileViewProps) {
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Fetch customer statistics
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoadingStats(true);
        const response = await fetch("/api/customer/stats");
        const data = await response.json();

        if (data.success && data.data) {
          setStats(data.data);
        }
      } catch (error) {
        console.error("Failed to fetch customer stats:", error);
      } finally {
        setLoadingStats(false);
      }
    };

    if (profile.phone) {
      fetchStats();
    } else {
      setLoadingStats(false);
    }
  }, [profile.phone]);

  // Calculate customer level based on completed and cancelled orders
  const getCustomerLevel = () => {
    if (!stats) return null;

    const { completed_orders, cancelled_orders } = stats;

    // Fraud: 0 completed and 3+ cancelled
    if (completed_orders === 0 && cancelled_orders >= 3) {
      return {
        level: -1,
        title: "Fraud",
        icon: "⚠️",
        color: "bg-red-100 text-red-700 border-red-200",
        description: "0 completed, 3+ cancelled",
      };
    }

    // New: 0 completed
    if (completed_orders === 0) {
      return {
        level: 0,
        title: "New",
        icon: "⭐",
        color: "bg-gray-100 text-gray-700 border-gray-200",
        description: "0 completed",
      };
    }

    // Regular: 1 completed
    if (completed_orders === 1) {
      return {
        level: 1,
        title: "Regular",
        icon: "👤",
        color: "bg-blue-100 text-blue-700 border-blue-200",
        description: "1 completed",
      };
    }

    // Silver: 2-5 completed
    if (completed_orders >= 2 && completed_orders <= 5) {
      return {
        level: 2,
        title: "Silver",
        icon: "🥈",
        color: "bg-slate-100 text-slate-700 border-slate-200",
        description: "2-5 completed",
      };
    }

    // Gold: 6-10 completed
    if (completed_orders >= 6 && completed_orders <= 10) {
      return {
        level: 3,
        title: "Gold",
        icon: "🥇",
        color: "bg-yellow-100 text-yellow-700 border-yellow-200",
        description: "6-10 completed",
      };
    }

    // Platinum: 11+ completed
    if (completed_orders >= 11) {
      return {
        level: 4,
        title: "Platinum",
        icon: "💎",
        color: "bg-purple-100 text-purple-700 border-purple-200",
        description: "11+ completed",
      };
    }

    return null;
  };

  const customerLevel = getCustomerLevel();
  return (
    <div className="p-4  space-y-2 md:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">My Profile</h1>
          <p className="text-sm text-gray-500 mt-1">
            View and manage your account information
          </p>
        </div>
        <Link href="/customer/dashboard/profile/edit">
          <Button size="default">
            <Edit2 className="w-4 h-4 " />
            Edit Profile
          </Button>
        </Link>
      </div>

      {/* Order Statistics Cards */}
      {loadingStats && profile.phone && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-3 md:p-4 border-gray-200 shadow-sm">
              <div className="space-y-2">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg bg-gray-200 animate-pulse"></div>
                <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                <div className="h-5 bg-gray-200 rounded animate-pulse w-10"></div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loadingStats && stats && stats.total_orders > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Total Orders */}
          <Card className="p-3 md:p-4 border-gray-300 bg-gradient-to-tl from-blue-100 to-white shadow-none hover:shadow-md transition-shadow">
            <div className="space-y-2 flex justify-between items-center">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                <ShoppingBag className="w-4 h-4 md:w-5 md:h-5 text-blue-600" />
              </div>
              <div className="text-end">
                <p className="text-xs font-medium text-gray-500 mb-0.5 ">
                  Total Orders
                </p>
                <p className="text-lg md:text-xl font-bold text-gray-900">
                  {stats.total_orders}
                </p>
              </div>
            </div>
          </Card>

          {/* Completed Orders */}
          <Card className="p-3 md:p-4 border-gray-300 bg-gradient-to-tl from-green-100 to-white shadow-none hover:shadow-md transition-shadow">
            <div className="space-y-2 flex justify-between items-center">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
              </div>
              <div className="text-end">
                <p className="text-xs font-medium text-gray-500 mb-0.5">
                  Completed
                </p>
                <p className="text-lg md:text-xl font-bold text-gray-900">
                  {stats.completed_orders}
                </p>
              </div>
            </div>
          </Card>

          {/* Pending Orders */}
          <Card className="p-3 md:p-4 border-gray-300 bg-gradient-to-tl from-amber-100 to-white shadow-none hover:shadow-md transition-shadow">
            <div className="space-y-2 flex justify-between items-center">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Clock className="w-4 h-4 md:w-5 md:h-5 text-amber-600" />
              </div>
              <div className="text-end">
                <p className="text-xs font-medium text-gray-500 mb-0.5">
                  Pending
                </p>
                <p className="text-lg md:text-xl font-bold text-gray-900">
                  {stats.pending_orders}
                </p>
              </div>
            </div>
          </Card>

          {/* Success Rate */}
          <Card className="p-3 md:p-4 border-gray-300 bg-gradient-to-tl from-yellow-100 to-white shadow-none hover:shadow-md transition-shadow">
            <div className="space-y-2 flex justify-between items-center">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-purple-600" />
              </div>
              <div className="text-end">
                <p className="text-xs font-medium text-gray-500 mb-0.5">
                  Success Rate
                </p>
                <p className="text-lg md:text-xl font-bold text-gray-900">
                  {stats.success_rate}%
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Customer Level Card */}
      {!loadingStats && customerLevel && (
        <Card
          className={`py-0 bg-white hover:shadow-md transition-shadow border-l-4 ${
            customerLevel.level === -1
              ? "border-l-red-500"
              : customerLevel.level === 0
                ? "border-l-gray-400"
                : customerLevel.level === 1
                  ? "border-l-blue-500"
                  : customerLevel.level === 2
                    ? "border-l-slate-500"
                    : customerLevel.level === 3
                      ? "border-l-yellow-500"
                      : "border-l-purple-500"
          }`}
        >
          <div className="p-4 md:p-5">
            <div className="flex items-center gap-3 md:gap-4">
              {/* Level Icon */}
              <div
                className={`w-12 h-12 md:w-14 md:h-14 rounded-xl ${customerLevel.color} shadow-sm flex items-center justify-center text-2xl md:text-3xl flex-shrink-0`}
              >
                {customerLevel.icon}
              </div>

              {/* Level Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base md:text-lg font-bold text-gray-900">
                    {customerLevel.title} Customer
                  </h3>
                  <span className="text-xs font-medium text-gray-500">
                    ({customerLevel.description})
                  </span>
                </div>

                {/* Progress to next level */}
                {customerLevel.level >= 0 &&
                  customerLevel.level < 4 &&
                  stats && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-gray-700">
                        <span className="font-medium">Next level progress</span>
                        <span className="font-semibold">
                          {stats.completed_orders}/
                          {customerLevel.level === 0
                            ? 1
                            : customerLevel.level === 1
                              ? 2
                              : customerLevel.level === 2
                                ? 6
                                : 11}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            customerLevel.level === 0
                              ? "bg-gradient-to-r from-blue-500 to-blue-600"
                              : customerLevel.level === 1
                                ? "bg-gradient-to-r from-slate-500 to-slate-600"
                                : customerLevel.level === 2
                                  ? "bg-gradient-to-r from-yellow-500 to-yellow-600"
                                  : "bg-gradient-to-r from-purple-500 to-purple-600"
                          }`}
                          style={{
                            width: `${Math.min(
                              (stats.completed_orders /
                                (customerLevel.level === 0
                                  ? 1
                                  : customerLevel.level === 1
                                    ? 2
                                    : customerLevel.level === 2
                                      ? 6
                                      : 11)) *
                                100,
                              100,
                            )}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  )}

                {/* Max level achieved */}
                {customerLevel.level === 4 && (
                  <p className="text-xs font-semibold text-purple-700 mt-1 flex items-center gap-1">
                    <span>🎉</span> Maximum level achieved
                  </p>
                )}

                {/* Fraud warning */}
                {customerLevel.level === -1 && (
                  <p className="text-xs font-semibold text-red-700 mt-1 flex items-center gap-1">
                    <span>⚠️</span> Account flagged for review
                  </p>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Main Profile Card */}
      <Card className="overflow-hidden border-gray-200 shadow-sm py-0 gap-0">
        {/* Profile Header with Background */}
        <div className="bg-[url('/bg2.jpg')] bg-cover bg-center">
          <div className="relative bg-white/90  px-6 lg:px-8 py-7">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Profile Photo */}
              <div className="relative">
                {profile.photo ? (
                  <Image
                    src={getFullUrl(profile.photo)}
                    alt={profile.name || "Profile"}
                    className="w-28 h-28 lg:w-32 lg:h-32 rounded-full object-cover border-4 border-white shadow-xl ring-4 ring-white/20"
                    width={128}
                    height={128}
                  />
                ) : (
                  <div className="w-28 h-28 lg:w-32 lg:h-32 rounded-full bg-white flex items-center justify-center border-4 border-white shadow-xl ring-4 ring-white/20">
                    <User className="w-14 h-14 lg:w-16 lg:h-16 text-emerald-600" />
                  </div>
                )}
                <div className="absolute bottom-1 right-1 w-7 h-7 bg-green-400 rounded-full border-3 border-white shadow-md flex items-center justify-center">
                  <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                </div>
              </div>

              {/* Name and Status */}
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-2xl lg:text-3xl font-semibold text-slate-800  mb-3">
                  {profile.name || "Customer"}
                </h2>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-gray-300  text-xs font-semibold">
                    <Shield className="w-3.5 h-3.5" />
                    {profile.status || "Active"}
                  </span>
                  {profile.createdAt && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-gray-300  text-xs font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      Member since{" "}
                      {format(new Date(profile.createdAt), "MMM yyyy")}
                    </span>
                  )}
                  {customerLevel && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-gray-300  text-xs font-semibold">
                      <span className="text-sm">{customerLevel.icon}</span>
                      {customerLevel.title} Customer
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Profile Details */}
        <div className="p-6 lg:p-8 space-y-8">
          {/* Contact Details */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-gray-800 flex items-center gap-2">
              <div className="w-1 h-5 bg-emerald-600 rounded-full"></div>
              Contact Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-gray-500 mb-1">
                    Phone Number
                  </p>
                  <p className="text-sm font-semibold text-gray-900">
                    {profile.phone || "Not provided"}
                  </p>
                </div>
              </div>

              {profile.email && (
                <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-500 mb-1">
                      Email Address
                    </p>
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {profile.email}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Address Details */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-1 h-5 bg-emerald-600 rounded-full"></div>
              Address Information
            </h3>
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-gray-500 mb-1">
                      Street Address
                    </p>
                    <p className="text-sm font-medium text-gray-900 leading-relaxed">
                      {profile.address || "Not provided"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200">
                  <p className="text-xs font-medium text-gray-500 mb-1.5">
                    District
                  </p>
                  <p className="text-sm font-semibold text-gray-900">
                    {profile.district || "N/A"}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200">
                  <p className="text-xs font-medium text-gray-500 mb-1.5">
                    Thana
                  </p>
                  <p className="text-sm font-semibold text-gray-900">
                    {profile.thana || "N/A"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Account Info */}
          {(profile.createdAt || profile.lastLogin) && (
            <div className="pt-6 border-t border-gray-200">
              <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <div className="w-1 h-5 bg-emerald-600 rounded-full"></div>
                Account Activity
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profile.createdAt && (
                  <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 mb-1">
                        Member Since
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {format(new Date(profile.createdAt), "MMM dd, yyyy")}
                      </p>
                    </div>
                  </div>
                )}

                {profile.lastLogin && (
                  <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600 mb-1">
                        Last Login
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {format(new Date(profile.lastLogin), "MMM dd, hh:mm a")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
