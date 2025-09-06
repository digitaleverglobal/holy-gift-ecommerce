"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { toast } from "sonner";
import { CirclePlus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createCancelReason,
  createCustomerTag,
  createOrderSource,
  createOrderTag,
  updateCancelReasonStatus,
  updateCustomerTagStatus,
  updateOrderSourceStatus,
  updateOrderTagStatus,
} from "../lib/api/orderSettingsClient";

interface SectionProps {
  title: string;
  data: any[];
  createItem: string;
  updateStatus: string;
  type: "customerTag" | "orderSource" | "orderTag" | "cancelReason";
}

export const GenericSection = ({
  title,
  data,
  createItem,
  updateStatus,
  type,
}: SectionProps) => {
  const [newNames, setNewNames] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusLoading, setStatusLoading] = useState<string | null>(null);
  const router = useRouter();

  const createFunctions = {
    createCustomerTag,
    createOrderSource,
    createOrderTag,
    createCancelReason,
  };

  const updateFunctions = {
    updateCustomerTagStatus,
    updateOrderSourceStatus,
    updateOrderTagStatus,
    updateCancelReasonStatus,
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNames.trim()) return;
    setSubmitting(true);
    try {
      const createFn =
        createFunctions[createItem as keyof typeof createFunctions];
      const response = await createFn({ name: newNames });
      if (response.success) {
        toast.success("Items added successfully.");
        setNewNames("");
        router.refresh();
      } else {
        throw new Error("Failed to add items");
      }
    } catch (err) {
      toast.error("An error occurred while adding items.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (item: any) => {
    const id = item._id || "";
    setStatusLoading(id);
    try {
      const updateFn =
        updateFunctions[updateStatus as keyof typeof updateFunctions];
      const response = await updateFn(id, { is_active: !item.is_active });
      if (response.success) {
        toast.success("Status updated successfully.");
        router.refresh();
      } else {
        throw new Error("Failed to update status");
      }
    } catch (err) {
      toast.error("An error occurred while updating status.");
    } finally {
      setStatusLoading(null);
    }
  };

  return (
    <Card className="bg-slate-50">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={handleAdd} className="flex gap-4">
          <Input
            placeholder="Enter names separated by comma, e.g., tag1,tag2"
            value={newNames}
            onChange={(e) => setNewNames(e.target.value)}
            disabled={submitting}
            className="bg-white"
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <div className="flex items-center gap-1">
                <CirclePlus />
                Add
              </div>
            )}
          </Button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-max table-auto text-left border border-slate-300 ">
            <thead className="rounded-t-md bg-gray-500 text-white">
              <tr className="border-b">
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item._id || ""} className="border-b">
                  <td className="px-4 py-2">{item.name}</td>
                  <td className="px-4 py-2">
                    <Badge variant={item.is_active ? "default" : "secondary"}>
                      {item.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2">
                    <Switch
                      checked={item.is_active}
                      onCheckedChange={() => handleToggle(item)}
                      disabled={statusLoading === (item._id || "")}
                      className="cursor-pointer"
                    />
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-2 text-center text-gray-500"
                  >
                    No items found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};
