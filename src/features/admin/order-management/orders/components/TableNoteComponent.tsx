import React from "react";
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

const noteSchema = z.object({
  note: z.string().min(1, "Note is required"),
});

type NoteFormValues = z.infer<typeof noteSchema>;

const TableNoteComponent = ({ data }: { data: OrderDetailsProps }) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
  });

  const onSubmit = (values: NoteFormValues) => {
    // handle submit logic here
    reset();
  };

  return (
    <div className="flex items-center gap-2">
      <Dialog>
        <DialogTrigger>
          <Plus size={16} className="cursor-pointer" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Note</DialogTitle>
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
              />
              {errors.note && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.note.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <DialogTrigger asChild>
                <button type="button" className="px-4 py-2 rounded border mr-2">
                  Close
                </button>
              </DialogTrigger>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-primary text-white"
              >
                Submit
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {data?.status === "Pending" ? (
        <>
          <TableToolTip
            trigger={<ClipboardPenLine size={16} className="cursor-pointer" />}
            value="Order is still pending"
          />
        </>
      ) : (
        <></>
      )}
    </div>
  );
};

export default TableNoteComponent;
