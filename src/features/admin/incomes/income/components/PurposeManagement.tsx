"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Search, Edit, Trash2, MoreHorizontal } from "lucide-react";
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
import { IncomePurposesPartialResponse } from "../types/incomePurpose.types";
import Pagination from "@/components/Shared/Pagination";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";
import { IPurpose } from "../../incomePurpose/types/incomePurpose.types";
import { ExpensePurposesPartialResponse } from "@/features/admin/expenses/expense/types/expense.types";

interface PurposeManagementProps {
  type: "expense" | "income";
  purposes: IncomePurposesPartialResponse | ExpensePurposesPartialResponse;
  onAdd: () => void;
  onEdit: (purpose: IPurpose) => void;
  onDelete: (purpose: IPurpose) => void;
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const search = searchParams?.get("search") || "";
  const currentPage = Number(searchParams?.get("page") || 1);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 300);
  const filteredPurposes =
    type === "income"
      ? (purposes as IncomePurposesPartialResponse).income_purposes
      : (purposes as ExpensePurposesPartialResponse).expense_purposes;
  const updateQuery = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams?.toString() || "");
    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    router.push(`?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    if (debouncedSearch !== search) {
      updateQuery("searchTerm", debouncedSearch);
    }
  }, [debouncedSearch, search]);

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
        <Button onClick={onAdd} className="cursor-pointer ml-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add {type === "expense" ? "Expense" : "Income"} Purpose
        </Button>
      </div>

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
              <svg
                xmlns="http://www.w3.org/2000/svg"
                x="0px"
                y="0px"
                width="100"
                height="100"
                viewBox="0,0,256,256"
              >
                <g
                  fill="#fa5252"
                  fillRule="nonzero"
                  stroke="none"
                  strokeWidth="1"
                  strokeLinecap="butt"
                  strokeLinejoin="miter"
                  strokeMiterlimit="10"
                  strokeDasharray=""
                  strokeDashoffset="0"
                  fontFamily="none"
                  fontWeight="none"
                  fontSize="none"
                  textAnchor="start"
                  style={{ mixBlendMode: "normal" }}
                >
                  <g transform="scale(9.84615,9.84615)">
                    <path d="M13.8125,0c-5.93359,0 -9.73047,4.29297 -9.8125,10h-3.5c-0.19922,0 -0.40625,0.11328 -0.40625,0.3125c-0.10156,0.19922 -0.10156,0.39844 0,0.5l6,7.6875c0.10156,0.10156 0.20703,0.1875 0.40625,0.1875c0.19922,0 0.30469,-0.08594 0.40625,-0.1875l6,-7.6875c0.10156,-0.10156 0.10156,-0.30078 0,-0.5c-0.10156,-0.19922 -0.30469,-0.3125 -0.40625,-0.3125h-3.5c0.06641,-7.53516 3.92188,-9.21094 4.8125,-9.90625c0.19922,-0.10156 0.19922,-0.09375 0,-0.09375zM19.5,7.34375c-0.14844,0 -0.30469,0.05469 -0.40625,0.15625l-6,7.6875c-0.10156,0.19922 -0.09375,0.39844 -0.09375,0.5c0.10156,0.19922 0.30469,0.3125 0.40625,0.3125h3.59375c-0.06641,7.53516 -3.92187,9.21094 -4.8125,9.90625c-0.19922,0.10156 -0.19922,0.09375 0,0.09375c5.93359,0 9.73047,-4.29297 9.8125,-10h3.40625c0.19922,0 0.40625,-0.11328 0.40625,-0.3125c0.19922,-0.19922 0.19531,-0.39844 0.09375,-0.5l-6,-7.6875c-0.10156,-0.10156 -0.25781,-0.15625 -0.40625,-0.15625z"></path>
                  </g>
                </g>
              </svg>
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
          <Pagination
            pagination={purposes.pagination}
            currentPage={currentPage}
            updateQuery={updateQuery}
          />
        </CardContent>
      </Card>
    </div>
  );
}
