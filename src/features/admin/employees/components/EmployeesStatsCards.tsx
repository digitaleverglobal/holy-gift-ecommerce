"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, Shield } from "lucide-react";
import { IAdmin } from "../../admins/types/admin.types";

interface EmployeesStatsCardsProps {
  adminsData: IAdmin[];
  uniqueRoles: string[];
}

const EmployeesStatsCards: React.FC<EmployeesStatsCardsProps> = ({
  adminsData,
  uniqueRoles,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Admins</CardTitle>
          <Users className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {adminsData.length}
          </div>
          <p className="text-xs text-muted-foreground">
            {adminsData.filter((a) => a.isActive).length} active
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Admins</CardTitle>
          <UserCheck className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {adminsData.filter((a) => a.isActive).length}
          </div>
          <p className="text-xs text-muted-foreground">Currently online</p>
        </CardContent>
      </Card>

      {/* <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Avg Order Distribution
          </CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {Math.round(
              adminsData.reduce(
                (sum, admin) => sum + admin.orderDistribution,
                0
              ) / adminsData.length
            )}
            %
          </div>
          <p className="text-xs text-muted-foreground">Per admin</p>
        </CardContent>
      </Card> */}

      <Card className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Roles</CardTitle>
          <Shield className="h-4 w-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600">
            {uniqueRoles.length}
          </div>
          <p className="text-xs text-muted-foreground">Different roles</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmployeesStatsCards;
