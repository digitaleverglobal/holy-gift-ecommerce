import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function ProfilePageLoading() {
  return (
    <div className="">
      {/* Breadcrumbs Skeleton */}
      <div className="flex items-center space-x-1 text-sm text-gray-500 mb-6">
        <Skeleton className="h-4 w-20" />
        <span>/</span>
        <Skeleton className="h-4 w-24" />
      </div>

      <div className="mx-auto space-y-6">
        {/* Profile Header Skeleton */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-6">
              <div className="relative">
                <Skeleton className="h-24 w-24 rounded-full" />
              </div>
              <div className="flex-1 space-y-3">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-64" />
                <div className="flex items-center space-x-4">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs Skeleton */}
        <Tabs defaultValue="profile" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="profile" disabled>
              <Skeleton className="h-4 w-32" />
            </TabsTrigger>
            <TabsTrigger value="security" disabled>
              <Skeleton className="h-4 w-28" />
            </TabsTrigger>
            <TabsTrigger value="activity" disabled>
              <Skeleton className="h-4 w-28" />
            </TabsTrigger>
          </TabsList>

          {/* Profile Information Tab Skeleton */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <Skeleton className="h-5 w-5" />
                  <Skeleton className="h-6 w-40" />
                </div>
                <Skeleton className="h-4 w-96" />
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Form Fields Skeleton */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name Field */}
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-11 w-full" />
                  </div>

                  {/* Email Field */}
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-11 w-full" />
                  </div>

                  {/* Phone Field */}
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-11 w-full" />
                  </div>

                  {/* Image Upload Field */}
                  <div className="space-y-2 col-span-full">
                    <Skeleton className="h-4 w-24" />
                    <div className="border-2 border-dashed border-gray-200 rounded-lg p-6">
                      <div className="text-center space-y-3">
                        <Skeleton className="h-12 w-12 mx-auto rounded-lg" />
                        <Skeleton className="h-4 w-48 mx-auto" />
                        <Skeleton className="h-3 w-32 mx-auto" />
                        <Skeleton className="h-9 w-24 mx-auto" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Address Field */}
                <div className="space-y-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-20 w-full" />
                </div>

                {/* Separator */}
                <div className="border-t" />

                {/* Submit Button */}
                <div className="flex justify-end pt-4">
                  <Skeleton className="h-10 w-32" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Settings Tab Skeleton */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <Skeleton className="h-5 w-5" />
                  <Skeleton className="h-6 w-32" />
                </div>
                <Skeleton className="h-4 w-80" />
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Current Password */}
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-11 w-full" />
                </div>

                {/* New Password Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                </div>

                {/* Password Requirements */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-start space-x-3">
                    <Skeleton className="h-5 w-5 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-40" />
                      <div className="space-y-1">
                        <Skeleton className="h-3 w-48" />
                        <Skeleton className="h-3 w-52" />
                        <Skeleton className="h-3 w-44" />
                        <Skeleton className="h-3 w-36" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Separator */}
                <div className="border-t" />

                {/* Submit Button */}
                <div className="flex justify-end pt-4">
                  <Skeleton className="h-10 w-36" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Account Activity Tab Skeleton */}
          <TabsContent value="activity" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <Skeleton className="h-5 w-5" />
                  <Skeleton className="h-6 w-36" />
                </div>
                <Skeleton className="h-4 w-72" />
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <div className="flex items-center space-x-2">
                        <Skeleton className="h-4 w-4 rounded-full" />
                        <Skeleton className="h-4 w-16" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Skeleton className="h-4 w-12" />
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </div>

                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-4 w-40" />
                    </div>

                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-40" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
