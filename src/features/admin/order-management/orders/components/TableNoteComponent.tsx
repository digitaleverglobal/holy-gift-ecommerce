import React, { useState } from "react";
import { OrderDetailsProps } from "../types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { ClipboardPenLine, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import TableToolTip from "./TableToolTip";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";

const noteSchema = z.object({
  note: z.string().min(1, "Note is required"),
});

type NoteFormValues = z.infer<typeof noteSchema>;

const TableNoteComponent = ({
  data,
}: {
  data: {
    note: string;
    id: string;
    url: string;
  };
}) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<NoteFormValues>({
    defaultValues: { note: data?.note || "" },
    resolver: zodResolver(noteSchema),
  });

  const onSubmit = async (values: NoteFormValues) => {
    try {
      setLoading(true);
      const response = await api.put(data?.url, {
        id: data?.id,
        note: values?.note,
      });
      toast.success(response.data?.data.message);
      router.refresh();
      reset();
    } catch (error: any) {
      console.error("Error transferring orders:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to transfer orders"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Dialog>
        <DialogTrigger>
          <Plus size={16} className="cursor-pointer" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Staff Note</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label htmlFor="note" className="block text-sm font-medium">
                Note*
              </label>
              <textarea
                id="note"
                {...register("note")}
                className="mt-1 block w-full border rounded p-2"
                rows={3}
                disabled={loading}
              />
              {errors.note && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.note.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="px-4 py-2 rounded border mr-2"
                  disabled={loading}
                >
                  Close
                </button>
              </DialogTrigger>
              <Button
                type="submit"
                disabled={loading}
                className={`px-4 py-2 rounded text-white ${
                  loading ? "bg-gray-400 cursor-not-allowed" : "bg-primary"
                }`}
              >
                {loading ? "Submitting..." : "Submit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {data?.note ? (
        <TableToolTip
          trigger={<ClipboardPenLine size={16} className="cursor-pointer" />}
          value={data?.note}
        />
      ) : null}
    </div>
  );
};

export default TableNoteComponent;
