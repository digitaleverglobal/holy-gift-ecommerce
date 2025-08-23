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
import { IAdmin } from "../../admins/types/admin.types";

interface EmployeesDataTableProps {
  columns: ColumnDef<IAdmin>[];
  data: IAdmin[];
  filteredCount: number;
  totalCount: number;
}

const EmployeesDataTable: React.FC<EmployeesDataTableProps> = ({
  columns,
  data,
  filteredCount,
  totalCount,
}) => {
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
