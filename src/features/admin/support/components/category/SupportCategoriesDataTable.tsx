"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import { MoreHorizontal, Edit, Trash2, ArrowUpDown } from "lucide-react";
import { EditSupportCategoryDialog } from "./EditSupportCategoryDialog";
import { DeleteConfirmDialog } from "../DeleteConfirmDialog";

type SupportCategory = {
  _id: string;
  category_name: string;
  description: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  __v: number;
};

interface SupportCategoriesDataTableProps {
  data: SupportCategory[];
  onEdit: (id: string, category: Omit<SupportCategory, "_id">) => void;
  onDelete: (id: string) => void;
}

export function SupportCategoriesDataTable({
  data,
  onEdit,
  onDelete,
}: SupportCategoriesDataTableProps) {
  const [editingCategory, setEditingCategory] =
    useState<SupportCategory | null>(null);
  const [deletingCategory, setDeletingCategory] =
    useState<SupportCategory | null>(null);

  const columns: ColumnDef<SupportCategory>[] = [
    {
      accessorKey: "category_name",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            Category Name
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue("category_name")}</div>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <div className="max-w-[300px] truncate text-muted-foreground">
          {row.getValue("description") || "No description"}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            Status
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        return (
          <Badge variant={status === "active" ? "default" : "secondary"}>
            {status}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const category = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setEditingCategory(category)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setDeletingCategory(category)}
                className="cursor-pointer text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <DataTable columns={columns} data={data} />

      {editingCategory && (
        <EditSupportCategoryDialog
          category={editingCategory}
          open={!!editingCategory}
          onOpenChange={(open) => !open && setEditingCategory(null)}
          onSuccess={() => {
            setEditingCategory(null);
            // Optionally, you can refresh the data here
          }}
          // onEdit={(updatedCategory) => {
          //   onEdit(editingCategory._id, updatedCategory);
          //   setEditingCategory(null);
          // }}
        />
      )}

      {deletingCategory && (
        <DeleteConfirmDialog
          open={!!deletingCategory}
          item={deletingCategory}
          itemType="Support Category"
          onOpenChange={(open) => !open && setDeletingCategory(null)}
          onConfirm={() => {
            onDelete(deletingCategory._id);
            setDeletingCategory(null);
          }}
        />
      )}
    </>
  );
}
