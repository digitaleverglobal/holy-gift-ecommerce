"use client";
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Filter,
  Package,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeliveryPartnersStore } from "@/store/delivery-partners-store";
import { toast } from "sonner";
import { DeliveryPartnersDataTable } from "./DeliveryPartnersDataTable";
import { AddDeliveryPartnerDialog } from "./AddDeliveryPartnerDialog";
import DeliveryPartnersLoading from "./DeliveryPartnersLoading";

export default function DeliveryPartnersPage() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const {
    deliveryPartners,
    loading,
    error,
    pagination,
    filters,
    fetchDeliveryPartners,
    setFilters,
    clearError,
  } = useDeliveryPartnersStore();

  useEffect(() => {
    fetchDeliveryPartners({
      page: pagination.page,
      limit: pagination.limit,
    });
  }, []);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, toast, clearError]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setFilters({ search: value });
    fetchDeliveryPartners({
      search: value,
      // is_active: filters.is_active || undefined,
    });
  };

  const handleStatusFilter = (value: string) => {
    const isActive = value === "all" ? null : value === "active" ? true : false;
    console.log("Status filter:", isActive);
    setFilters({ is_active: isActive });
    fetchDeliveryPartners({
      // search: filters.search || undefined,
      is_active: isActive || undefined,
    });
  };

  const stats = {
    total: pagination.total,
    active: deliveryPartners.filter((partner) => partner.is_active).length,
    inactive: deliveryPartners.filter((partner) => !partner.is_active).length,
  };
  if (loading) {
    return <DeliveryPartnersLoading />;
  }
  return (
    <div className="container mx-auto  space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Delivery Partners
          </h1>
          <p className="text-muted-foreground">
            Manage your delivery service integrations and configurations
          </p>
        </div>
        <Button
          onClick={() => setShowAddDialog(true)}
          className="w-full sm:w-auto cursor-pointer"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Delivery Partner
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-yellow-50 ">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Partners
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              Delivery service providers
            </p>
          </CardContent>
        </Card>

        <Card className="bg-green-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Partners
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats.active}
            </div>
            <p className="text-xs text-muted-foreground">Currently enabled</p>
          </CardContent>
        </Card>

        <Card className="bg-red-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Inactive Partners
            </CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {stats.inactive}
            </div>
            <p className="text-xs text-muted-foreground">Currently disabled</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Search & Filter</CardTitle>
          <CardDescription>
            Find and filter delivery partners by name or status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search by partner name..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={
                filters.is_active === null
                  ? "all"
                  : filters.is_active
                  ? "active"
                  : "inactive"
              }
              onValueChange={handleStatusFilter}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Partners</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card className="gap-0">
        <CardHeader>
          <CardTitle className="text-lg">Delivery Partners</CardTitle>
          <CardDescription>
            Manage your delivery service integrations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeliveryPartnersDataTable />
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <AddDeliveryPartnerDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
      />
    </div>
  );
}
