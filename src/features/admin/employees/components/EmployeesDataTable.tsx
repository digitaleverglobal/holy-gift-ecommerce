import React from "react";
import { DataTable } from "@/components/ui/data-table";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { ColumnDef } from "@tanstack/react-table";
import { Admin } from "../types/employee";

interface EmployeesDataTableProps {
  columns: ColumnDef<Admin>[];
  data: Admin[];
  filteredCount: number;
  totalCount: number;
}

const EmployeesDataTable: React.FC<EmployeesDataTableProps> = ({
  columns,
  data,
  filteredCount,
  totalCount,
}) => {
  console.log("data from data table", data);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Admin Management</CardTitle>
        <CardDescription>
          {filteredCount} of {totalCount} admins
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          columns={columns}
          data={data}
          searchKey="name"
          searchPlaceholder="Search admins..."
        />
      </CardContent>
    </Card>
  );
};

export default EmployeesDataTable;
