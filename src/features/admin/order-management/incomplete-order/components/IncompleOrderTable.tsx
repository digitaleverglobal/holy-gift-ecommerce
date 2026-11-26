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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useIncompleteOrderFilterStore } from "../utils/incomplete-filter-store";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { MoreHorizontal, FileText, Download } from "lucide-react";
import { IIncompleteOrderDoc } from "../utils/interface";
import { FaPhone, FaWhatsapp } from "react-icons/fa";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/Shared/Pagination";
import { SelectComboWithSearch } from "../../orders/components/SelectWithSearch";
import { CourierHistoryDisplay } from "../../orders/components/CourierHistoryDisplay";
import { IOrderSelectorProps } from "../../orders/types";
import AssignEmployee from "./AssignEmployee";
import DeleteSelectedOrders from "./DeleteIncompleOrder";
import { toast } from "sonner";
import ViewOrder from "./actions/ViewOrder";
import AddNote from "./actions/AddNote";
import CallCustomer from "./actions/CallCustomer";
import SendSMS from "./actions/SendSMS";
import MakeConfirm from "./MakeConfirm";
import MakeDelete from "./MakeDelete";
import MakeHold from "./MakeHold";
import MakeNotRespond from "./MakeNotRespond";
import CopyComponent from "./CopyComponent";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import BulkConfirmOrders from "./BulkConfirmOrders";
import BulkCancelOrders from "./BulkCancelOrders";
import BulkHoldOrders from "./BulkHoldOrders";
import BulkNotRespondOrders from "./BulkNotRespondOrders";
import EmployeeAssignmentSummaryDialog from "./EmployeeAssignmentSummaryDialog";

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-800", // informational
  hold: "bg-amber-100 text-amber-800", // waiting
  not_respond: "bg-purple-100 text-purple-800", // customer not responding
  confirm: "bg-emerald-100 text-emerald-800", // success
  delete: "bg-red-200 text-slate-700", // neutral-negative
};
export const columns: ColumnDef<IIncompleteOrderDoc>[] = [
  {
    accessorKey: "sl",
    header: "SL",
    cell: ({ row }) => row.index + 1,
  },
  {
    id: "select",
    header: ({ table }) => (
      <div className="">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          className="cursor-pointer border-primary"
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />{" "}
        Select
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          className="cursor-pointer border-primary"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "notes",
    header: "Notes",
    cell: ({ row }) => {
      const order = row.original;
      const noteCount = order.notes?.length || 0;

      return (
        // <StrictUserPermissionsWrapper
        //   permission={PERMISSIONS.INCOMPLETE_ORDER.INCOMPLETE_NOTE_VIEW}
        // >
        <div className="relative">
          <AddNote orderId={order?._id as string} notes={order.notes} />
          {noteCount > 0 && (
            <div className="absolute -top-1 -right-1 bg-primary text-white text-xs rounded-full h-4 w-4 flex items-center justify-center font-bold">
              {noteCount}
            </div>
          )}
        </div>
        // </StrictUserPermissionsWrapper>
      );
    },
    enableSorting: false,
    enableHiding: false,
  },

  {
    accessorKey: "createdAt",
    header: "Create Date",
    cell: ({ row }) => new Date(row.original.createdAt).toLocaleString(),
  },
  {
    accessorKey: "updatedAt",
    header: "Last Update At",
    cell: ({ row }) => new Date(row.original.updatedAt).toLocaleString(),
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
    },
  },

  {
    accessorKey: "address",
    header: "Full Address",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1 max-w-60">
        <div className="grid grid-cols-[1fr_auto] pr-2.5 gap-2">
          <Link href="#" className="text-primary hover:underline truncate">
            {row.original.customer?.name!}
          </Link>
          <CopyComponent
            copyText={row.original.customer?.name || ""}
            size={14}
          />
        </div>
        <div className="">
          <div className="flex items-center rounded-lg justify-between border w-auto px-2">
            <span className="font-semibold text-base py-1 mr-1">
              {row.original.phone}
            </span>
            <div className="flex gap-2 items-center">
              <Link
                href={`https://wa.me/${row.original.phone}`}
                className="bg-[#075E54] p-1 rounded cursor-pointer"
                target="_blank"
              >
                <FaWhatsapp size={12} color="#fff" />
              </Link>

              <Link
                href={`tel:${row.original?.phone}`}
                className="bg-[#2590d3] p-1 rounded cursor-pointer"
              >
                <FaPhone size={12} color="#fff" />
              </Link>
              <div className="bg-[#007bff] p-[3px] flex items-center justify-center rounded cursor-pointer">
                <CopyComponent
                  copyText={row.original.customer?.phone || ""}
                  color="#fff"
                  size={12}
                />
              </div>
            </div>
          </div>
          {row?.original?.address ? (
            <div className="mt-1 text-sm text-wrap">
              <strong>Address: </strong>
              {row?.original?.address}
            </div>
          ) : (
            <div className="mt-1 text-sm text-wrap italic text-gray-500">
              No address provided.
            </div>
          )}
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
      <div className="flex-1 max-w-70">
        <p className="text-sm text-wrap">
          {row?.original?.quantity} x{" "}
          {row?.original?.product_variant_id?.product_id?.title}{" "}
          {row?.original?.product_variant_id?.product_id?.special_price ??
            row?.original?.product_variant_id?.product_id?.regular_price}
          Tk
        </p>
      </div>
    ),
  },
  {
    accessorKey: "assign_to",
    header: "Employee",
    cell: ({ row }) => (
      <div
        className="max-w-32 truncate"
        title={row.original.assign_to?.name || "No Assigned"}
      >
        {row.original.assign_to?.name || "No Assigned"}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const colorClass =
        statusColors[row?.original?.status.toLowerCase()] ||
        "bg-gray-100 text-gray-800";

      return (
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${colorClass}`}
        >
          {row?.original?.status.replace("_", " ")}
        </span>
      );
    },
  },

  {
    accessorKey: "courier_success",
    header: "Courier Success",
    cell: ({ row }) => {
      return <CourierHistoryDisplay phone={row.original?.customer?.phone} />;
    },
  },
  {
    id: "actions",
    header: "Actions",
    enableHiding: false,
    cell: ({ row }) => {
      const order = row.original;
      const router = useRouter();

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-w-56">
            <DropdownMenuLabel>Order Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />

            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.INCOMPLETE_ORDER.SINGLE_VIEW}
            >
              <DropdownMenuItem asChild>
                <ViewOrder order={order} />
              </DropdownMenuItem>
            </StrictUserPermissionsWrapper>

            <DropdownMenuSeparator />

            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.INCOMPLETE_ORDER.CALL_CUSTOMER}
            >
              <CallCustomer
                phone={order?.phone}
                customerName={order.customer?.name}
              />
            </StrictUserPermissionsWrapper>

            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.INCOMPLETE_ORDER.SEND_SMS_WHATSAPP}
            >
              <SendSMS selectedOrders={order} />
            </StrictUserPermissionsWrapper>

            <DropdownMenuSeparator />

            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.INCOMPLETE_ORDER.CONFIRM_ORDER}
            >
              {order.status !== "confirm" && (
                <DropdownMenuItem
                  className="text-green-600 focus:text-green-600"
                  asChild
                >
                  <MakeConfirm data={order} />
                </DropdownMenuItem>
              )}
            </StrictUserPermissionsWrapper>

            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.INCOMPLETE_ORDER.HOLD}
            >
              <DropdownMenuItem
                className="text-amber-600 focus:text-amber-600"
                asChild
              >
                <MakeHold data={order} />
              </DropdownMenuItem>
            </StrictUserPermissionsWrapper>

            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.INCOMPLETE_ORDER.NOT_RESPOND}
            >
              <DropdownMenuItem
                className="text-purple-600 focus:text-purple-600"
                asChild
              >
                <MakeNotRespond data={order} />
              </DropdownMenuItem>
            </StrictUserPermissionsWrapper>

            <StrictUserPermissionsWrapper
              permission={PERMISSIONS.INCOMPLETE_ORDER.DELETE_ORDER}
            >
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                asChild
              >
                <MakeDelete data={order} />
              </DropdownMenuItem>
            </StrictUserPermissionsWrapper>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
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
  const limitOptions = [
    10, 25, 50, 100, 200, 300, 400, 500, 1000, 2000, 3000, 4000, 5000,
  ];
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
      table.getSelectedRowModel().rows.map((row) => row.original),
    );
  }, [table.getSelectedRowModel().rows, setSelectedRows]);

  useEffect(() => {
    setQuery((searchParams?.get("query") as string) ?? "");
  }, [searchParams, setQuery]);

  useEffect(() => {
    setLimit(
      searchParams?.get("limit") ? Number(searchParams.get("limit")) : 10,
    );
  }, [searchParams, setLimit]);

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

  const exportToCSV = () => {
    try {
      const headers = [
        "SL",
        "Created Date",
        "Updated Date",
        "Customer Name",
        "Phone",
        "Address",
        "Order Source",
        "Product",
        "Quantity",
        "Unit Price",
        "Employee",
        "Status",
        "Duplicate IP",
        "Duplicate Phone",
      ];

      const csvData = data.map((order, index) => [
        index + 1,
        new Date(order.createdAt).toLocaleDateString(),
        new Date(order.updatedAt).toLocaleDateString(),
        order.customer?.name || "",
        order.phone || "",
        order.address || "",
        order.order_source || "",
        order.product_variant_id?.product_id?.title || "",
        order.quantity || 0,
        order.unit_price || 0,
        order.assign_to?.name || "No Assigned",
        order.status || "",
        order.duplicate_ip ? "Yes" : "No",
        order.duplicate_phone ? "Yes" : "No",
      ]);

      const csvContent = [
        headers.join(","),
        ...csvData.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `incomplete-orders-${new Date().toISOString().split("T")[0]}.csv`,
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Data exported to CSV successfully");
    } catch (error) {
      toast.error("Failed to export data");
    }
  };

  const exportToExcel = () => {
    try {
      const headers = [
        "SL",
        "Created Date",
        "Updated Date",
        "Customer Name",
        "Phone",
        "Address",
        "Order Source",
        "Product",
        "Quantity",
        "Unit Price",
        "Employee",
        "Status",
        "Duplicate IP",
        "Duplicate Phone",
      ];

      const excelData = data.map((order, index) => [
        index + 1,
        new Date(order.createdAt).toLocaleDateString(),
        new Date(order.updatedAt).toLocaleDateString(),
        order.customer?.name || "",
        order.phone || "",
        order.address || "",
        order.order_source || "",
        order.product_variant_id?.product_id?.title || "",
        order.quantity || 0,
        order.unit_price || 0,
        order.assign_to?.name || "No Assigned",
        order.status || "",
        order.duplicate_ip ? "Yes" : "No",
        order.duplicate_phone ? "Yes" : "No",
      ]);

      // Create HTML table
      const htmlTable = `
        <table>
          <thead>
            <tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${excelData
              .map(
                (row) =>
                  `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`,
              )
              .join("")}
          </tbody>
        </table>
      `;

      const blob = new Blob([htmlTable], {
        type: "application/vnd.ms-excel;charset=utf-8;",
      });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `incomplete-orders-${new Date().toISOString().split("T")[0]}.xls`,
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Data exported to Excel successfully");
    } catch (error) {
      toast.error("Failed to export data");
    }
  };

  return (
    <div className="">
      <div className="overflow-hidden rounded-md border ">
        <div className="flex items-center py-4 gap-4 px-3">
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
                            header.getContext(),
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
                        cell.getContext(),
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
      <div className="flex gap-3 flex-wrap mt-4">
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.CONFIRM_ORDER}
        >
          <BulkConfirmOrders table={table} />
        </StrictUserPermissionsWrapper>

        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.DELETE_ORDER}
        >
          <BulkCancelOrders table={table} />
        </StrictUserPermissionsWrapper>

        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.HOLD}
        >
          <BulkHoldOrders table={table} />
        </StrictUserPermissionsWrapper>

        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.NOT_RESPOND}
        >
          <BulkNotRespondOrders table={table} />
        </StrictUserPermissionsWrapper>

        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.DELETE_SELECTED}
        >
          <DeleteSelectedOrders table={table} />
        </StrictUserPermissionsWrapper>

        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.EXPORT}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="gap-2 mt-4">
                <Download className="h-4 w-4" />
                Export Data
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Export Format</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={exportToCSV}
                className="cursor-pointer"
              >
                <FileText className="mr-2 h-4 w-4" />
                Export to CSV
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={exportToExcel}
                className="cursor-pointer"
              >
                <FileText className="mr-2 h-4 w-4" />
                Export to Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </StrictUserPermissionsWrapper>

        {/* Shows unassigned count + per-employee breakdown - only relevant
            for someone who can already see orders assigned to others. */}
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.VIEW_ALL}
        >
          <EmployeeAssignmentSummaryDialog />
        </StrictUserPermissionsWrapper>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6">
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.ASSIGN_TO_EMPLOYEE}
        >
          <div>
            <h5 className="text-md text-[#333333] mt-5 font-semibold mb-2">
              Transfer To*
            </h5>
            <SelectComboWithSearch
              options={employee}
              placeholder="Select an Employee"
              className="w-auto"
              value={
                employee.find((emp) => emp?.value === selectedEmployeeId)
                  ?.value || ""
              }
              onChange={(data) => setSelectedEmployeeId(data)}
            />
            <AssignEmployee
              selectedEmployeeId={selectedEmployeeId}
              table={table}
            />
          </div>
        </StrictUserPermissionsWrapper>
      </div>
    </div>
  );
};

export default IncompleOrderTable;
