"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Users } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Phone,
  Mail,
  MapPin,
  DollarSign,
} from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "./DataTable";
import { AddSupplierDialog } from "./AddSupplierDialog";
import { ViewSupplierDialog } from "./ViewSupplierDialog";
import { EditSupplierDialog } from "./EditSupplierDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

// Mock data for suppliers
const mockSuppliers = [
  {
    _id: 1,
    name: "ABC Electronics Ltd",
    email: "contact@abcelectronics.com",
    address: "123 Tech Street, Silicon Valley, CA 94025",
    phone: 1234567890,
    previous_due: 15000,
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z",
  },
  {
    _id: 2,
    name: "Global Fashion House",
    email: "orders@globalfashion.com",
    address: "456 Fashion Ave, New York, NY 10001",
    phone: 9876543210,
    previous_due: 0,
    created_at: "2024-01-14T09:15:00Z",
    updated_at: "2024-01-14T09:15:00Z",
  },
  {
    _id: 3,
    name: "Premium Food Distributors",
    email: "sales@premiumfood.com",
    address: "789 Market Square, Chicago, IL 60601",
    phone: 5551234567,
    previous_due: 8500,
    created_at: "2024-01-13T14:20:00Z",
    updated_at: "2024-01-13T14:20:00Z",
  },
  {
    _id: 4,
    name: "Tech Solutions Inc",
    email: "info@techsolutions.com",
    address: "321 Innovation Drive, Austin, TX 73301",
    phone: 7778889999,
    previous_due: 25000,
    created_at: "2024-01-12T11:45:00Z",
    updated_at: "2024-01-12T11:45:00Z",
  },
  {
    _id: 5,
    name: "Green Energy Supplies",
    email: "contact@greenenergy.com",
    address: "654 Eco Boulevard, Portland, OR 97201",
    phone: 3334445555,
    previous_due: 0,
    created_at: "2024-01-11T16:30:00Z",
    updated_at: "2024-01-11T16:30:00Z",
  },
  {
    _id: 6,
    name: "Medical Equipment Co",
    email: "orders@medequip.com",
    address: "987 Health Plaza, Boston, MA 02101",
    phone: 6667778888,
    previous_due: 12000,
    created_at: "2024-01-10T08:20:00Z",
    updated_at: "2024-01-10T08:20:00Z",
  },
  {
    _id: 7,
    name: "Automotive Parts Direct",
    email: "sales@autoparts.com",
    address: "147 Motor Way, Detroit, MI 48201",
    phone: 2223334444,
    previous_due: 5500,
    created_at: "2024-01-09T13:15:00Z",
    updated_at: "2024-01-09T13:15:00Z",
  },
  {
    _id: 8,
    name: "Office Supplies Plus",
    email: "info@officesupplies.com",
    address: "258 Business Center, Seattle, WA 98101",
    phone: 1112223333,
    previous_due: 0,
    created_at: "2024-01-08T10:45:00Z",
    updated_at: "2024-01-08T10:45:00Z",
  },
];

type Supplier = (typeof mockSuppliers)[0];

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>(mockSuppliers);
  const [filteredSuppliers, setFilteredSuppliers] =
    useState<Supplier[]>(mockSuppliers);
  const [searchTerm, setSearchTerm] = useState("");
  const [dueFilter, setDueFilter] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewSupplier, setViewSupplier] = useState<Supplier | null>(null);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [deleteSupplier, setDeleteSupplier] = useState<Supplier | null>(null);

  // Filter suppliers based on search term and due filter
  useEffect(() => {
    let filtered = suppliers.filter((supplier) =>
      supplier.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (dueFilter === "with_due") {
      filtered = filtered.filter((supplier) => supplier.previous_due > 0);
    } else if (dueFilter === "no_due") {
      filtered = filtered.filter((supplier) => supplier.previous_due === 0);
    }

    setFilteredSuppliers(filtered);
  }, [searchTerm, dueFilter, suppliers]);

  const handleAddSupplier = (newSupplier: any) => {
    const supplier = {
      _id: Math.max(...suppliers.map((s) => s._id)) + 1,
      ...newSupplier,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setSuppliers((prev) => [supplier, ...prev]);
    setIsAddDialogOpen(false);
    console.log("New supplier added:", supplier);
  };

  const handleEditSupplier = (updatedSupplier: any) => {
    setSuppliers((prev) =>
      prev.map((supplier) =>
        supplier._id === updatedSupplier._id
          ? { ...updatedSupplier, updated_at: new Date().toISOString() }
          : supplier
      )
    );
    setEditSupplier(null);
    console.log("Supplier updated:", updatedSupplier);
  };

  const handleDeleteSupplier = (supplierId: number) => {
    setSuppliers((prev) =>
      prev.filter((supplier) => supplier._id !== supplierId)
    );
    setDeleteSupplier(null);
    console.log("Supplier deleted:", supplierId);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatPhone = (phone: number) => {
    const phoneStr = phone.toString();
    return phoneStr.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3");
  };

  const columns: ColumnDef<Supplier>[] = [
    {
      accessorKey: "name",
      header: "Supplier Name",
      cell: ({ row }) => (
        <div className="font-medium cursor-pointer hover:text-primary transition-colors">
          {row.getValue("name")}
        </div>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors">
          <Mail className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">{row.getValue("email")}</span>
        </div>
      ),
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors">
          <Phone className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-mono">
            {formatPhone(row.getValue("phone"))}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "address",
      header: "Address",
      cell: ({ row }) => (
        <div className="flex items-start gap-2 cursor-pointer hover:text-primary transition-colors">
          <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <span className="text-sm max-w-[200px] truncate">
            {row.getValue("address")}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "previous_due",
      header: "Previous Due",
      cell: ({ row }) => {
        const amount = row.getValue("previous_due") as number;
        return (
          <div className="flex items-center gap-2 cursor-pointer">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <Badge
              variant={amount > 0 ? "destructive" : "secondary"}
              className="font-mono"
            >
              {formatCurrency(amount)}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: "Created",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"));
        return (
          <div className="text-sm text-muted-foreground cursor-pointer hover:text-primary transition-colors">
            {date.toLocaleDateString()}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const supplier = row.original;
        return (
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
                onClick={() => setViewSupplier(supplier)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setEditSupplier(supplier)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Supplier
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteSupplier(supplier)}
                className="text-destructive cursor-pointer"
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

  const totalDue = suppliers.reduce(
    (sum, supplier) => sum + supplier.previous_due,
    0
  );
  const suppliersWithDue = suppliers.filter((s) => s.previous_due > 0).length;

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Suppliers</h1>
            <p className="text-muted-foreground">
              Manage your supplier relationships and track outstanding payments.
            </p>
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="w-fit cursor-pointer"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Supplier
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Suppliers
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{suppliers.length}</div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                With Outstanding Due
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {suppliersWithDue}
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Outstanding
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {formatCurrency(totalDue)}
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Active Suppliers
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {suppliers.filter((s) => s.previous_due === 0).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center space-x-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search suppliers by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-sm cursor-pointer"
                />
              </div>
              <Select value={dueFilter} onValueChange={setDueFilter}>
                <SelectTrigger className="w-[200px] cursor-pointer">
                  <SelectValue placeholder="Filter by due status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="cursor-pointer">
                    All Suppliers
                  </SelectItem>
                  <SelectItem value="with_due" className="cursor-pointer">
                    With Outstanding Due
                  </SelectItem>
                  <SelectItem value="no_due" className="cursor-pointer">
                    No Outstanding Due
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <DataTable columns={columns} data={filteredSuppliers} />
          </CardContent>
        </Card>
      </div>

      <AddSupplierDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSubmit={handleAddSupplier}
      />

      <ViewSupplierDialog
        supplier={viewSupplier}
        open={!!viewSupplier}
        onOpenChange={(open) => !open && setViewSupplier(null)}
      />

      <EditSupplierDialog
        supplier={editSupplier}
        open={!!editSupplier}
        onOpenChange={(open) => !open && setEditSupplier(null)}
        onSubmit={handleEditSupplier}
      />

      <DeleteConfirmDialog
        item={deleteSupplier}
        itemType="supplier"
        open={!!deleteSupplier}
        onOpenChange={(open) => !open && setDeleteSupplier(null)}
        onConfirm={() =>
          deleteSupplier && handleDeleteSupplier(deleteSupplier._id)
        }
      />
    </div>
  );
}
