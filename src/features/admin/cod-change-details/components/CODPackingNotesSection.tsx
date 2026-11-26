"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  Plus,
  Trash2,
  User,
  Calendar,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { IOrderNoteDisplay } from "../../order-details/types/order-details";
import { deleteOrderNote } from "../../order-details/server/deleteNotes";
import { formatDate } from "../../order-details/utils/orderDetailsUtil";

interface IPackingNotesSectionProps {
  orderId: string;
  notes: IOrderNoteDisplay[];
  onAddNote: (note: string) => void;
}

export function CODPackingNotesSection({
  orderId,
  notes,
  onAddNote,
}: IPackingNotesSectionProps) {
  const router = useRouter();
  const can = useCan();
  const canAdd = can(PERMISSIONS.ORDER.PACKING_NOTE_ADD);
  const canDelete = can(PERMISSIONS.ORDER.DELETE_NOTE);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNote, setNewNote] = useState("");

  const handleAddNote = () => {
    if (!newNote.trim()) return;

    onAddNote(newNote.trim());
    setNewNote("");
    setIsAddingNote(false);
  };

  const handleDeleteNote = (noteId: string) => {
    deleteOrderNote(orderId, noteId)
      .then((res) => {
        if (res.success) {
          toast.success("Note deleted successfully");
        } else {
          toast.error(`Error deleting note: ${res.error}`);
        }
      })
      .catch((err) => {
        toast.error(`Error deleting note: ${err.message}`);
      })
      .finally(() => {
        // Optionally, you could trigger a refresh or state update here
        // console.error("Error deleting note:", err);'
        router.refresh();
      });
  };

  return (
    <Card>
      <CardHeader
        className="cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Packing Notes ({notes.length})
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {isCollapsed ? "Click to expand" : "Click to collapse"}
            </Badge>
            <div className="transition-transform duration-200 ease-in-out">
              {isCollapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </div>
          </div>
        </CardTitle>
      </CardHeader>

      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isCollapsed ? "max-h-0 opacity-0" : "max-h-[2000px] opacity-100"
        }`}
      >
        <CardContent className="space-y-4 transition-all duration-300 ease-in-out">
          {/* Add New Note Section */}
          {!canAdd ? null : isAddingNote ? (
            <div className="space-y-3 p-4 border border-dashed border-gray-300 rounded-lg">
              <Textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a packing note for this order..."
                rows={3}
                className="resize-none"
              />
              <div className="flex gap-2">
                <Button
                  onClick={handleAddNote}
                  size="sm"
                  disabled={!newNote.trim()}
                >
                  Save Note
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddingNote(false);
                    setNewNote("");
                  }}
                  size="sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => setIsAddingNote(true)}
              className="w-full border-dashed"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Packing Note
            </Button>
          )}

          {/* Notes List */}
          {notes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No packing notes added yet</p>
              <p className="text-sm">
                Add packing instructions and special handling notes
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((note, index) => (
                <div
                  key={note.id}
                  className={`p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-all duration-300 ease-in-out ${
                    isCollapsed
                      ? "transform translate-y-2 opacity-0"
                      : "transform translate-y-0 opacity-100"
                  }`}
                  style={{
                    transitionDelay: isCollapsed ? "0ms" : `${index * 50}ms`,
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-orange-100 text-orange-800">
                        Packing
                      </Badge>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <User className="h-3 w-3" />
                        <span>{note.addedBy.name}</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(note.createdAt)}</span>
                      </div>
                    </div>

                    {canDelete && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDeleteNote(note.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <p className="text-gray-900 whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  );
}
