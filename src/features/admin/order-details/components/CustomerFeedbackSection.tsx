"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  MessageSquare,
  Plus,
  Edit,
  Trash2,
  User,
  Calendar,
  StarIcon,
} from "lucide-react";
import type { CustomerFeedback } from "../types/order-details";

interface CustomerFeedbackSectionProps {
  feedback: CustomerFeedback[];
  onAddFeedback: (feedback: { rating: number; comment: string }) => void;
}

export function CustomerFeedbackSection({
  feedback,
  onAddFeedback,
}: CustomerFeedbackSectionProps) {
  const [isAddingFeedback, setIsAddingFeedback] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [editingFeedbackId, setEditingFeedbackId] = useState<string | null>(
    null
  );
  const [editingComment, setEditingComment] = useState("");

  const handleAddFeedback = () => {
    if (!newComment.trim()) return;

    onAddFeedback({
      rating: newRating,
      comment: newComment.trim(),
    });

    setNewComment("");
    setNewRating(5);
    setIsAddingFeedback(false);
  };

  const handleEditFeedback = (feedbackId: string) => {
    const feedbackItem = feedback.find((f) => f.id === feedbackId);
    if (feedbackItem) {
      setEditingFeedbackId(feedbackId);
      setEditingComment(feedbackItem.comment);
    }
  };

  const handleSaveEdit = () => {
    // In a real app, you'd call an onUpdateFeedback prop
    console.log("Update feedback:", editingFeedbackId, editingComment);
    setEditingFeedbackId(null);
    setEditingComment("");
  };

  const handleDeleteFeedback = (feedbackId: string) => {
    // In a real app, you'd call an onDeleteFeedback prop
    console.log("Delete feedback:", feedbackId);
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

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return "text-green-500";
    if (rating >= 3) return "text-yellow-500";
    return "text-red-500";
  };

  const getRatingBadgeColor = (rating: number) => {
    if (rating >= 4) return "bg-green-100 text-green-800";
    if (rating >= 3) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const StarRating = ({
    rating,
    interactive = false,
    onRatingChange,
  }: {
    rating: number;
    interactive?: boolean;
    onRatingChange?: (rating: number) => void;
  }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => interactive && onRatingChange?.(star)}
            disabled={!interactive}
            className={`${
              interactive ? "cursor-pointer hover:scale-110" : "cursor-default"
            } transition-transform`}
          >
            <StarIcon
              className={`h-4 w-4 ${
                star <= rating
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  const averageRating =
    feedback.length > 0
      ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length
      : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Customer Feedback ({feedback.length})
          {feedback.length > 0 && (
            <div className="flex items-center gap-2 ml-auto">
              <StarRating rating={averageRating} />
              <Badge className={getRatingBadgeColor(averageRating)}>
                {averageRating.toFixed(1)} / 5
              </Badge>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add New Feedback Section */}
        {isAddingFeedback ? (
          <div className="space-y-3 p-4 border border-dashed border-gray-300 rounded-lg">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Rating
              </label>
              <StarRating
                rating={newRating}
                interactive
                onRatingChange={setNewRating}
              />
            </div>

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
                  setNewRating(5);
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
            {feedback.map((feedbackItem) => (
              <div
                key={feedbackItem.id}
                className="p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <StarRating rating={feedbackItem.rating} />
                      <Badge
                        className={getRatingBadgeColor(feedbackItem.rating)}
                      >
                        {feedbackItem.rating}/5
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDate(feedbackItem.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleEditFeedback(feedbackItem.id)}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => handleDeleteFeedback(feedbackItem.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                {editingFeedbackId === feedbackItem.id ? (
                  <div className="space-y-3">
                    <Textarea
                      value={editingComment}
                      onChange={(e) => setEditingComment(e.target.value)}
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
                          setEditingFeedbackId(null);
                          setEditingComment("");
                        }}
                        size="sm"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-900 whitespace-pre-wrap leading-relaxed">
                    {feedbackItem.comment}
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
