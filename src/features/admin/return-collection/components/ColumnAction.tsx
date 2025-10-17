"use client";

import { Button } from "@/components/ui/button";
import { Trash2, Undo2 } from "lucide-react";
import React from "react";

interface ColumnActionProps {
  id: string;
  orderId: string;
  onDelete: (id: string, orderId: string) => void;
  onUndo: (id: string, orderId: string) => void;
  isDeleted: boolean;
}

const ColumnAction = ({
  id,
  orderId,
  onDelete,
  onUndo,
  isDeleted,
}: ColumnActionProps) => {
  return (
    <div className="flex items-center gap-2">
      {isDeleted ? (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onUndo(id, orderId)}
          className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950"
          title="Undo"
        >
          <Undo2 className="w-4 h-4" />
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(id, orderId)}
          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
};

export default ColumnAction;
