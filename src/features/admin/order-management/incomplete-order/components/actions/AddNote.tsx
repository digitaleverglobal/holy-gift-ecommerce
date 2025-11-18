"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { FileText, Clock, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { IIncompleteOrderNote } from "@/features/admin/orders/schema/IncompleteORderNoteSchema";
import { IAdmin } from "@/features/admin/admins/types/admin.types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const noteSchema = z.object({
  note: z.string().min(1, "Note is required"),
});

type NoteFormValues = z.infer<typeof noteSchema>;

interface AddNoteProps {
  orderId: string;
  notes?: IIncompleteOrderNote[];
  url?: string;
}

const AddNote = ({
  orderId,
  notes: initialNotes = [],
  url = "/order-management/incomplete-order/notes",
}: AddNoteProps) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
  });

  const onSubmit = async (values: NoteFormValues) => {
    try {
      setLoading(true);
      const response = await api.put(url, {
        id: orderId,
        note: values.note,
      });
      router.refresh();
      toast.success(response.data?.data?.message || "Note added successfully");
      reset();
    } catch (error: any) {
      console.error("Error adding note:", error);
      toast.error(error.response?.data?.error?.message || "Failed to add note");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string | Date) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return new Date(date).toLocaleDateString();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={"outline"}
          className="w-full border-none justify-start p-2"
        >
          <FileText className="h-4 w-4 mr-2" />
          {/* Notes ({initialNotes.length}) */}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Order Notes</DialogTitle>
        </DialogHeader>

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto space-y-4 max-h-96">
          {fetching ? (
            <div className="text-center py-4">Loading notes...</div>
          ) : initialNotes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No notes yet</p>
              <p className="text-sm">Add the first note below</p>
            </div>
          ) : (
            <TooltipProvider>
              {initialNotes.map((note) => {
                const admin = note?.created_by as IAdmin;
                const userName = admin?.name || "Unknown User";
                const userEmail = admin?.email;

                return (
                  <div
                    key={note._id.toString()}
                    className="p-4 border rounded-lg bg-muted/50"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        {userEmail ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="font-medium text-sm cursor-help underline decoration-dotted underline-offset-2">
                                {userName}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{userEmail}</p>
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="font-medium text-sm">
                            {userName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDate(note.createdAt)}
                      </div>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">
                      {note.content}
                    </p>
                  </div>
                );
              })}
            </TooltipProvider>
          )}
        </div>
        <StrictUserPermissionsWrapper
          permission={PERMISSIONS.INCOMPLETE_ORDER.INCOMPLETE_CREATE_NOTE}
        >
          {" "}
          {/* Add Note Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4 border-t pt-4"
          >
            <div>
              <label htmlFor="note" className="block text-sm font-medium mb-2">
                Add New Note*
              </label>
              <textarea
                id="note"
                {...register("note")}
                className="mt-1 block w-full border rounded-md p-2 min-h-[80px] focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                rows={3}
                disabled={loading}
                placeholder="Enter your note here..."
              />
              {errors.note && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.note.message}
                </p>
              )}
            </div>
            <DialogFooter className="flex space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  reset();
                }}
                disabled={loading}
              >
                Close
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Adding Note..." : "Add Note"}
              </Button>
            </DialogFooter>
          </form>
        </StrictUserPermissionsWrapper>
      </DialogContent>
    </Dialog>
  );
};

export default AddNote;
