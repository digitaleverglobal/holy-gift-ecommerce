"use client";

import { useEffect, useState } from "react";

import { Order, OrderFilters as OrderFiltersType } from "../types/order";
import { mockOrderStats, mockQuickActionData } from "../data/order";
import { OrderStat } from "./order-stats";
import { OrderFilter } from "./order-filter";
import { QuickActions } from "./quick-actions";
import { OrderTable } from "./order-table";

const ITEMS_PER_PAGE = 10;

export default function OrdersPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  const [filters, setFilters] = useState<OrderFiltersType>({
    orderCreatedAt: "max",
    courierSubmittedAt: "max",
    statusAddedAt: "max",
    noteAddedAt: "max",
    employee: "all",
    status: "all",
    employeeAction: "all",
    orderSource: "",
    orderTag: "all",
    courier: "all",
    courierStatus: "all",
    courierSuccessRate: "all",
    courierCharged: "all",
    productList: "all",
    district: "all",
    paymentStatus: "all",
    website: "all",
    printStatus: "all",
    search: "",
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = new URL("/api/admin/orders-table", window.location.origin);
      url.searchParams.set("page", String(currentPage));
      url.searchParams.set("limit", String(ITEMS_PER_PAGE));
      if (searchQuery) url.searchParams.set("search", searchQuery);
      const res = await fetch(url.toString(), { cache: "no-store" });
      const json = await res.json();
      if (!json?.success)
        throw new Error(json?.error?.message || "Failed to load orders");
      setOrders(json.data.orders || []);
      setTotalItems(json.data.meta.total || 0);
    } catch (e: any) {
      setError(e?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, searchQuery]);

  // Mock filtering logic (in real app, this would be API calls)
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

  const handleFiltersChange = (newFilters: OrderFiltersType) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({
      orderCreatedAt: "max",
      courierSubmittedAt: "max",
      statusAddedAt: "max",
      noteAddedAt: "max",
      employee: "all",
      status: "all",
      employeeAction: "all",
      orderSource: "",
      orderTag: "all",
      courier: "all",
      courierStatus: "all",
      courierSuccessRate: "all",
      courierCharged: "all",
      productList: "all",
      district: "all",
      paymentStatus: "all",
      website: "all",
      printStatus: "all",
      search: "",
    });
    setCurrentPage(1);
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-gray-50 ">
      <div className="mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Orders</h1>
            <p className="text-gray-600 mt-1">Manage and track your orders</p>
          </div>
        </div>

        {/* Stats Cards */}
        <OrderStat stats={mockOrderStats} />

        {/* Filters */}
        <OrderFilter
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleReset}
        />

        {/* Quick Actions */}
        <QuickActions
          data={mockQuickActionData}
          selectedStatus={filters.status}
        />

        {/* Order Table */}
        <OrderTable
          orders={orders}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      </div>
    </div>
  );
}
