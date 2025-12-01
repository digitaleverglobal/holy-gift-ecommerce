"use client";

import React, { useState, useCallback, useTransition, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  LogOut,
  Loader2,
  Wallet,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CartItemType,
  PaginationInfo,
  ProductVariant,
} from "../types/pos.types";
import { Cart } from "./Cart";
import { ProductGrid } from "./ProductGrid";
import { POSSessionStart } from "./POSSessionStart";
import { OrderModal } from "./OrderModal";
import { ReturnModal } from "./ReturnModal";
import { POSCurrentReportModal } from "./POSCurrentReportModal";
import { AllSessionsModal } from "./AllSessionsModal";
import { closePOSSession, POSSession } from "../lib/api/posSessionService";
import { IInvoiceSettings } from "../../invoice/types/invoice.types";

interface POSInterfaceProps {
  variants: ProductVariant[];
  pagination: PaginationInfo;
  activeSession: POSSession | null;
  invoiceSettings: IInvoiceSettings;
}

export function POSInterface({
  variants,
  pagination,
  activeSession,
  invoiceSettings,
}: POSInterfaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // POS Session State
  const [showSessionStart, setShowSessionStart] = useState(false);

  // Cart and Product State
  const [cartItems, setCartItems] = useState<CartItemType[]>([]);
  const [barcodeSearch, setBarcodeSearch] = useState("");
  const [loadedVariants, setLoadedVariants] =
    useState<ProductVariant[]>(variants);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreProducts, setHasMoreProducts] = useState(
    pagination.totalPages > pagination.page
  );
  const [currentPage, setCurrentPage] = useState(pagination.page);

  // Modal State
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showCloseSessionModal, setShowCloseSessionModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // Session close state
  const [isClosingSession, setIsClosingSession] = useState(false);
  const [closingCash, setClosingCash] = useState("");
  const [closeNotes, setCloseNotes] = useState("");

  // Get current search from URL
  const currentSearch = searchParams?.get("search") || "";

  // Update loaded variants when variants prop changes (for new search/filter)
  useEffect(() => {
    // Filter out raw-material products
    const filteredVariants = variants.filter((variant) => {
      // Check if product_id is populated and has type field
      if (
        variant.product_id &&
        typeof variant.product_id === "object" &&
        "type" in variant.product_id
      ) {
        return variant.product_id.type !== "raw-material";
      }
      return true; // Keep if product_id is not populated or doesn't have type
    });

    setLoadedVariants(filteredVariants);
    setHasMoreProducts(pagination.totalPages > pagination.page);
    setCurrentPage(pagination.page);
  }, [variants, pagination]);

  const generateCartId = () => {
    return `cart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  // Handle session start success
  const handleSessionStarted = (session: POSSession) => {
    // setActiveSession(session);
    setShowSessionStart(false);
    toast.success("POS session started successfully!");
  };

  // Update URL with new search params
  const updateQuery = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams?.toString());
      if (!value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      // Reset to page 1 when searching
      if (key === "search") {
        params.delete("page");
      }

      startTransition(() => {
        router.push(`?${params.toString()}`, { scroll: false });
      });
    },
    [searchParams, router]
  );

  const handleSearch = useCallback(
    (query: string) => {
      updateQuery("search", query || null);
    },
    [updateQuery]
  );

  const handlePageChange = useCallback(
    (page: number) => {
      updateQuery("page", page.toString());
    },
    [updateQuery]
  );

  const addToCart = useCallback(
    (variant: ProductVariant) => {
      try {
        // Check if item already exists in cart
        const existingItemIndex = cartItems.findIndex(
          (item) => item.variant._id === variant._id
        );

        if (existingItemIndex >= 0) {
          // Update quantity of existing item
          const updatedItems = [...cartItems];
          updatedItems[existingItemIndex].quantity += 1;
          setCartItems(updatedItems);
          toast.success("Item quantity updated in cart");
        } else {
          // Add new item to cart
          const newItem: CartItemType = {
            id: generateCartId(),
            variant,
            quantity: 1,
            discount: 0,
            subtotal: variant.special_price || variant.regular_price,
          };
          setCartItems((prev) => [...prev, newItem]);
          toast.success("Item added to cart");
        }
      } catch (error) {
        console.error("Error adding item to cart:", error);
        toast.error("Failed to add item to cart");
      }
    },
    [cartItems]
  );

  const updateQuantity = useCallback((id: string, quantity: number) => {
    try {
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item
        )
      );
    } catch (error) {
      console.error("Error updating quantity:", error);
      toast.error("Failed to update quantity");
    }
  }, []);

  const updateDiscount = useCallback((id: string, discount: number) => {
    try {
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, discount: Math.min(100, Math.max(0, discount)) }
            : item
        )
      );
    } catch (error) {
      console.error("Error updating discount:", error);
      toast.error("Failed to update discount");
    }
  }, []);

  const removeFromCart = useCallback((id: string) => {
    try {
      setCartItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Item removed from cart");
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Failed to remove item");
    }
  }, []);

  const clearCart = useCallback(() => {
    try {
      setCartItems([]);
      toast.success("Cart cleared");
    } catch (error) {
      console.error("Error clearing cart:", error);
      toast.error("Failed to clear cart");
    }
  }, []);

  const handleOrderNow = useCallback(() => {
    try {
      if (cartItems.length === 0) {
        toast.error("Cart is empty");
        return;
      }

      if (!activeSession) {
        toast.error("No active POS session. Please start a session first.");
        return;
      }

      setShowOrderModal(true);
    } catch (error) {
      console.error("Error opening order modal:", error);
      toast.error("Failed to open order modal");
    }
  }, [cartItems, activeSession]);

  // Handle successful order completion
  const handleOrderSuccess = () => {
    setCartItems([]);
    setShowOrderModal(false);
    toast.success("Order processed successfully!");
  };

  // Handle view report
  const handleViewReport = () => {
    if (!activeSession) {
      toast.error("No active POS session");
      return;
    }
    setShowReportModal(true);
  };

  // Handle session close
  const handleCloseSession = async () => {
    if (!activeSession) return;

    if (!closingCash.trim()) {
      toast.error("Please enter closing cash amount");
      return;
    }

    const closingCashAmount = parseFloat(closingCash);
    if (isNaN(closingCashAmount) || closingCashAmount < 0) {
      toast.error("Please enter a valid closing cash amount");
      return;
    }

    setIsClosingSession(true);
    try {
      const response = await closePOSSession(activeSession._id, {
        closing_cash: Math.round(closingCashAmount), // Convert to cents
        notes: closeNotes.trim() || undefined,
      });

      if (response.success) {
        toast.success("POS session closed successfully!");
        // setActiveSession(null);
        setShowCloseSessionModal(false);
        setClosingCash("");
        setCloseNotes("");
        setCartItems([]); // Clear cart when session closes
        setShowSessionStart(true); // Show session start for next session
      }
    } catch (error: any) {
      console.error("Error closing session:", error);
      toast.error(error.message || "Failed to close POS session");
    } finally {
      setIsClosingSession(false);
    }
  };

  // Load more products
  const loadMoreProducts = async () => {
    if (isLoadingMore || !hasMoreProducts) return;

    setIsLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      const response = await fetch(
        `/api/admin/pos/products?page=${nextPage}&limit=10&search=${currentSearch}`
      );

      if (!response.ok) {
        throw new Error("Failed to load more products");
      }

      const data = await response.json();

      if (data.success && data.data.variants) {
        // Filter out raw-material products
        const filteredVariants = data.data.variants.filter((variant: any) => {
          // Check if product_id is populated and has type field
          if (
            variant.product_id &&
            typeof variant.product_id === "object" &&
            "type" in variant.product_id
          ) {
            return variant.product_id.type !== "raw-material";
          }
          return true; // Keep if product_id is not populated or doesn't have type
        });

        setLoadedVariants((prev) => [...prev, ...filteredVariants]);
        setCurrentPage(nextPage);
        setHasMoreProducts(data.data.pagination.totalPages > nextPage);
      }
    } catch (error) {
      console.error("Error loading more products:", error);
      toast.error("Failed to load more products");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const renderPagination = () => {
    const { page, totalPages } = pagination;

    if (totalPages <= 1) return null;

    const maxVisiblePages = 5;
    let startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    const pages = Array.from(
      { length: endPage - startPage + 1 },
      (_, i) => startPage + i
    );

    return (
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          Showing {(page - 1) * pagination.limit + 1} to{" "}
          {Math.min(page * pagination.limit, pagination.total)} of{" "}
          {pagination.total} results
        </div>

        <div className="flex items-center space-x-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page - 1)}
            disabled={page === 1 || isPending}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {pages.map((pageNum) => (
            <Button
              key={pageNum}
              variant={pageNum === page ? "default" : "outline"}
              size="sm"
              onClick={() => handlePageChange(pageNum)}
              disabled={isPending}
              className={
                pageNum === page ? "bg-emerald-600 hover:bg-emerald-700" : ""
              }
            >
              {pageNum}
            </Button>
          ))}

          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page + 1)}
            disabled={page === totalPages || isPending}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  };

  // Show session start component when no active session
  if (!activeSession || showSessionStart) {
    return (
      <>
        <POSSessionStart onSessionStarted={handleSessionStarted} />
      </>
    );
  }

  // Show full POS interface when session is active
  return (
    <>
      <div className="h-screen flex flex-col">
        {/* Session Status Header */}
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Badge variant="default" className="bg-emerald-600">
                Session Active
              </Badge>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Wallet className="h-4 w-4" />
                <span>
                  Opening Cash: ৳{activeSession.opening_cash.toFixed(2)}
                </span>
              </div>
              <div className="text-sm text-gray-600">
                Started:{" "}
                {new Date(activeSession.start_time).toLocaleTimeString()}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  router.push("/admin/pos/sessions");
                }}
                className="flex items-center gap-2"
              >
                🖥️ Show All Sessions
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowReturnModal(true)}
                className="flex items-center gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Returns
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setShowCloseSessionModal(true)}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Close Session
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex gap-4 mt-3 max-h-[calc(100vh-6rem)]">
          {/* Left Panel - Cart */}
          <div className="w-2/4 min-w-[400px] h-full ">
            <Cart
              items={cartItems}
              onUpdateQuantity={updateQuantity}
              onUpdateDiscount={updateDiscount}
              onRemove={removeFromCart}
              onOrderNow={handleOrderNow}
              onClearCart={clearCart}
              barcodeSearch={barcodeSearch}
              onBarcodeSearchChange={setBarcodeSearch}
              onViewReport={handleViewReport}
            />
          </div>

          {/* Right Panel - Products */}
          <div className="flex-1 flex flex-col h-full overflow-y-scroll">
            <Card className="flex-1 flex flex-col bg-amber-100">
              <CardHeader>
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                  <CardTitle>Products</CardTitle>

                  {/* Search and Filters */}
                  <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search by product name"
                        defaultValue={currentSearch}
                        onChange={(e) => {
                          const value = e.target.value;
                          // Debounce search
                          const timeoutId = setTimeout(() => {
                            handleSearch(value);
                          }, 300);

                          return () => clearTimeout(timeoutId);
                        }}
                        className="pl-10 w-full sm:w-64 bg-white"
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col">
                <div className="flex-1 overflow-y-auto mb-4">
                  <ProductGrid
                    variants={loadedVariants}
                    onAddToCart={addToCart}
                    loading={isPending}
                  />

                  {/* Load More Button */}
                  {hasMoreProducts && (
                    <div className="flex justify-center mt-4 pb-4">
                      <Button
                        onClick={loadMoreProducts}
                        disabled={isLoadingMore}
                        variant="outline"
                        size="sm"
                        className="w-full max-w-xs"
                      >
                        {isLoadingMore ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          "Load More Products"
                        )}
                      </Button>
                    </div>
                  )}
                </div>

                {/* Pagination Info */}
                <div className="border-t pt-4 text-center">
                  <p className="text-sm text-gray-600">
                    Showing {loadedVariants.length} of {pagination.total}{" "}
                    products
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Modals - Only shown when session is active */}

      {activeSession && (
        <OrderModal
          isOpen={showOrderModal}
          onClose={() => setShowOrderModal(false)}
          cartItems={cartItems}
          posSessionId={activeSession._id}
          onOrderCreated={handleOrderSuccess}
          invoiceSettings={invoiceSettings}
        />
      )}

      <ReturnModal
        isOpen={showReturnModal}
        onClose={() => setShowReturnModal(false)}
      />

      <POSCurrentReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        activeSession={activeSession}
        onSessionClosed={() => {
          // setActiveSession(null);
          setShowReportModal(false);
          setCartItems([]);
          setShowSessionStart(true);
        }}
      />

      {/* Close Session Modal */}
      <Dialog
        open={showCloseSessionModal}
        onOpenChange={setShowCloseSessionModal}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold flex items-center gap-2">
              <LogOut className="h-5 w-5" />
              Close POS Session
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {activeSession && (
              <div className="bg-gray-50 p-3 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Opening Cash:</span>
                  <span className="font-medium">
                    ৳{activeSession.opening_cash.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Session Started:</span>
                  <span className="font-medium">
                    {new Date(activeSession.start_time).toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="closing-cash" className="text-sm font-medium">
                Closing Cash Amount *
              </label>
              <Input
                id="closing-cash"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={closingCash}
                onChange={(e) => setClosingCash(e.target.value)}
                disabled={isClosingSession}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="close-notes" className="text-sm font-medium">
                Notes (Optional)
              </label>
              <Textarea
                id="close-notes"
                placeholder="Any notes about the session..."
                value={closeNotes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setCloseNotes(e.target.value)
                }
                disabled={isClosingSession}
                rows={3}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowCloseSessionModal(false)}
                className="flex-1"
                disabled={isClosingSession}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleCloseSession}
                className="flex-1"
                disabled={isClosingSession || !closingCash.trim()}
              >
                {isClosingSession ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="mr-2 h-4 w-4" />
                )}
                {isClosingSession ? "Closing..." : "Close Session"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
