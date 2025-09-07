"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function OrderSettingsLoader() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
      <div className="space-y-8">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex gap-4">
                <Skeleton className="h-10 flex-1" />
                <Skeleton className="h-10 w-24" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-max table-auto text-left">
                  <thead>
                    <tr className="border-b">
                      <th className="px-4 py-2">
                        <Skeleton className="h-4 w-24" />
                      </th>
                      <th className="px-4 py-2">
                        <Skeleton className="h-4 w-24" />
                      </th>
                      <th className="px-4 py-2">
                        <Skeleton className="h-4 w-24" />
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 3 }).map((_, rowIndex) => (
                      <tr key={rowIndex} className="border-b">
                        <td className="px-4 py-2">
                          <Skeleton className="h-4 w-32" />
                        </td>
                        <td className="px-4 py-2">
                          <Skeleton className="h-4 w-16" />
                        </td>
                        <td className="px-4 py-2">
                          <Skeleton className="h-6 w-12" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
