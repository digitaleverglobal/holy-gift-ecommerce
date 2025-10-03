"use client";
import React, { useEffect } from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRouter, useSearchParams } from "next/navigation";
import { useIncompleteOrderFilterStore } from "../utils/incomplete-filter-store";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { Copy } from "lucide-react";
import { handleCopy } from "../../orders/utils/lib";
import { IIncompleteOrderDoc } from "../utils/interface";
import { FaPhone, FaWhatsapp } from "react-icons/fa";
import { Input } from "@/components/ui/input";
import TableNoteComponent from "../../orders/components/TableNoteComponent";
import Pagination from "@/components/Shared/Pagination";
import MakeConfirm from "./MakeConfirm";
import { SelectComboWithSearch } from "../../orders/components/SelectWithSearch";
import { IOrderSelectorProps } from "../../orders/types";
import AssignEmployee from "./AssignEmployee";
import DeleteSelectedOrders from "./DeleteIncompleOrder";
interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
}
export const columns: ColumnDef<IIncompleteOrderDoc>[] = [
  {
    accessorKey: "sl",
    header: "SL",
    cell: ({ row }) => row.index + 1, // auto-increment for serial
  },
  {
    id: "select",
    header: () => `Select`,
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          className="cursor-pointer  border-primary"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "action",
    header: "Action",
    cell: ({ row }) => <MakeConfirm data={row?.original} />,
  },
  {
    accessorKey: "createdAt",
    header: "Create Date",
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(),
  },
  {
    accessorKey: "updatedAt",
    header: "Last Update At",
    cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString(),
  },
  {
    accessorKey: "last_update",
    header: "Last Update",
    cell: ({ row }) => {
      let note = "-";

      if (row?.original?.duplicate_ip && row?.original?.duplicate_phone) {
        note = "Duplicate Order by Number & IP!";
      } else if (row?.original?.duplicate_ip) {
        note = "Duplicate Order by IP!";
      } else if (row?.original?.duplicate_phone) {
        note = "Duplicate Order by Number!";
      }
      return (
        <div className="max-w-60 whitespace-normal break-words">{note}</div>
      );
    }, // or any last update info
  },
  {
    accessorKey: "notes",
    header: "Note",
    cell: ({ row }) => (
      <TableNoteComponent
        data={{
          id: row.original?._id as string,
          note: row?.original?.notes || "",
          url: "/order-management/incomplete-order/notes",
        }}
      />
    ),
  },
  {
    accessorKey: "address",
    header: "Full Address",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1 max-w-60">
        <div className="grid grid-cols-[1fr_auto] pr-2.5 gap-2">
          {" "}
          <Link
            href={`admin/orders/${row.original._id}`}
            className="text-primary hover:underline truncate"
          >
            {row.original.customer?.name!}
          </Link>
          <Copy
            className="cursor-pointer"
            size={18}
            onClick={() => handleCopy(row.original.customer?.name || "")}
          />
        </div>
        <div className="">
          <div className="flex items-center rounded-lg justify-between border w-auto px-2">
            <span className="font-bold text-base py-1">
              {row.original.phone}
            </span>
            <div className="flex gap-2 items-center">
              <Link
                href={`https://wa.me/${row.original.phone}`}
                className="bg-[#075E54] p-1 rounded cursor-pointer"
              >
                <FaWhatsapp size={18} color="#fff" />
              </Link>
              <Link
                href={`tel:${row.original?.phone}`}
                className="bg-[#2590d3] p-1 rounded cursor-pointer"
              >
                <FaPhone size={18} color="#fff" />
              </Link>
              <div className="bg-[#007bff] p-1 rounded cursor-pointer">
                <Copy
                  size={18}
                  color="#fff"
                  onClick={() => handleCopy(row.original.phone || "")}
                />
              </div>
            </div>
          </div>
          {row?.original.order_source ? (
            <div className="flex gap-2 mt-1">
              <strong>Source:</strong> {row?.original.order_source ?? ""}
            </div>
          ) : (
            ""
          )}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "items",
    header: "Order Items",
    cell: ({ row }) => (
      <div className="flex-1">
        <div className="text-sm">
          {row?.original?.quantity} x{" "}
          {row?.original?.product_variant_id?.product_id?.title}{" "}
          {row?.original?.product_variant_id?.product_id?.special_price ??
            row?.original?.product_variant_id?.product_id?.regular_price}
          Tk
        </div>
      </div>
    ),
  },
  {
    accessorKey: "assign_to",
    header: "Employee",
    cell: ({ row }) => row.original.assign_to?.name || "No Asigned", // or assign_to name if populated
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => row.original.status,
  },
  {
    accessorKey: "order_source",
    header: "Order Source",
    cell: ({ row }) => row.original.order_source || "-", // populate as needed
  },
];

const IncompleOrderTable = ({
  data,
  page,
  total,
  employee,
}: {
  data: IIncompleteOrderDoc[];
  total: number;
  page: number;
  employee: IOrderSelectorProps[];
}) => {
  const limitOptions = [1, 2, 3, 4, 5, 6, 10, 25, 50, 100];
  const searchParams = useSearchParams();
  const {
    setQuery,
    limit,
    setLimit,
    query,
    selectedRows,
    setSelectedRows,
    selectedEmployeeId,
    setSelectedEmployeeId,
  } = useIncompleteOrderFilterStore();
  const router = useRouter();

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    pageCount: total,
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
  });
  useEffect(() => {
    setSelectedRows(
      table.getSelectedRowModel().rows.map((row) => row.original)
    );
  }, [table.getSelectedRowModel().rows, setSelectedRows]);
  useEffect(() => {
    setQuery((searchParams.get("query") as string) ?? "");
  }, [searchParams, setQuery]);

  useEffect(() => {
    setLimit(
      searchParams.get("limit") ? Number(searchParams.get("limit")) : 10
    );
  }, [searchParams, setLimit]);

  // Debounce updating the URL
  useEffect(() => {
    const handler = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (query) {
        params.set("query", query);
      } else {
        params.delete("query");
      }
      router.replace(`?${params.toString()}`);
    }, 300);
    return () => clearTimeout(handler);
  }, [query, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("limit", String(limit));
    router.replace(`?${params.toString()}`);
    table.setPageSize(limit);
  }, [limit, router]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
  };

  return (
    <div className="">
      {" "}
      <div className="overflow-hidden rounded-md border">
        <div className="flex items-center py-4 gap-4">
          <Input
            placeholder="Search"
            value={query}
            onChange={handleSearchChange}
            className="max-w-60sm"
          />
          <div className="flex items-center gap-2">
            <label htmlFor="limit" className="text-sm font-medium">
              Show
            </label>
            <select
              id="limit"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="border rounded px-2 py-1"
            >
              {limitOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <label htmlFor="limit" className="text-sm font-medium">
              entries
            </label>
          </div>
        </div>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className={
                    row.original.status === "confirm"
                      ? "bg-green-100 hover:bg-green-200"
                      : ""
                  }
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination
        pagination={{
          page: page,
          limit: limit,
          total: total,
          totalPages: Math.ceil(total / limit),
        }}
        currentPage={page}
        updateQuery={(key, value) => {
          const params = new URLSearchParams(window.location.search);
          params.set(key, value);
          router.replace(`?${params.toString()}`);
        }}
      />
      <DeleteSelectedOrders table={table} />
      <div>
        <h5 className="text-xl mt-5 font-bold mb-2">Transfer To*</h5>
        <SelectComboWithSearch
          options={employee}
          placeholder="Select an Employee"
          className="w-auto"
          value={
            employee.find((emp) => emp?.value === selectedEmployeeId)?.value ||
            ""
          }
          onChange={(data) => setSelectedEmployeeId(data)}
        />
        <AssignEmployee selectedEmployeeId={selectedEmployeeId} table={table} />
      </div>
    </div>
  );
};

export default IncompleOrderTable;
