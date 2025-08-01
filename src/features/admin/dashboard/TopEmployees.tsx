"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { MoreHorizontal, Award, TrendingUp } from "lucide-react";
import { topEmployees } from "@/data/dashboardData";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const TopEmployees: React.FC = () => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return "text-green-600";
    if (performance >= 80) return "text-yellow-600";
    return "text-red-600";
  };

  const getPerformanceBadge = (performance: number) => {
    if (performance >= 90)
      return { label: "Excellent", variant: "default" as const };
    if (performance >= 80)
      return { label: "Good", variant: "secondary" as const };
    return { label: "Needs Improvement", variant: "destructive" as const };
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Employees</CardTitle>
        <CardDescription>
          Best performing team members this month
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {topEmployees.map((employee, index) => (
            <div
              key={employee.id}
              className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-muted-foreground w-4">
                    #{index + 1}
                  </span>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={employee.avatar} alt={employee.name} />
                    <AvatarFallback>
                      {employee.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium truncate">
                      {employee.name}
                    </p>
                    {index === 0 && (
                      <Award className="h-4 w-4 text-yellow-500" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-xs text-muted-foreground">
                      {employee.role}
                    </p>
                    <span className="text-xs text-muted-foreground">•</span>
                    <Badge variant="outline" className="text-xs">
                      {employee.department}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    <Progress
                      value={employee.performance}
                      className="flex-1 h-2"
                    />
                    <span
                      className={`text-xs font-medium ${getPerformanceColor(
                        employee.performance
                      )}`}
                    >
                      {employee.performance}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <div className="flex items-center gap-1 mb-1">
                    <TrendingUp className="h-3 w-3 text-green-600" />
                    <p className="text-sm font-medium">
                      {formatCurrency(employee.sales)}
                    </p>
                  </div>
                  <Badge
                    {...getPerformanceBadge(employee.performance)}
                    className="text-xs"
                  >
                    {getPerformanceBadge(employee.performance).label}
                  </Badge>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>View Profile</DropdownMenuItem>
                    <DropdownMenuItem>Performance Review</DropdownMenuItem>
                    <DropdownMenuItem>Send Message</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t">
          <Button variant="outline" className="w-full">
            View All Employees
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
