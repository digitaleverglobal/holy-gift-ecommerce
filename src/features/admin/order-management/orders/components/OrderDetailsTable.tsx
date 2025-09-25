"use client";

import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  Row,
  SortingState,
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
import { OrderDetailsProps } from "../types";
import { Button } from "@/components/ui/button";
import React, { useEffect } from "react";
import { useTableStore } from "../utils/tableStore";
import { ArrowUpDown, Copy, Minus, Plus, Truck } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import TableNoteComponent from "./TableNoteComponent";
import TableToolTip from "./TableToolTip";
import Link from "next/link";
import { toast } from "sonner";
import { FaPhone, FaWhatsapp } from "react-icons/fa";
import { Input } from "@/components/ui/input";
import { useRouter, useSearchParams } from "next/navigation";
import { SelectComboWithSearch } from "./SelectWithSearch";
import { allEmployees } from "../utils/constant";
const handleCopy = (text: string) => {
  toast.success("Copied to clipboard");
  navigator.clipboard.writeText(text);
};

interface DataTableProps {
  data: OrderDetailsProps[];
}

export function OrderDetailsTable({ data }: DataTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const limitOptions = [10, 25, 50, 100];
  const {
    expandedRowId,
    setExpandedRowId,
    limit,
    setLimit,
    searchValue,
    setSearchValue,
    selectedEmployeeId,
    setSelectedEmployeeId,
    selectedRows,
    setSelectedRows,
  } = useTableStore();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );

  // Sync local state with URL param on mount and when param changes
  useEffect(() => {
    setSearchValue((searchParams.get("search") as string) ?? "");
  }, [searchParams, setSearchValue]);

  // Debounce updating the URL
  useEffect(() => {
    const handler = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (searchValue) {
        params.set("search", searchValue);
      } else {
        params.delete("search");
      }
      router.replace(`?${params.toString()}`);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchValue, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("limit", String(limit));
    router.replace(`?${params.toString()}`);
    table.setPageSize(limit);
  }, [limit, router]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(event.target.value);
  };

  const columns: ColumnDef<OrderDetailsProps>[] = [
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <>
          {row.original.status}
          {expandedRowId === row.original.id ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setExpandedRowId(
                  expandedRowId === row.original.id ? null : row.original.id
                )
              }
            >
              <Minus />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="cursor-pointer"
              onClick={() => setExpandedRowId(row.original.id)}
            >
              <Plus />
            </Button>
          )}
        </>
      ),
    },
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          className="cursor-pointer border-primary"
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
            className="cursor-pointer  border-primary"
          />
          <Copy
            className="cursor-pointer"
            size={18}
            onClick={() => handleCopy(row.original.id)}
          />
          {row.original.status === "Delivered" ? (
            <TableToolTip
              trigger={<Truck className="cursor-pointer" size={18} />}
              value={row.original.address}
            />
          ) : (
            <></>
          )}
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "note",
      header: "Note",
      cell: ({ row }) => <TableNoteComponent data={row.original} />,
    },
    {
      accessorKey: "invoiceId",
      header: "Invoice ID",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <Link
            href={`admin/orders/${row.original.id}`}
            className="text-primary hover:underline"
          >
            {row.original.invoiceId}
          </Link>
          <div className="flex-1">{row.original.address}</div>
        </div>
      ),
    },
    {
      accessorKey: "nameAndNumber",
      header: "Name & Number",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <div className="flex gap-2">
            {" "}
            <Link
              href={`admin/orders/${row.original.id}`}
              className="text-primary hover:underline"
            >
              {row.original.name}
            </Link>
            <Copy
              className="cursor-pointer"
              size={18}
              onClick={() => handleCopy(row.original.name)}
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
                  href={`tel:${row.original.phone}`}
                  className="bg-[#2590d3] p-1 rounded cursor-pointer"
                >
                  <FaPhone size={18} color="#fff" />
                </Link>
                <div className="bg-[#007bff] p-1 rounded cursor-pointer">
                  <Copy
                    size={18}
                    color="#fff"
                    onClick={() => handleCopy(row.original.name)}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-1">
              <strong>Source:</strong> Web
            </div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <Link
            href={`admin/orders/${row.original.id}`}
            className="text-primary hover:underline"
          >
            <strong>C:</strong> {row.original.date}
            <br />
            <strong>U:</strong> {row.original.date}
            <br />
            <strong>By:</strong> {`Arfatu Rahman`}
          </Link>
          <div className="flex-1">{row.original.address}</div>
        </div>
      ),
    },
    {
      accessorKey: "address",
      header: "Address",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <Link
            href={`admin/orders/${row.original.id}`}
            className="text-primary hover:underline"
          >
            <div className="flex-1">{row.original.address}</div>
          </Link>
          <Copy
            className="cursor-pointer"
            size={18}
            onClick={() => handleCopy(row.original.name)}
          />
        </div>
      ),
    },
    {
      accessorKey: "courier",
      header: "Courier",
      cell: ({ row }) => {
        const success = row.original.totalCourierSuccess as number;
        const failed = row.original.totalCourierFailed as number;
        const total = success + failed;
        const successPercent = total ? (success / total) * 100 : 0;
        const failedPercent = total ? (failed / total) * 100 : 0;

        return (
          <div className="flex flex-col gap-1">
            <div className="w-full h-2 rounded-lg flex overflow-hidden">
              <div
                className={`h-full bg-green-600`}
                style={{
                  flexBasis: `${successPercent}%`,
                  flexGrow: 0,
                  flexShrink: 0,
                }}
              />
              <div
                className={`h-full bg-red-600`}
                style={{
                  flexBasis: `${failedPercent}%`,
                  flexGrow: 0,
                  flexShrink: 0,
                }}
              />
            </div>
            <div className="flex justify-between gap-2">
              <span className="  rounded font-bold">
                <strong>To:</strong> {total}
              </span>
              <span className=" text-green-600 rounded font-bold">
                <strong>Su:</strong> {success}
              </span>
              <span className=" text-red-600 rounded font-bold">
                <strong>Fa:</strong> {failed}
              </span>
            </div>
          </div>
        );
      },
    },
  ];
  const table = useReactTable({
    data,
    columns,
    getPaginationRowModel: getPaginationRowModel(),
    getCoreRowModel: getCoreRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  });
  useEffect(() => {
    setSelectedRows(
      table.getSelectedRowModel().rows.map((row) => row.original)
    );
  }, [table.getSelectedRowModel().rows, setSelectedRows]);

  // Button configs and generic handler
  const actionButtons = [
    {
      label: "Print Selected",
      color: "bg-blue-600 hover:bg-blue-700 text-white",
      key: "printSelected",
      toastMsg: "Print Selected triggered!",
    },
    {
      label: "Print Barcode",
      color: "border-green-600 text-green-700 hover:bg-green-50",
      key: "printBarcode",
      toastMsg: "Print Barcode triggered!",
    },
    {
      label: "Print Info",
      color: "border-yellow-500 text-yellow-700 hover:bg-yellow-50",
      key: "printInfo",
      toastMsg: "Print Info triggered!",
    },
    {
      label: "Print Info 2",
      color: "border-yellow-700 text-yellow-900 hover:bg-yellow-100",
      key: "printInfo2",
      toastMsg: "Print Info 2 triggered!",
    },
    {
      label: "Export",
      color: "border-purple-600 text-purple-700 hover:bg-purple-50",
      key: "export",
      toastMsg: "Export triggered!",
    },
    {
      label: "Send SMS",
      color: "border-pink-600 text-pink-700 hover:bg-pink-50",
      key: "sendSMS",
      toastMsg: "Send SMS triggered!",
    },
  ];

  const handleActionClick = (key: string, toastMsg: string) => {
    if (selectedRows.length === 0) {
      toast.error("No rows selected!");
      return;
    }
    console.log(`${toastMsg.replace(" triggered!", "")}:`, selectedRows);
    toast.success(toastMsg);
  };
  return (
    <div className="">
      <div className="flex items-center py-4 gap-4">
        <Input
          placeholder="Search"
          value={searchValue}
          onChange={handleSearchChange}
          className="max-w-sm"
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
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <React.Fragment key={row.id}>
                  <TableRow data-state={row.getIsSelected() && "selected"}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                  {expandedRowId === row.original.id && (
                    <TableRow>
                      <TableCell colSpan={columns.length}>
                        <div
                          className={`transition-all duration-300 ease-in-out p-4 bg-gray-50 rounded shadow overflow-hidden ${expandedRowId === row.original.id ? "max-h-72 opacity-100" : "max-h-0 opacity-0"}`}
                        >
                          <div>
                            <strong>Name:</strong> {row.original.name}
                          </div>
                          <div>
                            <strong>Phone:</strong> {row.original.phone}
                          </div>
                          <div>
                            <strong>Status:</strong> {row.original.status}
                          </div>
                          <div>
                            <strong>Invoice ID:</strong>{" "}
                            {row.original.invoiceId}
                          </div>
                          <div>
                            <strong>Address:</strong> {row.original.address}
                          </div>
                          {/* Add more fields as needed */}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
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
      <div className="flex items-center justify-end space-x-2 py-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          Next
        </Button>
      </div>
      <div className="border rounded-lg p-4 mt-4">
        <h5 className="text-xl font-bold mb-2">Actions</h5>
        <hr className="mb-4" />
        <div className="flex flex-wrap gap-3">
          {actionButtons.map((btn) => (
            <Button
              key={btn.key}
              variant={btn.key === "printSelected" ? "default" : "outline"}
              className={btn.color}
              onClick={() => handleActionClick(btn.key, btn.toastMsg)}
            >
              {btn.label}
            </Button>
          ))}
        </div>
        <div>
          <h5 className="text-xl mt-5 font-bold mb-2">Transfer To*</h5>
          <SelectComboWithSearch
            options={allEmployees}
            placeholder="Select an Employee"
            className="w-auto"
            value={
              allEmployees.find((emp) => emp.value === selectedEmployeeId)
                ?.value || ""
            }
            onChange={(data) => setSelectedEmployeeId(data)}
          />
        </div>
      </div>
    </div>
  );
}
