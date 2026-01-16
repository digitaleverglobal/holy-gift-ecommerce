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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getFullUrl } from "@/lib/uploadToCloud";
import Link from "next/link";
import { format } from "date-fns";
import { CustomerProfile } from "../types/profile.types";

interface ProfileViewProps {
  profile: CustomerProfile;
}

export function ProfileView({ profile }: ProfileViewProps) {
  return (
    <div className="p-4 lg:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold text-gray-900">
            My Profile
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            View and manage your account information
          </p>
        </div>
        <Link href="/customer/dashboard/profile/edit">
          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <Edit2 className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
        </Link>
      </div>

      {/* Profile Header Card */}
      <Card className="border border-gray-200">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div className="flex-shrink-0">
              {profile.photo ? (
                <img
                  src={getFullUrl(profile.photo)}
                  alt={profile.name || "Profile"}
                  className="w-20 h-20 rounded-full object-cover ring-2 ring-gray-100"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center">
                  <User className="w-10 h-10 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                {profile.name || "Customer"}
              </h2>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium">
                  <Shield className="w-3 h-3" />
                  {profile.status || "Active"}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                  <User className="w-3 h-3" />
                  Customer
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card className="border border-gray-200">
        <CardHeader className="border-b border-gray-100 py-3 px-4">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-600" />
            Contact Information
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-gray-500">
                <Phone className="w-3.5 h-3.5" />
                <span className="text-xs font-medium">Phone Number</span>
              </div>
              <p className="text-sm font-semibold text-gray-900 pl-5">
                {profile.phone || "N/A"}
              </p>
            </div>

            {profile.email && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-gray-500">
                  <Mail className="w-3.5 h-3.5" />
                  <span className="text-xs font-medium">Email Address</span>
                </div>
                <p className="text-sm font-semibold text-gray-900 pl-5 break-all">
                  {profile.email}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Address Information */}
      <Card className="border border-gray-200">
        <CardHeader className="border-b border-gray-100 py-3 px-4">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Address Details
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">
                Full Address
              </label>
              <p className="text-sm font-semibold text-gray-900">
                {profile.address || "No address provided"}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">
                  District
                </label>
                <p className="text-sm font-semibold text-gray-900">
                  {profile.district || "N/A"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">
                  Thana
                </label>
                <p className="text-sm font-semibold text-gray-900">
                  {profile.thana || "N/A"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Info */}
      {profile.createdAt && (
        <Card className="border border-gray-200">
          <CardHeader className="border-b border-gray-100 py-3 px-4">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-gray-500">
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="text-xs font-medium">Member Since</span>
                </div>
                <p className="text-sm font-semibold text-gray-900 pl-5">
                  {format(new Date(profile.createdAt), "MMMM dd, yyyy")}
                </p>
              </div>

              {profile.lastLogin && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-gray-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span className="text-xs font-medium">Last Login</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 pl-5">
                    {format(
                      new Date(profile.lastLogin),
                      "MMM dd, yyyy 'at' hh:mm a"
                    )}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
