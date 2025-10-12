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
  Eye,
  Tag,
  Package,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { AddAttributeDialog } from "./AddAttributeDialog";
import { AddAttributeItemDialog } from "./AddAttributeItemDialog";
import { ViewAttributeDialog } from "./ViewAttributeDialog";
import { EditAttributeDialog } from "./EditAttributeDialog";
import { EditAttributeItemDialog } from "./EditAttributeItemDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { toast } from "sonner";
import {
  deleteAttribute,
  deleteAttributeItemById,
} from "../lib/api/attributeService";
import { useDebounce } from "@/hook/useDebounce";
import { Skeleton } from "@/components/ui/skeleton";
import { Attribute, AttributeItem } from "../types/attribute.types";
import { useRouter } from "next/navigation";
import { IUserSession, useHasPermission } from "@/hook/useHasPermission";

export default function AttributesPage({
  attributesData,
  attributeItemsData,
  user,
}: {
  attributesData: Attribute[];
  attributeItemsData: AttributeItem[];
  user: IUserSession;
}) {
  const [attributes, setAttributes] = useState<Attribute[]>(attributesData);
  const [attributeItems, setAttributeItems] =
    useState<AttributeItem[]>(attributeItemsData);
  const [filteredAttributes, setFilteredAttributes] =
    useState<Attribute[]>(attributesData);
  const [searchTerm, setSearchTerm] = useState("");
  const [attributesLoading, setAttributesLoading] = useState(false);

  // Dialog states
  const [isAddAttributeDialogOpen, setIsAddAttributeDialogOpen] =
    useState(false);
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const [viewAttribute, setViewAttribute] = useState<Attribute | null>(null);
  const [editAttribute, setEditAttribute] = useState<Attribute | null>(null);
  const [editAttributeItem, setEditAttributeItem] =
    useState<AttributeItem | null>(null);
  const [deleteAttributeItem, setDeleteAttributeItem] =
    useState<Attribute | null>(null);
  const [deleteAttributeItemItem, setDeleteAttributeItemItem] =
    useState<AttributeItem | null>(null);

  // Debounced search term
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const router = useRouter();

  // Initialize state with server-side data
  useEffect(() => {
    setAttributes(attributesData);
    setAttributeItems(attributeItemsData);
    setFilteredAttributes(attributesData);
  }, [attributesData, attributeItemsData]);

  // Filter attributes when search changes
  useEffect(() => {
    filterAttributes();
  }, [debouncedSearchTerm, attributes]);

  const filterAttributes = () => {
    if (!debouncedSearchTerm) {
      setFilteredAttributes(attributes);
    } else {
      const filtered = attributes.filter(
        (attr) =>
          typeof attr?.attribute_name === "string" &&
          attr.attribute_name
            .toLowerCase()
            .includes(debouncedSearchTerm.toLowerCase())
      );
      setFilteredAttributes(filtered);
    }
  };

  // Get items for a specific attribute
  const getAttributeItemsForAttribute = (attributeId: string) => {
    return attributeItems.filter((item) => item.attribute_id === attributeId);
  };

  // Handle add attribute
  const handleAddAttribute = async () => {
    router.refresh();
    setIsAddAttributeDialogOpen(false);
  };

  // Handle add attribute items
  const handleAddAttributeItems = async () => {
    router.refresh();
    setIsAddItemDialogOpen(false);
  };

  // Handle edit attribute
  const handleEditAttribute = async () => {
    router.refresh();
    setEditAttribute(null);
  };

  // Handle edit attribute item
  const handleEditAttributeItem = async () => {
    router.refresh();
    setEditAttributeItem(null);
  };

  // Handle delete attribute
  const handleDeleteAttribute = async (attributeId: string) => {
    try {
      await deleteAttribute(attributeId);
      router.refresh();
      setDeleteAttributeItem(null);
      toast.success("Attribute deleted successfully");
    } catch (error) {
      console.error("Error deleting attribute:", error);
      toast.error("Failed to delete attribute");
    }
  };

  // Handle delete attribute item
  const handleDeleteAttributeItemItem = async (itemId: string) => {
    try {
      await deleteAttributeItemById(itemId);
      router.refresh();
      setDeleteAttributeItemItem(null);
      toast.success("Attribute item deleted successfully");
    } catch (error) {
      console.error("Error deleting attribute item:", error);
      toast.error("Failed to delete attribute item");
    }
  };

  // Calculate stats
  const totalAttributes = attributes.length;
  const totalItems = attributeItems.length;
  const recentAttributes = attributes.filter((attr) => {
    const createdDate = new Date(attr.created_at || attr.createdAt || "");
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return createdDate >= weekAgo;
  }).length;

  return (
    <div className="container mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Product Attributes
            </h1>
            <p className="text-muted-foreground">
              Manage product attributes and their items to organize your product
              variations.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setIsAddItemDialogOpen(true)}
              variant="outline"
              className="cursor-pointer"
            >
              <Tag className="mr-2 h-4 w-4" />
              Add Items
            </Button>
            <Button
              onClick={() => setIsAddAttributeDialogOpen(true)}
              className="cursor-pointer"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Attribute
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Attributes
              </CardTitle>
              <Package className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {totalAttributes}
              </div>
              <p className="text-xs text-muted-foreground">
                All attribute types
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              <Tag className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {totalItems}
              </div>
              <p className="text-xs text-muted-foreground">
                All attribute items
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Recent Attributes
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                {recentAttributes}
              </div>
              <p className="text-xs text-muted-foreground">Added this week</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search attributes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm cursor-pointer"
              />
            </div>
          </CardHeader>
        </Card>

        {/* Attributes List */}
        <div className="grid gap-4 md:grid-cols-2">
          {attributesLoading
            ? Array.from({ length: 3 }).map((_, index) => (
                <Card key={index}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-lg" />
                        <div className="space-y-2">
                          <Skeleton className="h-5 w-32" />
                          <Skeleton className="h-4 w-24" />
                        </div>
                      </div>
                      <Skeleton className="h-8 w-8 rounded" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-6 w-16 rounded-full" />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <Skeleton key={i} className="h-6 w-16 rounded-full" />
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            : filteredAttributes.map((attribute) => {
                const items = getAttributeItemsForAttribute(attribute._id);
                return (
                  <Card
                    key={attribute._id}
                    className="overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/10 rounded-lg">
                            <Tag className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">
                              {attribute.attribute_name}
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">
                              {items.length} item{items.length !== 1 ? "s" : ""}
                              {attribute.variantUsageCount !== undefined &&
                                attribute.variantUsageCount > 0 && (
                                  <>
                                    {" "}
                                    • {attribute.variantUsageCount} variant
                                    {attribute.variantUsageCount !== 1
                                      ? "s"
                                      : ""}
                                  </>
                                )}
                              {" • Created "}
                              {new Date(
                                attribute.created_at ||
                                  attribute.createdAt ||
                                  ""
                              ).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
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
                              onClick={() => setViewAttribute(attribute)}
                              className="cursor-pointer"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setEditAttribute(attribute)}
                              className="cursor-pointer"
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Attribute
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => {
                                const itemCount = attribute.itemCount || 0;
                                const variantCount =
                                  attribute.variantUsageCount || 0;
                                const hasItems = itemCount > 0;
                                const hasVariants = variantCount > 0;

                                if (hasItems || hasVariants) {
                                  const messages = [];
                                  if (hasItems) {
                                    messages.push(
                                      `${itemCount} item${
                                        itemCount > 1 ? "s" : ""
                                      }`
                                    );
                                  }
                                  if (hasVariants) {
                                    messages.push(
                                      `${variantCount} variant${
                                        variantCount > 1 ? "s" : ""
                                      }`
                                    );
                                  }
                                  toast.error(
                                    `Cannot delete attribute. It is used in ${messages.join(
                                      " and "
                                    )}.`
                                  );
                                  return;
                                }
                                setDeleteAttributeItem(attribute);
                              }}
                              disabled={
                                !!(
                                  (attribute.itemCount &&
                                    attribute.itemCount > 0) ||
                                  (attribute.variantUsageCount &&
                                    attribute.variantUsageCount > 0)
                                )
                              }
                              className={`cursor-pointer ${
                                (attribute.itemCount &&
                                  attribute.itemCount > 0) ||
                                (attribute.variantUsageCount &&
                                  attribute.variantUsageCount > 0)
                                  ? "opacity-50 cursor-not-allowed"
                                  : "text-destructive"
                              }`}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                              {(attribute.itemCount &&
                                attribute.itemCount > 0) ||
                              (attribute.variantUsageCount &&
                                attribute.variantUsageCount > 0) ? (
                                <span className="ml-auto text-xs text-muted-foreground">
                                  (in use)
                                </span>
                              ) : null}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-medium text-muted-foreground">
                            Attribute Items
                          </h4>
                          <Badge variant="secondary">
                            {items.length} items
                          </Badge>
                        </div>
                        {items.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {items.map((item) => (
                              <div key={item._id} className="group relative">
                                <Badge
                                  variant="outline"
                                  className="pr-8 cursor-pointer transition-colors bg-amber-100 hover:bg-slate-800 hover:text-white"
                                  onClick={() => setEditAttributeItem(item)}
                                >
                                  {item.item_name}
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="absolute -top-1 -right-1 h-5 w-5 p-0 group-hover:opacity-100 transition-opacity bg-destructive text-white hover:bg-destructive/90 rounded-full hover:text-white cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteAttributeItemItem(item);
                                  }}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground italic">
                            No items added yet
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
        </div>

        {filteredAttributes.length === 0 && !attributesLoading && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Tag className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                No attributes found
              </h3>
              <p className="text-muted-foreground text-center mb-4">
                {searchTerm
                  ? "No attributes match your search criteria."
                  : "Get started by creating your first attribute."}
              </p>
              {!searchTerm && (
                <Button
                  onClick={() => setIsAddAttributeDialogOpen(true)}
                  className="cursor-pointer"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Attribute
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialogs */}
      <AddAttributeDialog
        open={isAddAttributeDialogOpen}
        onOpenChange={setIsAddAttributeDialogOpen}
        onSubmit={handleAddAttribute}
      />
      <AddAttributeItemDialog
        open={isAddItemDialogOpen}
        onOpenChange={setIsAddItemDialogOpen}
        onSubmit={handleAddAttributeItems}
        attributes={attributes}
      />
      <ViewAttributeDialog
        attribute={viewAttribute}
        attributeItems={
          viewAttribute ? getAttributeItemsForAttribute(viewAttribute._id) : []
        }
        open={!!viewAttribute}
        onOpenChange={(open) => !open && setViewAttribute(null)}
      />
      <EditAttributeDialog
        attribute={editAttribute}
        open={!!editAttribute}
        onOpenChange={(open) => !open && setEditAttribute(null)}
        onSubmit={handleEditAttribute} // Fixed: Changed from handleAddAttribute to handleEditAttribute
      />
      <EditAttributeItemDialog
        attributeItem={editAttributeItem}
        open={!!editAttributeItem}
        onOpenChange={(open) => !open && setEditAttributeItem(null)}
        onSubmit={handleEditAttributeItem}
      />
      <DeleteConfirmDialog
        item={deleteAttributeItem}
        itemType="attribute"
        open={!!deleteAttributeItem}
        onOpenChange={(open) => !open && setDeleteAttributeItem(null)}
        onConfirm={() =>
          deleteAttributeItem && handleDeleteAttribute(deleteAttributeItem._id)
        }
        extraWarning="This will also delete all items associated with this attribute."
      />
      <DeleteConfirmDialog
        item={deleteAttributeItemItem}
        itemType="attribute item"
        open={!!deleteAttributeItemItem}
        onOpenChange={(open) => !open && setDeleteAttributeItemItem(null)}
        onConfirm={() =>
          deleteAttributeItemItem &&
          handleDeleteAttributeItemItem(deleteAttributeItemItem._id)
        }
      />
    </div>
  );
}
