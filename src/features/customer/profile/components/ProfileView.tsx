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

interface ProfileViewProps {
  profile: CustomerProfile;
}

export function ProfileView({ profile }: ProfileViewProps) {
  return (
    <div className="p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3 md:mb-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage your account information
          </p>
        </div>
        <Link href="/customer/dashboard/profile/edit">
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700">
            <Edit2 className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
        </Link>
      </div>
      <div className=" mx-auto md:p-4  space-y-6">
        {/* Main Profile Card */}
        <Card className="overflow-hidden py-0">
          {/* Profile Header with Background */}
          <div className="relative bg-gradient-to-r from-emerald-600 via-emerald-400 to-green-300 px-6 py-8">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Profile Photo */}
              <div className="relative">
                {profile.photo ? (
                  <img
                    src={getFullUrl(profile.photo)}
                    alt={profile.name || "Profile"}
                    className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center border-4 border-white shadow-lg">
                    <User className="w-12 h-12 text-emerald-600" />
                  </div>
                )}
                <div className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 rounded-full border-2 border-white"></div>
              </div>

              {/* Name and Status */}
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-2xl font-bold text-white mb-2">
                  {profile.name || "Customer"}
                </h2>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white text-xs font-medium">
                    <Shield className="w-3.5 h-3.5" />
                    {profile.status || "Active"}
                  </span>
                  {profile.createdAt && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white text-xs font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      Joined {format(new Date(profile.createdAt), "MMM yyyy")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Profile Details */}
          <div className="p-6 space-y-6">
            {/* Contact Details */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-600" />
                Contact Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-600 mb-0.5">Phone Number</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {profile.phone || "Not provided"}
                    </p>
                  </div>
                </div>

                {profile.email && (
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                    <div className="mt-0.5">
                      <Mail className="w-4 h-4 text-gray-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-600 mb-0.5">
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
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                Address Information
              </h3>
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-gray-50">
                  <p className="text-xs text-gray-600 mb-1">Full Address</p>
                  <p className="text-sm font-medium text-gray-900">
                    {profile.address || "Not provided"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-gray-50">
                    <p className="text-xs text-gray-600 mb-1">District</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {profile.district || "N/A"}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50">
                    <p className="text-xs text-gray-600 mb-1">Thana</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {profile.thana || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Account Info */}
            {(profile.createdAt || profile.lastLogin) && (
              <div className="pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {profile.createdAt && (
                    <div className="flex items-center gap-3 text-sm">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Member Since</p>
                        <p className="font-semibold text-gray-900">
                          {format(new Date(profile.createdAt), "MMM dd, yyyy")}
                        </p>
                      </div>
                    </div>
                  )}

                  {profile.lastLogin && (
                    <div className="flex items-center gap-3 text-sm">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Last Login</p>
                        <p className="font-semibold text-gray-900">
                          {format(
                            new Date(profile.lastLogin),
                            "MMM dd, hh:mm a",
                          )}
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
    </div>
  );
}
