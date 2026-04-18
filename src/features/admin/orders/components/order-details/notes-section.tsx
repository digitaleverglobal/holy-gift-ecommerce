"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { OrderDetails } from "../../types/order_details";
import { NoteModal } from "./modal/notes-modal";

interface NotesSectionsProps {
  orderDetails: OrderDetails;
  onUpdate: (field: string, value: any) => void;
}

export function NotesSections({ orderDetails, onUpdate }: NotesSectionsProps) {
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteType, setNoteType] = useState<"staff" | "customer">("staff");

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleAddNote = (type: "staff" | "customer") => {
    setNoteType(type);
    setShowNoteModal(true);
  };

  const handleDeleteNote = (type: "staff" | "customer", noteId: string) => {
    // Handle note deletion
    console.log(`Delete ${type} note:`, noteId);
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Staff Notes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">
              Staff Notes
            </CardTitle>
            <Button
              onClick={() => handleAddNote("staff")}
              size="sm"
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Note
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-12">SL</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>Added By</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="w-20">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orderDetails.staffNotes.map((note, index) => (
                    <TableRow key={note.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="max-w-[200px]">
                        <div className="truncate" title={note.note}>
                          {note.note}
                        </div>
                      </TableCell>
                      <TableCell>{note.addedBy}</TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {formatDate(note.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteNote("staff", note.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Customer Notes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">
              Customer Notes
            </CardTitle>
            <Button
              onClick={() => handleAddNote("customer")}
              size="sm"
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Note
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-12">SL</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>Added By</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="w-20">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orderDetails.customerNotes.map((note, index) => (
                    <TableRow key={note.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="max-w-[200px]">
                        <div className="truncate" title={note.note}>
                          {note.note}
                        </div>
                      </TableCell>
                      <TableCell>{note.addedBy}</TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {formatDate(note.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteNote("customer", note.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Note Modal */}
      {showNoteModal && (
        <NoteModal
          type={noteType}
          onClose={() => setShowNoteModal(false)}
          onSave={(data) => {
            // Handle note save
            console.log(`${noteType} note data:`, data);
            setShowNoteModal(false);
          }}
        />
      )}
    </>
  );
}
