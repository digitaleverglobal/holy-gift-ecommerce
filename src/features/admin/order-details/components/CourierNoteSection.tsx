"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Truck } from "lucide-react";

interface CourierNoteSectionProps {
  orderId: string;
  initialNote?: string;
  onNoteChange: (note: string) => void;
}

export function CourierNoteSection({
  orderId,
  initialNote = "",
  onNoteChange,
}: CourierNoteSectionProps) {
  const [note, setNote] = useState(initialNote);

  const handleNoteChange = (value: string) => {
    setNote(value);
    onNoteChange(value);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Truck className="h-5 w-5" />
          Courier Note
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Textarea
          value={note}
          onChange={(e) => handleNoteChange(e.target.value)}
          placeholder="Add a note for the courier (e.g., handling instructions, delivery preferences)..."
          rows={3}
          maxLength={500}
        />
        <p className="text-xs text-gray-500 mt-2">
          {initialNote
            ? "Showing the saved courier note. "
            : ""}
          This note is sent to the courier when you click "Send to Steadfast"
          or "Send to Pathao". Maximum 500 characters.
        </p>
      </CardContent>
    </Card>
  );
}
