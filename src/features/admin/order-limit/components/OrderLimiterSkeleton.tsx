"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings, Clock, Shield, Users, MessageCircle } from "lucide-react";

export function OrderLimiterSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Main Settings Skeleton */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Main Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <div className="flex items-center space-x-2">
                <Skeleton className="h-6 w-11 rounded-full" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Time Settings Skeleton */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Time Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-3 w-48" />
            </div>

            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-3 w-56" />
            </div>
          </CardContent>
        </Card>

        {/* Check Methods Skeleton */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Check Methods
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {/* Device ID */}
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4" />
                <div className="grid gap-1.5 leading-none flex-1">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>

              {/* IP Address */}
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4" />
                <div className="grid gap-1.5 leading-none flex-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-52" />
                </div>
              </div>

              {/* Phone Number */}
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-4" />
                <div className="grid gap-1.5 leading-none flex-1">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-56" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Fraud Protection Skeleton */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Fraud Protection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <div className="flex items-center space-x-2">
                <Skeleton className="h-6 w-11 rounded-full" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>

            <div className="space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-3 w-72" />
            </div>

            <div className="space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-3 w-68" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Order Notice Message Skeleton - Full Width */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Order Notice Message
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-24 w-full" />
            <div className="space-y-1">
              <Skeleton className="h-3 w-32" />
              <div className="flex flex-wrap gap-4">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-6 w-36" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button Skeleton */}
      <div className="flex justify-start">
        <Skeleton className="h-10 w-32" />
      </div>
    </div>
  );
}

export default OrderLimiterSkeleton;
