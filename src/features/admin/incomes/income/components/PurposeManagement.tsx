"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  FileText,
  MoreHorizontal,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface Purpose {
  _id: string;
  purpose: string;
  created_at: string;
  updated_at: string;
}

interface PurposeManagementProps {
  type: "expense" | "income";
  purposes: Purpose[];
  onAdd: () => void;
  onEdit: (purpose: Purpose) => void;
  onDelete: (purpose: Purpose) => void;
  onRefresh: () => void;
}

export function PurposeManagement({
  type,
  purposes,
  onAdd,
  onEdit,
  onDelete,
  onRefresh,
}: PurposeManagementProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredPurposes, setFilteredPurposes] = useState<Purpose[]>(purposes);

  useEffect(() => {
    const filtered = purposes.filter((purpose) =>
      purpose.purpose.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredPurposes(filtered);
  }, [searchTerm, purposes]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {type === "expense" ? "Expense" : "Income"} Purpose Management
          </h2>
          <p className="text-muted-foreground">
            Manage your {type} categories for better organization.
          </p>
        </div> */}
        <Button onClick={onAdd} className="cursor-pointer ml-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add {type === "expense" ? "Expense" : "Income"} Purpose
        </Button>
      </div>

      {/* Stats Card */}
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total {type === "expense" ? "Expense" : "Income"} Categories
          </CardTitle>
          <FileText className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{purposes.length}</div>
          <p className="text-xs text-muted-foreground">
            Active purpose categories
          </p>
        </CardContent>
      </Card>

      {/* Search and Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search purposes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm cursor-pointer"
            />
            <Button
              variant="outline"
              onClick={onRefresh}
              className="cursor-pointer"
            >
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Purpose Name</TableHead>
                  <TableHead>Created Date</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPurposes.length ? (
                  filteredPurposes.map((purpose) => (
                    <TableRow key={purpose._id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        <Badge variant="outline" className="cursor-pointer">
                          {purpose.purpose}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(purpose.created_at)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(purpose.updated_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 p-0 cursor-pointer hover:bg-muted"
                            >
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onEdit(purpose)}
                              className="cursor-pointer"
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Purpose
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onDelete(purpose)}
                              className="text-destructive cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      No purposes found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
