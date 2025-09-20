"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";

export default function POSPageSkeleton() {
  return (
    <div className="h-screen flex flex-col">
      {/* Session Status Header */}
      <div className="bg-teal-50 border-b border-teal-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-6 w-24 rounded-full" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-32 rounded-md" />
            <Skeleton className="h-8 w-32 rounded-md" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex gap-4 mt-3 max-h-[calc(100vh-6rem)]">
        {/* Left Panel - Cart */}
        <div className="w-2/4 min-w-[400px] h-full">
          <Card className="h-full flex flex-col">
            <CardHeader className="pb-4 flex-shrink-0">
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-32" />
                {/* <Skeleton className="h-8 w-64 rounded-md" /> */}
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-4 pt-0 overflow-hidden">
              {/* Cart Header */}
              <div className="grid grid-cols-14 gap-2 border-b pb-2 mb-4 flex-shrink-0">
                <Skeleton className="col-span-4 h-4" />
                <Skeleton className="col-span-2 h-4" />
                <Skeleton className="col-span-2 h-4" />
                <Skeleton className="col-span-2 h-4" />
                <Skeleton className="col-span-2 h-4" />
              </div>

              {/* Cart Items - Scrollable */}
              <div className="flex-1 overflow-y-auto space-y-2 min-h-0 max-h-[calc(100vh-400px)]">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-14 gap-2 items-center"
                  >
                    <Skeleton className="col-span-4 h-6" />
                    <Skeleton className="col-span-2 h-6" />
                    <Skeleton className="col-span-2 h-6 rounded-full" />
                    <Skeleton className="col-span-2 h-6 rounded-full" />
                    <Skeleton className="col-span-2 h-6" />
                    <Skeleton className="col-span-2 h-6" />
                  </div>
                ))}
              </div>

              {/* Cart Footer */}
              <div className="border-t pt-4 mt-4 space-y-4 flex-shrink-0">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <div className="flex gap-2 justify-around">
                  <Skeleton className="h-8 w-28 rounded-md" />
                  <Skeleton className="h-8 w-28 rounded-md" />
                  <Skeleton className="h-8 w-28 rounded-md" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel - Products */}
        <div className="flex-1 flex flex-col h-full overflow-y-scroll">
          <Card className="flex-1 flex flex-col bg-amber-100">
            <CardHeader>
              <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-8 w-64 rounded-md" />
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              <div className="flex-1 overflow-y-auto mb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-4">
                  {Array.from({ length: 8 }).map((_, index) => (
                    <Card key={index} className="p-0">
                      <CardContent className="p-4">
                        <Skeleton className="aspect-square rounded-lg mb-3" />
                        <Skeleton className="h-6 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-1/2 mb-1" />
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-8 w-full mt-3 rounded-md" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
              {/* Pagination */}
              <div className="border-t pt-4 flex items-center justify-between">
                <Skeleton className="h-4 w-40" />
                <div className="flex items-center space-x-2">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton key={index} className="h-8 w-8 rounded-md" />
                  ))}
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Close Session Modal Skeleton */}
      <Dialog open={false}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <Skeleton className="h-6 w-48" />
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-gray-50 p-3 rounded-lg space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-full rounded-md" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-16 w-full rounded-md" />
            </div>
            <div className="flex gap-3 pt-4">
              <Skeleton className="h-8 w-full rounded-md" />
              <Skeleton className="h-8 w-full rounded-md" />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
