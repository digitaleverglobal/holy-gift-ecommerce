"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function Loading() {
  return (
    <div className="container mx-auto px-4 py-6">
      {/* Breadcrumbs Skeleton */}
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>

      {/* SupportPage Skeleton */}
      <div className="space-y-6">
        {/* Header Skeleton */}
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>

        {/* Tabs Skeleton */}
        <Card>
          <CardHeader className="pb-3">
            <div className="w-full">
              <div className="grid w-full grid-cols-2 lg:w-[400px] gap-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>

              {/* Support Tickets Tab Content */}
              <div className="space-y-6 mt-6">
                {/* Header with Add Button */}
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-80 mt-2" />
                  </div>
                  <Skeleton className="h-10 w-32" />
                </div>

                {/* Stats Cards (SupportSummary) */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Card key={index}>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-4 w-4" />
                      </CardHeader>
                      <CardContent>
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-4 w-24 mt-2" />
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Search and Filter */}
                <Card>
                  <CardHeader>
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div className="flex items-center space-x-2">
                        <Skeleton className="h-4 w-4" />
                        <Skeleton className="h-10 w-64" />
                      </div>
                      <div className="flex gap-2">
                        <Skeleton className="h-10 w-[140px]" />
                        <Skeleton className="h-10 w-[140px]" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Data Table */}
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            {[
                              "Ticket #",
                              "Title",
                              "Category",
                              "Priority",
                              "Status",
                              "Created",
                              "Actions",
                            ].map((header, index) => (
                              <TableHead key={index}>
                                <Skeleton className="h-4 w-24" />
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {Array.from({ length: 5 }).map((_, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                <Skeleton className="h-6 w-16 rounded-full" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-4 w-48" />
                                <Skeleton className="h-3 w-32 mt-1" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-6 w-20 rounded-full" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-6 w-16 rounded-full" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-6 w-16 rounded-full" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-4 w-20" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-8 w-8 ml-auto rounded" />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    {/* Pagination */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mt-4">
                      <Skeleton className="h-4 w-48" />
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-4 w-8" />
                        <Skeleton className="h-8 w-16" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Support Categories Tab Content (Hidden) */}
              <div className="space-y-6 mt-4 hidden">
                {/* Header with Add Button */}
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-80 mt-2" />
                  </div>
                  <Skeleton className="h-10 w-32" />
                </div>

                {/* Stats Cards (SupportCategorySummary) */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Card key={index}>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-4 w-4" />
                      </CardHeader>
                      <CardContent>
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-4 w-24 mt-2" />
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Search and Filter */}
                <Card>
                  <CardHeader>
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div className="flex items-center space-x-2">
                        <Skeleton className="h-4 w-4" />
                        <Skeleton className="h-10 w-64" />
                      </div>
                      <Skeleton className="h-10 w-40" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Data Table */}
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            {[
                              "Category Name",
                              "Status",
                              "Created",
                              "Actions",
                            ].map((header, index) => (
                              <TableHead key={index}>
                                <Skeleton className="h-4 w-24" />
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {Array.from({ length: 5 }).map((_, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                <Skeleton className="h-4 w-48" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-6 w-16 rounded-full" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-4 w-20" />
                              </TableCell>
                              <TableCell>
                                <Skeleton className="h-8 w-8 ml-auto rounded" />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    {/* Pagination */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mt-4">
                      <Skeleton className="h-4 w-48" />
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-4 w-8" />
                        <Skeleton className="h-8 w-16" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
