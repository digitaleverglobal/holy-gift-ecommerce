import React from "react";

const Loading = () => {
  return (
    <div className="space-y-6">
      {/* Header Section Skeleton */}
      <div className="flex items-center justify-between">
        <div>
          <div className="h-8 bg-gray-300 rounded mb-2 w-48 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-72 animate-pulse"></div>
        </div>
        <div className="flex gap-2">
          <div className="h-10 bg-gray-300 rounded w-40 animate-pulse"></div>
          <div className="h-10 bg-gray-300 rounded w-36 animate-pulse"></div>
        </div>
      </div>

      {/* Site Configuration Card Skeleton */}
      <div className="border rounded-lg">
        <div className="p-6 border-b">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-gray-300 rounded animate-pulse"></div>
            <div className="h-6 bg-gray-300 rounded w-40 animate-pulse"></div>
          </div>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-3 border rounded-lg animate-pulse"
              >
                <div className="w-8 h-8 rounded bg-gray-300"></div>
                <div className="flex-1 min-w-0">
                  <div className="h-4 bg-gray-300 rounded mb-2 w-20"></div>
                  <div className="h-3 bg-gray-200 rounded w-16"></div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="h-8 bg-gray-300 rounded w-36 animate-pulse"></div>
          </div>
        </div>
      </div>

      {/* Data Table Card Skeleton */}
      <div className="border rounded-lg">
        <div className="p-6 border-b">
          <div className="h-6 bg-gray-300 rounded w-32 animate-pulse"></div>
        </div>
        <div className="p-6">
          {/* Search and Filter Bar Skeleton */}
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 bg-gray-300 rounded w-64 animate-pulse"></div>
            <div className="h-10 bg-gray-300 rounded w-44 animate-pulse"></div>
          </div>

          {/* Table Header Skeleton */}
          <div className="border rounded-lg">
            <div className="flex items-center p-4 border-b bg-gray-50">
              <div className="h-4 bg-gray-300 rounded w-16 animate-pulse mr-8"></div>
              <div className="h-4 bg-gray-300 rounded w-20 animate-pulse mr-8"></div>
              <div className="h-4 bg-gray-300 rounded w-24 animate-pulse mr-8"></div>
              <div className="h-4 bg-gray-300 rounded w-16 animate-pulse mr-8"></div>
              <div className="h-4 bg-gray-300 rounded w-20 animate-pulse"></div>
            </div>

            {/* Table Rows Skeleton */}
            {[...Array(5)].map((_, index) => (
              <div
                key={index}
                className="flex items-center p-4 border-b last:border-b-0"
              >
                <div className="h-6 bg-gray-300 rounded-full w-8 animate-pulse mr-8"></div>
                <div className="flex items-center gap-2 mr-8">
                  <div className="w-4 h-4 bg-gray-300 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-300 rounded w-24 animate-pulse"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded px-2 py-1 w-32 animate-pulse mr-8"></div>
                <div className="h-5 bg-gray-300 rounded-full w-16 animate-pulse mr-8"></div>
                <div className="w-8 h-8 bg-gray-300 rounded animate-pulse"></div>
              </div>
            ))}
          </div>

          {/* Pagination Skeleton */}
          <div className="flex items-center justify-between mt-4">
            <div className="h-4 bg-gray-300 rounded w-32 animate-pulse"></div>
            <div className="flex gap-2">
              <div className="h-8 bg-gray-300 rounded w-20 animate-pulse"></div>
              <div className="h-8 bg-gray-300 rounded w-8 animate-pulse"></div>
              <div className="h-8 bg-gray-300 rounded w-8 animate-pulse"></div>
              <div className="h-8 bg-gray-300 rounded w-20 animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Loading;
