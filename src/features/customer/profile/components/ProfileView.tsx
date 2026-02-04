"use client";

import {
  User,
  Mail,
  Phone,
  MapPin,
  Edit2,
  Calendar,
  Shield,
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

export function ProfileView({ profile }: ProfileViewProps) {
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
          <Button
            size="default"
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md h-10"
          >
            <Edit2 className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
        </Link>
      </div>

      {/* Main Profile Card */}
      <Card className="overflow-hidden border-gray-200 shadow-sm py-0">
        {/* Profile Header with Background */}
        <div className="relative bg-gradient-to-br from-emerald-600 via-emerald-500 to-emerald-400 px-6 lg:px-8 py-7">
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
              <h2 className="text-2xl lg:text-3xl font-bold text-white mb-3">
                {profile.name || "Customer"}
              </h2>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/25 backdrop-blur-md border border-white/30 text-white text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  {profile.status || "Active"}
                </span>
                {profile.createdAt && (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/25 backdrop-blur-md border border-white/30 text-white text-xs font-semibold">
                    <Calendar className="w-3.5 h-3.5" />
                    Member since{" "}
                    {format(new Date(profile.createdAt), "MMM yyyy")}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="p-6 lg:p-8 space-y-8">
          {/* Contact Details */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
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
