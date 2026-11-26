"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquare,
  Plus,
  Trash2,
  User,
  Calendar,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { IOrderNoteDisplay } from "../types/order-details";
import { formatDate } from "../utils/orderDetailsUtil";
import { deleteOrderNote } from "../server/deleteNotes";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

interface ICustomerFeedbackSectionProps {
  orderId: string;
  feedback: IOrderNoteDisplay[];
  onAddFeedback: (comment: string) => void;
  onDeleteFeedback?: (feedbackId: string) => void;
}

export function CustomerFeedbackSection({
  orderId,
  feedback,
  onAddFeedback,
}: ICustomerFeedbackSectionProps) {
  const router = useRouter();
  const can = useCan();
  const canAdd = can(PERMISSIONS.ORDER.CUSTOMER_FEEDBACK_ADD);
  const canDelete = can(PERMISSIONS.ORDER.DELETE_NOTE);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isAddingFeedback, setIsAddingFeedback] = useState(false);
  const [newComment, setNewComment] = useState("");

  const handleAddFeedback = () => {
    if (!newComment.trim()) return;

    onAddFeedback(newComment.trim());
    setNewComment("");
    setIsAddingFeedback(false);
  };

  const handleDeleteFeedback = (feedbackId: string) => {
    deleteOrderNote(orderId, feedbackId)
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

  // Rating removed per request

  return (
    <Card>
      <CardHeader
        className="cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Customer Feedback ({feedback.length})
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
          {/* Add New Feedback Section */}
          {!canAdd ? null : isAddingFeedback ? (
            <div className="space-y-3 p-4 border border-dashed border-gray-300 rounded-lg">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Comment
                </label>
                <Textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Share your feedback about this order..."
                  rows={3}
                  className="resize-none"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleAddFeedback}
                  size="sm"
                  disabled={!newComment.trim()}
                >
                  Save Feedback
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddingFeedback(false);
                    setNewComment("");
                    // rating removed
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
              onClick={() => setIsAddingFeedback(true)}
              className="w-full border-dashed"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Customer Feedback
            </Button>
          )}

          {/* Feedback List */}
          {feedback.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No customer feedback yet</p>
              <p className="text-sm">Customer feedback will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {feedback.map((feedbackItem, index) => (
                <div
                  key={feedbackItem.id}
                  className={`p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-all duration-300 ease-in-out ${
                    isCollapsed
                      ? "transform translate-y-2 opacity-0"
                      : "transform translate-y-0 opacity-100"
                  }`}
                  style={{
                    transitionDelay: isCollapsed ? "0ms" : `${index * 50}ms`,
                  }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-green-100 text-green-800">
                        Customer
                      </Badge>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <User className="h-3 w-3" />
                        <span>{feedbackItem.addedBy.name}</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(feedbackItem.createdAt)}</span>
                      </div>
                    </div>

                    {canDelete && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDeleteFeedback(feedbackItem.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <p className="text-gray-900 whitespace-pre-wrap leading-relaxed">
                    {feedbackItem.content}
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
