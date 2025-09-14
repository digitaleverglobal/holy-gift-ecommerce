"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function CreateRoleSkeleton() {
  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 bg-gray-50 min-h-screen">
      {/* Page Header */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-48 bg-gray-200" />
        <Skeleton className="h-4 w-64 bg-gray-200" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Role Information Card */}
        <div className="lg:col-span-1">
          <Card className="shadow-sm border-0 bg-white">
            <CardHeader className="pb-4">
              <Skeleton className="h-6 w-32 bg-gray-200" />
              <Skeleton className="h-4 w-48 bg-gray-200" />
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24 bg-gray-200" />
                <Skeleton className="h-10 w-full bg-gray-200 rounded-md" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-24 bg-gray-200" />
                <Skeleton className="h-20 w-full bg-gray-200 rounded-md" />
              </div>
              <div className="pt-6 border-t border-gray-200">
                <Skeleton className="h-4 w-32 bg-gray-200" />
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-4 w-28 bg-gray-200" />
                    <Skeleton className="h-6 w-12 bg-gray-200 rounded-full" />
                  </div>
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-4 w-28 bg-gray-200" />
                    <Skeleton className="h-6 w-12 bg-gray-200 rounded-full" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Permissions Card */}
        <div className="lg:col-span-2">
          <Card className="shadow-sm border-0 bg-white">
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <Skeleton className="h-6 w-32 bg-gray-200" />
                  <Skeleton className="h-4 w-48 bg-gray-200 mt-2" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="h-8 w-24 bg-gray-200 rounded-md"
                    />
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="border rounded-lg">
                  {/* Menu Header */}
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-4 w-4 bg-gray-200 rounded-full" />
                      <Skeleton className="h-4 w-4 bg-gray-200 rounded-full" />
                      <div>
                        <Skeleton className="h-5 w-32 bg-gray-200" />
                        <Skeleton className="h-3 w-48 bg-gray-200 mt-2" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-6 w-16 bg-gray-200 rounded-full" />
                      <Skeleton className="h-8 w-8 bg-gray-200 rounded-md" />
                    </div>
                  </div>
                  {/* Menu Permissions */}
                  <div className="border-t bg-gray-50 p-4 space-y-3">
                    {Array.from({ length: 2 }).map((_, permIndex) => (
                      <div
                        key={permIndex}
                        className="flex items-start gap-3 p-3 rounded-lg border bg-white"
                      >
                        <Skeleton className="h-5 w-5 bg-gray-200 rounded-sm mt-0.5" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-36 bg-gray-200" />
                          <Skeleton className="h-3 w-64 bg-gray-200" />
                          <Skeleton className="h-4 w-20 bg-gray-200 rounded-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t border-gray-200">
        <Skeleton className="h-10 w-full sm:w-32 bg-gray-200 rounded-md" />
        <Skeleton className="h-10 w-full sm:w-32 bg-gray-200 rounded-md" />
      </div>
    </div>
  );
}
