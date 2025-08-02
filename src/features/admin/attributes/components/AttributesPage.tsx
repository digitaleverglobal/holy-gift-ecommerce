"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Search, Edit, Trash2, Eye, Tag } from "lucide-react";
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

// Mock data for attributes
const mockAttributes = [
  {
    _id: 1,
    attribute_name: "Color",
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z",
  },
  {
    _id: 2,
    attribute_name: "Size",
    created_at: "2024-01-14T09:15:00Z",
    updated_at: "2024-01-14T09:15:00Z",
  },
  {
    _id: 3,
    attribute_name: "Material",
    created_at: "2024-01-13T14:20:00Z",
    updated_at: "2024-01-13T14:20:00Z",
  },
  {
    _id: 4,
    attribute_name: "Brand",
    created_at: "2024-01-12T11:45:00Z",
    updated_at: "2024-01-12T11:45:00Z",
  },
];

// Mock data for attribute items
const mockAttributeItems = [
  {
    _id: 1,
    attribute_id: 1,
    item_name: "Red",
    created_at: "2024-01-15T10:35:00Z",
    updated_at: "2024-01-15T10:35:00Z",
  },
  {
    _id: 2,
    attribute_id: 1,
    item_name: "Blue",
    created_at: "2024-01-15T10:36:00Z",
    updated_at: "2024-01-15T10:36:00Z",
  },
  {
    _id: 3,
    attribute_id: 1,
    item_name: "Green",
    created_at: "2024-01-15T10:37:00Z",
    updated_at: "2024-01-15T10:37:00Z",
  },
  {
    _id: 4,
    attribute_id: 1,
    item_name: "Black",
    created_at: "2024-01-15T10:38:00Z",
    updated_at: "2024-01-15T10:38:00Z",
  },
  {
    _id: 5,
    attribute_id: 2,
    item_name: "Small",
    created_at: "2024-01-14T09:20:00Z",
    updated_at: "2024-01-14T09:20:00Z",
  },
  {
    _id: 6,
    attribute_id: 2,
    item_name: "Medium",
    created_at: "2024-01-14T09:21:00Z",
    updated_at: "2024-01-14T09:21:00Z",
  },
  {
    _id: 7,
    attribute_id: 2,
    item_name: "Large",
    created_at: "2024-01-14T09:22:00Z",
    updated_at: "2024-01-14T09:22:00Z",
  },
  {
    _id: 8,
    attribute_id: 2,
    item_name: "Extra Large",
    created_at: "2024-01-14T09:23:00Z",
    updated_at: "2024-01-14T09:23:00Z",
  },
  {
    _id: 9,
    attribute_id: 3,
    item_name: "Cotton",
    created_at: "2024-01-13T14:25:00Z",
    updated_at: "2024-01-13T14:25:00Z",
  },
  {
    _id: 10,
    attribute_id: 3,
    item_name: "Polyester",
    created_at: "2024-01-13T14:26:00Z",
    updated_at: "2024-01-13T14:26:00Z",
  },
  {
    _id: 11,
    attribute_id: 3,
    item_name: "Silk",
    created_at: "2024-01-13T14:27:00Z",
    updated_at: "2024-01-13T14:27:00Z",
  },
  {
    _id: 12,
    attribute_id: 4,
    item_name: "Nike",
    created_at: "2024-01-12T11:50:00Z",
    updated_at: "2024-01-12T11:50:00Z",
  },
  {
    _id: 13,
    attribute_id: 4,
    item_name: "Adidas",
    created_at: "2024-01-12T11:51:00Z",
    updated_at: "2024-01-12T11:51:00Z",
  },
];

type Attribute = (typeof mockAttributes)[0];
type AttributeItem = (typeof mockAttributeItems)[0];

export default function AttributesPage() {
  const [attributes, setAttributes] = useState<Attribute[]>(mockAttributes);
  const [attributeItems, setAttributeItems] =
    useState<AttributeItem[]>(mockAttributeItems);
  const [filteredAttributes, setFilteredAttributes] =
    useState<Attribute[]>(mockAttributes);
  const [searchTerm, setSearchTerm] = useState("");

  // Dialog states
  const [isAddAttributeDialogOpen, setIsAddAttributeDialogOpen] =
    useState(false);
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const [viewAttribute, setViewAttribute] = useState<Attribute | null>(null);
  const [editAttribute, setEditAttribute] = useState<Attribute | null>(null);
  const [editAttributeItem, setEditAttributeItem] =
    useState<AttributeItem | null>(null);
  const [deleteAttribute, setDeleteAttribute] = useState<Attribute | null>(
    null
  );
  const [deleteAttributeItem, setDeleteAttributeItem] =
    useState<AttributeItem | null>(null);

  // Filter attributes based on search term
  useEffect(() => {
    const filtered = attributes.filter((attr) =>
      attr.attribute_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredAttributes(filtered);
  }, [searchTerm, attributes]);

  // Get items for a specific attribute
  const getAttributeItems = (attributeId: number) => {
    return attributeItems.filter((item) => item.attribute_id === attributeId);
  };

  // Handle add attribute
  const handleAddAttribute = (newAttribute: any) => {
    const attribute = {
      _id: Math.max(...attributes.map((a) => a._id)) + 1,
      ...newAttribute,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setAttributes((prev) => [attribute, ...prev]);
    setIsAddAttributeDialogOpen(false);
    console.log("New attribute added:", attribute);
  };

  // Handle add attribute items
  const handleAddAttributeItems = (data: {
    attribute_id: number;
    items: string[];
  }) => {
    const newItems = data.items.map((itemName, index) => ({
      _id: Math.max(...attributeItems.map((i) => i._id)) + 1 + index,
      attribute_id: data.attribute_id,
      item_name: itemName.trim(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
    setAttributeItems((prev) => [...newItems, ...prev]);
    setIsAddItemDialogOpen(false);
    console.log("New attribute items added:", newItems);
  };

  // Handle edit attribute
  const handleEditAttribute = (updatedAttribute: any) => {
    setAttributes((prev) =>
      prev.map((attr) =>
        attr._id === updatedAttribute._id
          ? { ...updatedAttribute, updated_at: new Date().toISOString() }
          : attr
      )
    );
    setEditAttribute(null);
    console.log("Attribute updated:", updatedAttribute);
  };

  // Handle edit attribute item
  const handleEditAttributeItem = (updatedItem: any) => {
    setAttributeItems((prev) =>
      prev.map((item) =>
        item._id === updatedItem._id
          ? { ...updatedItem, updated_at: new Date().toISOString() }
          : item
      )
    );
    setEditAttributeItem(null);
    console.log("Attribute item updated:", updatedItem);
  };

  // Handle delete attribute
  const handleDeleteAttribute = (attributeId: number) => {
    setAttributes((prev) => prev.filter((attr) => attr._id !== attributeId));
    // Also delete all items for this attribute
    setAttributeItems((prev) =>
      prev.filter((item) => item.attribute_id !== attributeId)
    );
    setDeleteAttribute(null);
    console.log("Attribute deleted:", attributeId);
  };

  // Handle delete attribute item
  const handleDeleteAttributeItem = (itemId: number) => {
    setAttributeItems((prev) => prev.filter((item) => item._id !== itemId));
    setDeleteAttributeItem(null);
    console.log("Attribute item deleted:", itemId);
  };

  return (
    <div className="container mx-auto py-8 px-4 ">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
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

        {/* Search */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search attributes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>
          </CardHeader>
        </Card>

        {/* Attributes List */}
        <div className="grid gap-6">
          {filteredAttributes.map((attribute) => {
            const items = getAttributeItems(attribute._id);
            return (
              <Card key={attribute._id} className="overflow-hidden">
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
                          {items.length} item{items.length !== 1 ? "s" : ""} •
                          Created{" "}
                          {new Date(attribute.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="h-8 w-8 p-0 cursor-pointer"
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
                          onClick={() => setDeleteAttribute(attribute)}
                          className="text-destructive cursor-pointer"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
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
                      <Badge variant="secondary">{items.length} items</Badge>
                    </div>
                    {items.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {items.map((item) => (
                          <div key={item._id} className="group relative">
                            <Badge
                              variant="destructive"
                              className="pr-8 cursor-pointer hover:bg-black transition-colors"
                              onClick={() => setEditAttributeItem(item)}
                            >
                              {item.item_name}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="absolute -top-1 -right-1 h-5 w-5 p-0  group-hover:opacity-100 transition-opacity bg-destructive text-white  hover:bg-destructive/90 rounded-full"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteAttributeItem(item);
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

        {filteredAttributes.length === 0 && (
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
                <Button onClick={() => setIsAddAttributeDialogOpen(true)}>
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
          viewAttribute ? getAttributeItems(viewAttribute._id) : []
        }
        open={!!viewAttribute}
        onOpenChange={(open) => !open && setViewAttribute(null)}
      />

      <EditAttributeDialog
        attribute={editAttribute}
        open={!!editAttribute}
        onOpenChange={(open) => !open && setEditAttribute(null)}
        onSubmit={handleEditAttribute}
      />

      <EditAttributeItemDialog
        attributeItem={editAttributeItem}
        open={!!editAttributeItem}
        onOpenChange={(open) => !open && setEditAttributeItem(null)}
        onSubmit={handleEditAttributeItem}
      />

      <DeleteConfirmDialog
        item={deleteAttribute}
        itemType="attribute"
        open={!!deleteAttribute}
        onOpenChange={(open) => !open && setDeleteAttribute(null)}
        onConfirm={() =>
          deleteAttribute && handleDeleteAttribute(deleteAttribute._id)
        }
        extraWarning="This will also delete all items associated with this attribute."
      />

      <DeleteConfirmDialog
        item={deleteAttributeItem}
        itemType="attribute item"
        open={!!deleteAttributeItem}
        onOpenChange={(open) => !open && setDeleteAttributeItem(null)}
        onConfirm={() =>
          deleteAttributeItem &&
          handleDeleteAttributeItem(deleteAttributeItem._id)
        }
      />
    </div>
  );
}
