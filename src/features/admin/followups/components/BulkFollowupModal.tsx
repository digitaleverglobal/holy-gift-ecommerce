"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, Package, Calendar, Plus, Loader2 } from "lucide-react";
import { getProductVariants } from "@/features/admin/order-details/server/getProductVarient";
import { createBulkFollowups } from "../server/createBulkFollowups";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hook/useDebounce";

interface IProductVariant {
  _id: string;
  SKU: string;
  stock: number;
  product?: {
    _id: string;
    title: string;
  };
}

interface BulkFollowupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BulkFollowupModal({ isOpen, onClose }: BulkFollowupModalProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [variants, setVariants] = useState<IProductVariant[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVariant, setSelectedVariant] =
    useState<IProductVariant | null>(null);
  const [followupDate, setFollowupDate] = useState("");
  const [followupNote, setFollowupNote] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Load product variants
  const loadVariants = async (
    search: string = "",
    pageNum: number = 1,
    append: boolean = false
  ) => {
    setLoading(true);
    try {
      const result = await getProductVariants({
        search,
        page: pageNum,
        limit: 20,
      });

      if (result.success && result.data) {
        if (append) {
          setVariants((prev) => [...prev, ...result.data!]);
        } else {
          setVariants(result.data);
        }
        setHasMore(result.pagination?.hasNext || false);
      } else {
        console.error("Failed to load variants:", result.error);
      }
    } catch (error) {
      console.error("Error loading variants:", error);
    } finally {
      setLoading(false);
    }
  };

  // Load initial data and handle search
  useEffect(() => {
    if (isOpen) {
      setPage(1);
      loadVariants(debouncedSearchTerm, 1, false);
    }
  }, [isOpen, debouncedSearchTerm]);

  // Load more data for pagination
  const loadMore = () => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadVariants(debouncedSearchTerm, nextPage, true);
    }
  };

  // Handle variant selection
  const handleVariantSelect = (variant: IProductVariant) => {
    setSelectedVariant(variant);
  };

  // Handle create bulk follow-ups
  const handleCreateFollowups = async () => {
    if (!selectedVariant) {
      toast.error("Please select a product");
      return;
    }

    if (!followupDate) {
      toast.error("Please select a follow-up date");
      return;
    }

    setIsCreating(true);

    try {
      const result = await createBulkFollowups({
        product_variant_id: selectedVariant._id,
        schedule_date: followupDate,
        notes: followupNote.trim() || undefined,
      });

      if (result.success) {
        toast.success(
          `Successfully created ${result.data?.created_count} follow-ups`
        );
        handleClose();
        router.refresh();
      } else {
        toast.error(result.error || "Failed to create follow-ups");
      }
    } catch (error) {
      console.error("Error creating follow-ups:", error);
      toast.error("Failed to create follow-ups");
    } finally {
      setIsCreating(false);
    }
  };

  // Reset state when modal closes
  const handleClose = () => {
    setSelectedVariant(null);
    setFollowupDate("");
    setFollowupNote("");
    setSearchTerm("");
    setVariants([]);
    setPage(1);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-full md:max-w-6xl max-h-[95vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Create Bulk Follow-ups by Product
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 flex-1 min-h-0">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search products by name, SKU, or barcode..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Content */}
          <div className="flex gap-4 flex-1 min-h-0">
            {/* Product List */}
            <div className="flex-1 border rounded-lg">
              <div className="p-3 border-b bg-gray-50">
                <h3 className="font-medium text-sm">
                  Available Products ({variants.length})
                </h3>
              </div>

              <ScrollArea className="h-[400px]">
                <div className="p-2 space-y-2">
                  {loading && variants.length === 0 ? (
                    <div className="flex items-center justify-center p-8">
                      <div className="text-gray-500">Loading products...</div>
                    </div>
                  ) : variants.length === 0 ? (
                    <div className="flex items-center justify-center p-8">
                      <div className="text-gray-500">No products found</div>
                    </div>
                  ) : (
                    variants.map((variant) => (
                      <Card
                        key={variant._id}
                        className={`p-3 cursor-pointer transition-colors hover:bg-gray-50 ${
                          selectedVariant?._id === variant._id
                            ? "ring-2 ring-blue-500 bg-blue-50"
                            : ""
                        }`}
                        onClick={() => handleVariantSelect(variant)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {variant.product?.title || "Unknown Product"}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                SKU: {variant.SKU}
                              </Badge>
                              <Badge
                                variant={
                                  variant.stock > 0 ? "default" : "destructive"
                                }
                                className="text-xs"
                              >
                                Stock: {variant.stock}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}

                  {/* Load More Button */}
                  {hasMore && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={loadMore}
                      disabled={loading}
                    >
                      {loading ? "Loading..." : "Load More"}
                    </Button>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Follow-up Details */}
            <div className="w-96 border rounded-lg">
              <div className="p-3 border-b bg-gray-50">
                <h3 className="font-medium text-sm">Follow-up Details</h3>
              </div>

              <div className="p-4 space-y-4">
                {selectedVariant ? (
                  <>
                    {/* Selected Product Info */}
                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm font-medium text-blue-900 mb-1">
                        Selected Product
                      </p>
                      <p className="text-sm text-blue-700 truncate">
                        {selectedVariant.product?.title}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">
                        SKU: {selectedVariant.SKU}
                      </p>
                    </div>

                    {/* Follow-up Date */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="followup-date"
                        className="flex items-center gap-2"
                      >
                        <Calendar className="h-4 w-4" />
                        Follow-up Date
                      </Label>
                      <Input
                        id="followup-date"
                        type="date"
                        value={followupDate}
                        onChange={(e) => setFollowupDate(e.target.value)}
                        className="w-full"
                      />
                    </div>

                    {/* Follow-up Note */}
                    <div className="space-y-2">
                      <Label htmlFor="followup-note">
                        Follow-up Note (Optional)
                      </Label>
                      <Textarea
                        id="followup-note"
                        placeholder="Enter a note for all follow-ups..."
                        value={followupNote}
                        onChange={(e) => setFollowupNote(e.target.value)}
                        rows={4}
                        className="resize-none"
                      />
                    </div>

                    {/* Info Message */}
                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                      <p className="text-xs text-amber-800">
                        This will create follow-ups for all orders containing
                        this product variant. The system will automatically find
                        all matching orders and create individual follow-ups for
                        each customer.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    <div className="text-center">
                      <Package className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">Select a product to continue</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex bg-white items-center justify-end gap-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateFollowups}
              disabled={!selectedVariant || !followupDate || isCreating}
              className="flex items-center gap-2"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Create Follow-ups
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
