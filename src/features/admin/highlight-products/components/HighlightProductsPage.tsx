"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, MoreHorizontal, Eye, Edit, Trash2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import { toast } from "sonner";
import { AddHighlightTypeDialog } from "./AddHighlightTypeDialog";
import { EditHighlightTypeDialog } from "./EditHighlightTypeDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { ManageProductsDialog } from "./ManageProductsDialog";
import { IHighlightProductType } from "../types";

interface HighlightProductsPageProps {
  highlightTypes: IHighlightProductType[];
}

export function HighlightProductsPage({
  highlightTypes,
}: HighlightProductsPageProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editType, setEditType] = useState<IHighlightProductType | null>(null);
  const [deleteType, setDeleteType] = useState<IHighlightProductType | null>(
    null
  );
  const [manageProductsType, setManageProductsType] =
    useState<IHighlightProductType | null>(null);

  // Filter highlight types based on search term
  const filteredTypes = highlightTypes.filter((type) =>
    type.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns: ColumnDef<IHighlightProductType>[] = [
    {
      accessorKey: "display_order",
      header: "Order",
      cell: ({ row }) => (
        <Badge variant="outline" className="font-mono">
          {row.getValue("display_order")}
        </Badge>
      ),
    },
    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }) => {
        const title = row.getValue("title") as string;
        const titleColor = row.original.title_color;
        return (
          <div className="flex flex-col">
            <span className="font-medium">{title}</span>
            <span className={`text-sm ${titleColor} italic`}>{titleColor}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "max_products",
      header: "Max Products",
      cell: ({ row }) => (
        <Badge variant="secondary">
          {row.getValue("max_products")} products
        </Badge>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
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
      accessorKey: "created_at",
      header: "Created",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"));
        return date.toLocaleDateString();
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const type = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setManageProductsType(type)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                Manage Products
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setEditType(type)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setDeleteType(type)}
                className="cursor-pointer text-red-600"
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Highlight Product Types</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Manage your product highlight categories and their display order
              </p>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Highlight Type
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search highlight types..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <DataTable columns={columns} data={filteredTypes} />
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <AddHighlightTypeDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      />

      {/* Edit Dialog */}
      {editType && (
        <EditHighlightTypeDialog
          open={!!editType}
          onOpenChange={() => setEditType(null)}
          highlightType={editType}
        />
      )}

      {/* Delete Dialog */}
      {deleteType && (
        <DeleteConfirmDialog
          open={!!deleteType}
          onOpenChange={() => setDeleteType(null)}
          highlightType={deleteType}
        />
      )}

      {/* Manage Products Dialog */}
      {manageProductsType && (
        <ManageProductsDialog
          open={!!manageProductsType}
          onOpenChange={() => setManageProductsType(null)}
          highlightType={manageProductsType}
        />
      )}
    </div>
  );
}
