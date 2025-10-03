"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ArrowLeft,
  Save,
  ChevronDown,
  ChevronRight,
  Shield,
  CheckSquare,
  Square,
  Minus,
} from "lucide-react";
import Link from "next/link";

// Skeleton placeholder component
const Skeleton = ({ className }: { className?: string }) => (
  <div className={`animate-pulse bg-muted rounded ${className}`} />
);

// Dynamic icon placeholder
const getIcon = () => <Shield size={18} />;

export default function CreateRolePageSkeleton() {
  return (
    <div className="w-full space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>

      <form className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Role Information */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>
                  <Skeleton className="h-6 w-32" />
                </CardTitle>
                <CardDescription>
                  <Skeleton className="h-4 w-48" />
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>
                    <Skeleton className="h-4 w-24" />
                  </Label>
                  <Input disabled placeholder="Loading..." />
                </div>

                <div className="space-y-2">
                  <Label>
                    <Skeleton className="h-4 w-24" />
                  </Label>
                  <Textarea disabled placeholder="Loading..." rows={4} />
                </div>

                {/* Permission Summary */}
                <div className="pt-4 border-t">
                  <Skeleton className="h-5 w-36 mb-2" />
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <Skeleton className="h-4 w-32" />
                      <Badge variant="secondary">
                        <Skeleton className="h-4 w-8" />
                      </Badge>
                    </div>
                    <div className="flex justify-between text-sm">
                      <Skeleton className="h-4 w-32" />
                      <Badge variant="outline">
                        <Skeleton className="h-4 w-8" />
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Permissions */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <CardTitle>
                      <Skeleton className="h-6 w-32" />
                    </CardTitle>
                    <CardDescription>
                      <Skeleton className="h-4 w-48" />
                    </CardDescription>
                  </div>

                  {/* Bulk Actions */}
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" disabled>
                      <Skeleton className="h-4 w-16" />
                    </Button>
                    <Button type="button" variant="outline" size="sm" disabled>
                      <Skeleton className="h-4 w-16" />
                    </Button>
                    <Button type="button" variant="outline" size="sm" disabled>
                      <Skeleton className="h-4 w-16" />
                    </Button>
                    <Button type="button" variant="outline" size="sm" disabled>
                      <Skeleton className="h-4 w-16" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Simulate 3 menu items */}
                  {[...Array(3)].map((_, index) => (
                    <Collapsible key={index}>
                      <div className="border rounded-lg">
                        {/* Menu Header */}
                        <CollapsibleTrigger asChild>
                          <div className="flex items-center justify-between p-4 hover:bg-accent/50 cursor-pointer transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-2">
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                {getIcon()}
                              </div>
                              <div>
                                <Skeleton className="h-5 w-28" />
                                <Skeleton className="h-4 w-40 mt-1" />
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary">
                                <Skeleton className="h-4 w-12" />
                              </Badge>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled
                                className="h-8 w-8 p-0"
                              >
                                <Square className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CollapsibleTrigger>

                        {/* Menu Permissions */}
                        <CollapsibleContent>
                          <div className="border-t bg-muted/20">
                            <div className="p-4 space-y-3">
                              {/* Simulate 3 permissions per menu */}
                              {[...Array(3)].map((_, pIndex) => (
                                <div
                                  key={pIndex}
                                  className="flex items-start gap-3 p-3 rounded-lg border bg-card"
                                >
                                  <Checkbox disabled className="mt-0.5" />
                                  <div className="flex-1 min-w-0">
                                    <Skeleton className="h-4 w-36" />
                                    <Skeleton className="h-3 w-48 mt-2" />
                                    <Badge variant="outline" className="mt-2">
                                      <Skeleton className="h-3 w-24" />
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </CollapsibleContent>
                      </div>
                    </Collapsible>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6 border-t">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            disabled
          >
            <Skeleton className="h-4 w-16" />
          </Button>
          <Button
            type="submit"
            className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-purple-600"
            disabled
          >
            <Save className="w-4 h-4 mr-2" />
            <Skeleton className="h-4 w-20" />
          </Button>
        </div>
      </form>
    </div>
  );
}
