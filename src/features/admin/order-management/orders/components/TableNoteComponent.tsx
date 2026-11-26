import React, { useState, useEffect, useCallback, useRef } from "react";

// Global cache for notes to prevent duplicate API calls across components
const notesCache = new Map<string, { notes: Note[], timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MessageSquare } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { format } from "date-fns";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const noteSchema = z.object({
  note: z.string().min(1, "Note is required"),
});

type NoteFormValues = z.infer<typeof noteSchema>;

interface Note {
  _id: string;
  content: string;
  created_by: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface TableNoteComponentProps {
  fresh?: boolean;
  data: {
    note: string;
    id: string;
    url: string;
    note_type?: string;
  };
  notes?: Note[] | null; // Pre-fetched notes from parent
}

const TableNoteComponent = ({ data, notes: prefetchedNotes, fresh = false }: TableNoteComponentProps) => {
  const router = useRouter();
  const can = useCan();
  const canAddNote = can(PERMISSIONS.ORDER.STAFF_NOTE_ADD);
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const hasFetchedRef = useRef(false); // Track if we've already fetched for this ID

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<NoteFormValues>({
    defaultValues: { note: "" },
    resolver: zodResolver(noteSchema),
  });

  // Fetch notes when component mounts or ID changes - BUT ONLY ONCE per ID
  // Skip if notes were prefetched from parent
  useEffect(() => {
    if (data?.id && !hasFetchedRef.current && !prefetchedNotes) {
      fetchNotes();
      hasFetchedRef.current = true;
    }
    // Reset fetch flag when ID changes
    return () => {
      hasFetchedRef.current = false;
    };
  }, [data?.id, prefetchedNotes]);

  // Initialize state with prefetched notes if available
  useEffect(() => {
    if (prefetchedNotes) {
      setNotes(prefetchedNotes);
    }
  }, [prefetchedNotes]);

  const fetchNotes = useCallback(async () => {
    if (!data?.id) return;

    const cacheKey = `${data.id}-${data.note_type || "staff_note"}`;
    const now = Date.now();

    // Check cache first
    const cached = notesCache.get(cacheKey);
    if (!fresh && cached && (now - cached.timestamp) < CACHE_DURATION) {
      setNotes(cached.notes);
      return;
    }

    try {
      setNotesLoading(true);
      const response = await api.get(
        `${data.url}?orderId=${data.id}&noteType=${data.note_type || "staff_note"}`
      );
      // API response structure: { success: true, data: { data: notes } }
      // So we need to access response.data.data.data
      const notesData = response.data?.data?.data;
      const finalNotes = Array.isArray(notesData) ? notesData : [];

      // Update cache
      if (!fresh) notesCache.set(cacheKey, {
        notes: finalNotes,
        timestamp: now,
      });

      setNotes(finalNotes);
    } catch (error: any) {
      console.error("Error fetching notes:", error);
      setNotes([]); // Ensure notes is always an array
    } finally {
      setNotesLoading(false);
    }
  }, [data?.id, data?.url, data?.note_type, fresh]);

  const onSubmit = async (values: NoteFormValues) => {
    try {
      setLoading(true);
      const response = await api.put(data?.url, {
        id: data?.id,
        note: values?.note,
        note_type: data?.note_type || "staff_note",
      });
      toast.success(response.data?.data.message);
      reset();
      // Fetch updated notes list
      await fetchNotes();
      router.refresh();
    } catch (error: any) {
      console.error("Error adding note:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to add note"
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy hh:mma");
    } catch {
      return dateString;
    }
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Handle dialog open/close - re-fetch when opening
  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (open && data?.id) {
      // Re-fetch fresh notes when dialog opens
      fetchNotes();
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className="relative cursor-pointer inline-flex items-center gap-1"
                onClick={() => setIsDialogOpen(true)}
              >
                <MessageSquare size={16} />
                {notes.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="absolute -top-2 -right-2 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-primary text-white"
                  >
                    {notes.length > 9 ? "9+" : notes.length}
                  </Badge>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              {notes.length > 0 && (
                <div className="space-y-1">
                  <p className="font-medium text-xs">Latest Note:</p>
                  <p className="text-xs whitespace-pre-wrap">{notes[0].content}</p>
                  <p className="text-xs text-black">
                    {formatDateTime(notes[0].createdAt)}
                  </p>
                </div>
              )}
              {notes.length === 0 && <p className="text-xs">No notes yet</p>}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Staff Notes</DialogTitle>
          </DialogHeader>

          {/* Notes List */}
          <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[300px] border rounded-md p-4 space-y-3">
            {notesLoading ? (
              <div className="text-center text-sm text-muted-foreground py-8">
                Loading notes...
              </div>
            ) : notes.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground py-8">
                No notes yet. Add your first note below.
              </div>
            ) : (
              notes.map((note) => (
                <div
                  key={note._id}
                  className="bg-muted/50 rounded-lg p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium">
                        {getInitials(note.created_by?.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">
                          {note.created_by?.name || "Unknown User"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {note.created_by?.email}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(note.createdAt)}
                    </div>
                  </div>
                  <div className="text-sm whitespace-pre-wrap break-words">
                    {note.content}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add Note Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
            {canAddNote && (
            <div>
              <label htmlFor="note" className="block text-sm font-medium">
                Add New Note*
              </label>
              <textarea
                id="note"
                {...register("note")}
                className="mt-1 block w-full border rounded p-2"
                rows={3}
                disabled={loading}
                placeholder="Type your note here..."
              />
              {errors.note && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.note.message}
                </p>
              )}
            </div>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={loading}
              >
                Close
              </Button>
              {canAddNote && (
                <Button type="submit" disabled={loading}>
                  {loading ? "Adding..." : "Add Note"}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default React.memo(TableNoteComponent, (prevProps, nextProps) => {
  // Only re-render if ID or note_type changes
  return prevProps.data.id === nextProps.data.id &&
         prevProps.data.note === nextProps.data.note &&
         prevProps.data.note_type === nextProps.data.note_type;
});
