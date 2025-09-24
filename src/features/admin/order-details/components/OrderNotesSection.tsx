"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StickyNote, Plus, Edit, Trash2, User, Calendar } from "lucide-react";
import type { OrderNote } from "../types/order-details";

interface OrderNotesSectionProps {
  notes: OrderNote[];
  onAddNote: (note: string) => void;
}

export function OrderNotesSection({
  notes,
  onAddNote,
}: OrderNotesSectionProps) {
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const handleAddNote = () => {
    if (!newNote.trim()) return;

    onAddNote(newNote.trim());
    setNewNote("");
    setIsAddingNote(false);
  };

  const handleEditNote = (noteId: string) => {
    const note = notes.find((n) => n.id === noteId);
    if (note) {
      setEditingNoteId(noteId);
      setEditingText(note.note);
    }
  };

  const handleSaveEdit = () => {
    // In a real app, you'd call an onUpdateNote prop
    console.log("Update note:", editingNoteId, editingText);
    setEditingNoteId(null);
    setEditingText("");
  };

  const handleDeleteNote = (noteId: string) => {
    // In a real app, you'd call an onDeleteNote prop
    console.log("Delete note:", noteId);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getNoteTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "customer":
        return "bg-blue-100 text-blue-800";
      case "internal":
        return "bg-gray-100 text-gray-800";
      case "courier":
        return "bg-orange-100 text-orange-800";
      case "payment":
        return "bg-green-100 text-green-800";
      case "issue":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <StickyNote className="h-5 w-5" />
          Order Notes ({notes.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add New Note Section */}
        {isAddingNote ? (
          <div className="space-y-3 p-4 border border-dashed border-gray-300 rounded-lg">
            <Textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add a note about this order..."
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
            Add Note
          </Button>
        )}

        {/* Notes List */}
        {notes.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <StickyNote className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No notes added yet</p>
            <p className="text-sm">
              Add the first note to track order information
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notes.map((note) => (
              <div
                key={note.id}
                className="p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-gray-100 text-gray-800">Note</Badge>
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <User className="h-3 w-3" />
                      <span>{note.addedBy.name}</span>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDate(note.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleEditNote(note.id)}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => handleDeleteNote(note.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                {editingNoteId === note.id ? (
                  <div className="space-y-3">
                    <Textarea
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      rows={3}
                      className="resize-none"
                    />
                    <div className="flex gap-2">
                      <Button onClick={handleSaveEdit} size="sm">
                        Save Changes
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditingNoteId(null);
                          setEditingText("");
                        }}
                        size="sm"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-900 whitespace-pre-wrap leading-relaxed">
                    {note.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
