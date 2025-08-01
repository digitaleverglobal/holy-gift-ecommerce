"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { Plus, Search } from "lucide-react";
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
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddBrandDialog } from "./AddBrandDialog";
import { ViewBrandDialog } from "./ViewBrandDialog";
import { EditBrandDialog } from "./EditBrandDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

// Mock data for brands
const mockBrands = [
  {
    _id: 1,
    title: "Nike",
    translation: "نايك",
    priority: 1,
    description:
      "<p>Nike is a multinational corporation that designs, develops, manufactures, and markets footwear, apparel, equipment, accessories, and services.</p>",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
    status: "active",
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-01-15T10:30:00Z",
  },
  {
    _id: 2,
    title: "Adidas",
    translation: "أديداس",
    priority: 2,
    description:
      "<p>Adidas is a German multinational corporation that designs and manufactures shoes, clothing and accessories.</p>",
    image: "https://images.unsplash.com/photo-1556906781-9a412961c28c?w=400",
    status: "active",
    createdAt: "2024-01-14T09:15:00Z",
    updatedAt: "2024-01-14T09:15:00Z",
  },
  {
    _id: 3,
    title: "Puma",
    translation: "بوما",
    priority: 3,
    description:
      "<p>Puma is a German multinational corporation that designs and manufactures athletic and casual footwear, apparel and accessories.</p>",
    image: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400",
    status: "inactive",
    createdAt: "2024-01-13T14:20:00Z",
    updatedAt: "2024-01-13T14:20:00Z",
  },
  {
    _id: 4,
    title: "Under Armour",
    translation: "أندر آرمور",
    priority: 4,
    description:
      "<p>Under Armour is an American company that manufactures footwear, sports and casual apparel.</p>",
    image: "https://images.unsplash.com/photo-1544966503-7cc5ac882d5f?w=400",
    status: "active",
    createdAt: "2024-01-12T11:45:00Z",
    updatedAt: "2024-01-12T11:45:00Z",
  },
  {
    _id: 5,
    title: "Reebok",
    translation: "ريبوك",
    priority: 5,
    description:
      "<p>Reebok is an American-inspired global brand with a deep fitness heritage and clear mission.</p>",
    image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=400",
    status: "inactive",
    createdAt: "2024-01-11T16:30:00Z",
    updatedAt: "2024-01-11T16:30:00Z",
  },
  {
    _id: 6,
    title: "New Balance",
    translation: "نيو بالانس",
    priority: 6,
    description:
      "<p>New Balance is an American multinational corporation based in Boston, Massachusetts.</p>",
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400",
    status: "active",
    createdAt: "2024-01-10T08:20:00Z",
    updatedAt: "2024-01-10T08:20:00Z",
  },
];

type Brand = (typeof mockBrands)[0];

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>(mockBrands);
  const [filteredBrands, setFilteredBrands] = useState<Brand[]>(mockBrands);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewBrand, setViewBrand] = useState<Brand | null>(null);
  const [editBrand, setEditBrand] = useState<Brand | null>(null);
  const [deleteBrand, setDeleteBrand] = useState<Brand | null>(null);

  // Filter brands based on search term and status
  useEffect(() => {
    let filtered = brands.filter((brand) =>
      brand.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (statusFilter !== "all") {
      filtered = filtered.filter((brand) => brand.status === statusFilter);
    }

    setFilteredBrands(filtered);
  }, [searchTerm, statusFilter, brands]);

  const handleAddBrand = (newBrand: any) => {
    const brand = {
      _id: Math.max(...brands.map((b) => b._id)) + 1,
      ...newBrand,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setBrands((prev) => [brand, ...prev]);
    setIsAddDialogOpen(false);
    console.log("New brand added:", brand);
  };

  const handleEditBrand = (updatedBrand: any) => {
    setBrands((prev) =>
      prev.map((brand) =>
        brand._id === updatedBrand._id
          ? { ...updatedBrand, updatedAt: new Date().toISOString() }
          : brand
      )
    );
    setEditBrand(null);
    console.log("Brand updated:", updatedBrand);
  };

  const handleDeleteBrand = (brandId: number) => {
    setBrands((prev) => prev.filter((brand) => brand._id !== brandId));
    setDeleteBrand(null);
    console.log("Brand deleted:", brandId);
  };

  const handleToggleStatus = (brand: Brand) => {
    const newStatus = brand.status === "active" ? "inactive" : "active";
    const updatedBrand = {
      ...brand,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    };
    setBrands((prev) =>
      prev.map((b) => (b._id === brand._id ? updatedBrand : b))
    );
    console.log(`Brand ${brand.title} status changed to:`, newStatus);
  };

  const columns: ColumnDef<Brand>[] = [
    {
      accessorKey: "image",
      header: "Image",
      cell: ({ row }) => {
        const imageUrl = row.getValue("image") as string;
        return imageUrl ? (
          <img
            src={imageUrl || "/placeholder.svg"}
            alt={row.original.title}
            className="w-12 h-12 rounded-lg object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
            <span className="text-xs text-muted-foreground">No image</span>
          </div>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Brand Name",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.getValue("title")}</div>
          <div className="text-sm text-muted-foreground">
            {row.original.translation}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "priority",
      header: "Priority",
      cell: ({ row }) => (
        <Badge variant="outline" className="font-mono">
          #{row.getValue("priority")}
        </Badge>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        return (
          <Badge
            variant={status === "active" ? "default" : "secondary"}
            className="capitalize"
          >
            {status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => {
        const date = new Date(row.getValue("createdAt"));
        return (
          <div className="text-sm text-muted-foreground">
            {date.toLocaleDateString()}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const brand = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setViewBrand(brand)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleToggleStatus(brand)}
                className="cursor-pointer"
              >
                {brand.status === "active" ? (
                  <>
                    <ToggleLeft className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <ToggleRight className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setEditBrand(brand)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteBrand(brand)}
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

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Brands</h1>
            <p className="text-muted-foreground">
              Manage your brand portfolio and organize your products
              effectively.
            </p>
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="w-fit cursor-pointer"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Brand
          </Button>
        </div>

        {/* Search and Filter */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center space-x-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search brands by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-sm"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px] cursor-pointer">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent className="cursor-pointer">
                  <SelectItem value="all" className="cursor-pointer">
                    All Status
                  </SelectItem>
                  <SelectItem value="active" className="cursor-pointer">
                    Active Only
                  </SelectItem>
                  <SelectItem value="inactive" className="cursor-pointer">
                    Inactive Only
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <DataTable columns={columns} data={filteredBrands} />
          </CardContent>
        </Card>
      </div>

      <AddBrandDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSubmit={handleAddBrand}
      />

      <ViewBrandDialog
        brand={viewBrand}
        open={!!viewBrand}
        onOpenChange={(open) => !open && setViewBrand(null)}
      />

      <EditBrandDialog
        brand={editBrand}
        open={!!editBrand}
        onOpenChange={(open) => !open && setEditBrand(null)}
        onSubmit={handleEditBrand}
      />

      <DeleteConfirmDialog
        item={
          deleteBrand
            ? {
                _id: String(deleteBrand._id),
                title: deleteBrand.title,
                slug: deleteBrand.title
                  .toLowerCase()
                  .replace(/\s+/g, "-")
                  .replace(/[^a-z0-9\-]/g, ""),
                short_description: undefined,
                description: deleteBrand.description,
                image_url: deleteBrand.image,
                createdAt: deleteBrand.createdAt,
                updatedAt: deleteBrand.updatedAt,
              }
            : null
        }
        itemType="brand"
        open={!!deleteBrand}
        onOpenChange={(open) => !open && setDeleteBrand(null)}
        onConfirm={() => deleteBrand && handleDeleteBrand(deleteBrand._id)}
      />
    </div>
  );
}
