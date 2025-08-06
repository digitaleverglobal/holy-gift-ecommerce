"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Power,
  PowerOff,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import { useDeliveryPartnersStore } from "@/store/delivery-partners-store";
import { format } from "date-fns";
import { DeliveryPartner } from "../types/deliveryPartners.types";
import { toast } from "sonner";
import { ViewDeliveryPartnerDialog } from "./ViewDeliveryPartnerDialog";
import { EditDeliveryPartnerDialog } from "./EditDeliveryPartnerDialog";
import { DeleteConfirmDialog } from "../../incomes/income/components/DeleteConfirmDialog";

export function DeliveryPartnersDataTable() {
  const [viewPartner, setViewPartner] = useState<DeliveryPartner | null>(null);
  const [editPartner, setEditPartner] = useState<DeliveryPartner | null>(null);
  const [deletePartner, setDeletePartner] = useState<DeliveryPartner | null>(
    null
  );

  const { deliveryPartners, loading, deleteDeliveryPartner, updateStatus } =
    useDeliveryPartnersStore();

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const handleStatusToggle = async (partner: DeliveryPartner) => {
    try {
      await updateStatus(partner._id, !partner.is_active, partner.name);
      toast.success(
        `${partner.name} is now ${!partner.is_active ? "active" : "inactive"}`
      );
    } catch (error) {
      toast.error(
        `Failed to ${partner.is_active ? "deactivate" : "activate"} ${
          partner.name
        }`
      );
    }
  };

  const handleDelete = async () => {
    if (!deletePartner) return;

    try {
      await deleteDeliveryPartner(deletePartner._id);
      toast.success(`${deletePartner.name} deleted successfully`);
      // Reset delete partner state
      setDeletePartner(null);
    } catch (error) {
      toast.error(`Failed to delete ${deletePartner.name}`);
    }
  };

  const columns: ColumnDef<DeliveryPartner>[] = [
    {
      accessorKey: "name",
      header: "Partner",
      cell: ({ row }) => {
        const partner = row.original;
        return (
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={partner.icon || "/placeholder.svg"}
                alt={partner.name}
                className="object-cover object-left"
              />
              <AvatarFallback>
                {partner.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">{partner.name}</div>
              {/* <div
                className="text-sm text-muted-foreground cursor-pointer hover:text-primary"
                onClick={() => handleCopy(partner.name, "Partner name")}
              >
                Click to copy
              </div> */}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => {
        const description = row.getValue("description") as string;
        return (
          <div className="max-w-[300px]">
            <p className="truncate text-sm">{description}</p>
          </div>
        );
      },
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.getValue("is_active") as boolean;
        return (
          <Badge
            variant={isActive ? "default" : "secondary"}
            className="cursor-pointer"
          >
            {isActive ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: "Created",
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at") as string);
        return <div className="text-sm">{format(date, "MMM dd, yyyy")}</div>;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const partner = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => handleCopy(partner._id, "Partner ID")}
                className="cursor-pointer"
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy ID
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setViewPartner(partner)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setEditPartner(partner)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Partner
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleStatusToggle(partner)}
                className="cursor-pointer"
              >
                {partner.is_active ? (
                  <>
                    <PowerOff className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <Power className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeletePartner(partner)}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Partner
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <DataTable columns={columns} data={deliveryPartners} />

      {/* View Dialog */}
      <ViewDeliveryPartnerDialog
        partner={viewPartner}
        open={!!viewPartner}
        onOpenChange={(open) => !open && setViewPartner(null)}
      />

      {/* Edit Dialog */}
      <EditDeliveryPartnerDialog
        partner={editPartner}
        open={!!editPartner}
        onOpenChange={(open) => !open && setEditPartner(null)}
      />

      {/* Delete Confirmation */}
      <DeleteConfirmDialog
        item={deletePartner}
        itemType="delivery partner"
        open={!!deletePartner}
        onOpenChange={(open) => !open && setDeletePartner(null)}
        onConfirm={handleDelete}
        extraWarning="This will affect all orders using this delivery partner."
      />
    </>
  );
}
