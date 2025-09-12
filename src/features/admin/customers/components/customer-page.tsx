"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ShoppingBag, TrendingUp, Star } from "lucide-react";
import { FilterOptions } from "../types/customer";
import { buildFilterQuery, parseFilterQuery } from "../utils/customer";
import { mockCustomers } from "../data/customer";
import { CustomerFilters } from "./customer-filter";
import { CustomerTable } from "./customer-table";

const ITEMS_PER_PAGE = 10;

export default function CustomersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentPage, setCurrentPage] = useState(1);

  const [filters, setFilters] = useState<FilterOptions>(() =>
    parseFilterQuery(searchParams)
  );

  // Update URL when filters change
  useEffect(() => {
    const query = buildFilterQuery(filters);
    const newUrl = query
      ? `/admin/user-management/customers?${query}`
      : "/admin/user-management/customers";
    router.push(newUrl, { scroll: false });
  }, [filters, router]);

  // Mock filtering logic (in real app, this would be API calls)
  const filteredCustomers = mockCustomers.filter((customer) => {
    if (
      filters.customerType !== "all" &&
      customer.customerType !== filters.customerType
    ) {
      return false;
    }
    if (
      filters.minimumOrders &&
      customer.totalOrders < parseInt(filters.minimumOrders)
    ) {
      return false;
    }
    if (
      filters.orderRelation &&
      !customer.id
        .toLowerCase()
        .includes(filters.orderRelation.toLowerCase()) &&
      !customer.phone.includes(filters.orderRelation)
    ) {
      return false;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = filteredCustomers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleFiltersChange = (newFilters: FilterOptions) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({
      customerCreateTime: "max",
      lastOrderRange: "max",
      orderCountRange: "max",
      minimumOrders: "",
      orderStatus: "all",
      productList: "all",
      courierSuccessRate: "all",
      customerType: "all",
      tag: "all",
      district: "all",
      orderAmountMin: "",
      orderRelation: "",
    });
    setCurrentPage(1);
  };

  // Calculate stats
  const totalCustomers = filteredCustomers.length;
  const totalOrders = filteredCustomers.reduce(
    (sum, customer) => sum + customer.totalOrders,
    0
  );
  const avgSuccessRate =
    filteredCustomers.reduce((sum, customer) => sum + customer.successRate, 0) /
      filteredCustomers.length || 0;
  const repeatedCustomers = filteredCustomers.filter(
    (customer) => customer.customerType === "repeated"
  ).length;

  return (
    <div className="min-h-screen bg-gray-50 ">
      <div className="w-full mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Customers</h1>
            <p className="text-gray-600 mt-1">
              Manage and analyze your customer base
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Customers
              </CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {totalCustomers}
              </div>
              <p className="text-xs text-gray-500 mt-1">Active customers</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Orders
              </CardTitle>
              <ShoppingBag className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {totalOrders}
              </div>
              <p className="text-xs text-gray-500 mt-1">All time orders</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Avg Success Rate
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {avgSuccessRate.toFixed(1)}%
              </div>
              <p className="text-xs text-gray-500 mt-1">Delivery success</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Repeated Customers
              </CardTitle>
              <Star className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {repeatedCustomers}
              </div>
              <p className="text-xs text-gray-500 mt-1">Returning customers</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <CustomerFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onReset={handleReset}
        />

        {/* Customer Table */}
        <CustomerTable
          customers={paginatedCustomers}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalCustomers}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
