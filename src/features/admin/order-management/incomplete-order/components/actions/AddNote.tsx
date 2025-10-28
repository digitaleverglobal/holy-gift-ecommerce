"use client"

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";

const noteSchema = z.object({
  note: z.string().min(1, "Note is required"),
});

type NoteFormValues = z.infer<typeof noteSchema>;

interface AddNoteProps {
  orderId: string;
  currentNote?: string;
  url?: string;
}

const AddNote = ({ orderId, currentNote = "", url = "/order-management/incomplete-order/notes" }: AddNoteProps) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<NoteFormValues>({
    defaultValues: { note: currentNote },
    resolver: zodResolver(noteSchema),
  });

  const onSubmit = async (values: NoteFormValues) => {
    try {
      setLoading(true);
      const response = await api.put(url, {
        id: orderId,
        note: values?.note,
      });
      toast.success(response.data?.data?.message || "Note added successfully");
      router.refresh();
      setOpen(false);
      reset();
    } catch (error: any) {
      console.error("Error adding note:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to add note"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant={'outline'} 
          className='w-full border-none justify-start p-2'
        >
          <FileText className="h-4 w-4 mr-2" />
          Add Note
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Staff Note</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="note" className="block text-sm font-medium mb-2">
              Note*
            </label>
            <textarea
              id="note"
              {...register("note")}
              className="mt-1 block w-full border rounded-md p-2 min-h-[100px] focus:ring-2 focus:ring-primary focus:border-transparent"
              rows={4}
              disabled={loading}
              placeholder="Enter your note here..."
            />
            {errors.note && (
              <p className="text-red-500 text-xs mt-1">
                {errors.note.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
                reset();
              }}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddNote;