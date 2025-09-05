"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { use, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
interface SectionProps<T> {
  title: string;
  fetchData: Promise<{ success: boolean; data: T[] }>;
  createItem: (data: {
    name: string;
  }) => Promise<{ success: boolean; data: T }>;
  updateStatus: (
    id: string,
    data: { is_active: boolean }
  ) => Promise<{ success: boolean; data: T }>;
  getId: (item: T) => string;
  getName: (item: T) => string;
  getActive: (item: T) => boolean;
}

export const GenericSection = <
  T extends { _id?: string; name: string; is_active: boolean }
>({
  title,
  fetchData,
  createItem,
  updateStatus,
  getId,
  getName,
  getActive,
}: SectionProps<T>) => {
  const [newNames, setNewNames] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusLoading, setStatusLoading] = useState<string | null>(null);
  const response = use(fetchData);
  const data = response.success ? response.data : [];
  const router = useRouter();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNames.trim()) return;
    setSubmitting(true);
    try {
      const response = await createItem({ name: newNames });
      if (response.success) {
        toast.success("Items added successfully.");
        setNewNames("");
        // await loadData();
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

  const handleToggle = async (item: T) => {
    const id = getId(item);
    setStatusLoading(id);
    try {
      const response = await updateStatus(id, { is_active: !getActive(item) });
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
    <Card>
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
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
          </Button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-max table-auto text-left">
            <thead>
              <tr className="border-b">
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={getId(item)} className="border-b">
                  <td className="px-4 py-2">{getName(item)}</td>
                  <td className="px-4 py-2">
                    <Badge variant={getActive(item) ? "default" : "secondary"}>
                      {getActive(item) ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2">
                    <Switch
                      checked={getActive(item)}
                      onCheckedChange={() => handleToggle(item)}
                      disabled={statusLoading === getId(item)}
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
