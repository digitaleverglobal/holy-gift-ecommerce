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
import { useSession } from "next-auth/react";
import { format } from "date-fns";

export default function ProfilePage() {
  const { data: session } = useSession();
  const customerUser = session?.user;

  if (!customerUser) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
            My Profile
          </h1>
          <p className="text-gray-600 mt-1">
            View and manage your account information
          </p>
        </div>
        <Link href="/customer/dashboard/profile/edit">
          <Button className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md">
            <Edit2 className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
        </Link>
      </div>

      {/* Profile Header Card */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-50 to-teal-50">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="flex-shrink-0">
              {customerUser.photo ? (
                <img
                  src={getFullUrl(customerUser.photo)}
                  alt={customerUser.name || "Profile"}
                  className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-28 h-28 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center border-4 border-white shadow-lg">
                  <User className="w-14 h-14 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {customerUser.name || "Customer"}
              </h2>
              <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium">
                  <Shield className="w-3.5 h-3.5" />
                  {customerUser.status || "Active"}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm font-medium">
                  <User className="w-3.5 h-3.5" />
                  Customer
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-gray-50 border-b">
          <CardTitle className="text-xl flex items-center gap-2">
            <Phone className="w-5 h-5 text-emerald-600" />
            Contact Information
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-gray-500">
                <Phone className="w-4 h-4" />
                <span className="text-sm font-medium">Phone Number</span>
              </div>
              <p className="text-lg font-semibold text-gray-900 pl-6">
                {customerUser.phone || "N/A"}
              </p>
            </div>

            {customerUser.email && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-500">
                  <Mail className="w-4 h-4" />
                  <span className="text-sm font-medium">Email Address</span>
                </div>
                <p className="text-lg font-semibold text-gray-900 pl-6 break-all">
                  {customerUser.email}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Address Information */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-gray-50 border-b">
          <CardTitle className="text-xl flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-600" />
            Address Details
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-500 mb-1 block">
                Full Address
              </label>
              <p className="text-lg font-semibold text-gray-900">
                {customerUser.address || "No address provided"}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500 mb-1 block">
                  District
                </label>
                <p className="text-base font-semibold text-gray-900">
                  {customerUser.district || "N/A"}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 mb-1 block">
                  Thana
                </label>
                <p className="text-base font-semibold text-gray-900">
                  {customerUser.thana || "N/A"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Info */}
      {customerUser.createdAt && (
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-gray-50 border-b">
            <CardTitle className="text-xl flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-500">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm font-medium">Member Since</span>
                </div>
                <p className="text-lg font-semibold text-gray-900 pl-6">
                  {format(new Date(customerUser.createdAt), "MMMM dd, yyyy")}
                </p>
              </div>

              {customerUser.lastLogin && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-gray-500">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm font-medium">Last Login</span>
                  </div>
                  <p className="text-lg font-semibold text-gray-900 pl-6">
                    {format(
                      new Date(customerUser.lastLogin),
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
