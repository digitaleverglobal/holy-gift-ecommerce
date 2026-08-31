"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Phone,
  Mail,
  MapPin,
  User,
  Package,
  StickyNote,
  MessageSquare,
  Tag,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Cake,
  Ban,
  FileText,
  Send,
} from "lucide-react";
import { format } from "date-fns";
import { getFollowupDetails } from "../server/getFollowupDetails";
import { toast } from "sonner";
import { getFullUrl } from "@/lib/uploadToCloud";

interface FollowupDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  followupId: string | null;
}

interface FollowupDetailData {
  _id: string;
  customer: {
    _id: string;
    name: string;
    phone: string;
    email?: string;
    date_of_birth?: string;
    status: string;
    address?: string;
  };
  phone: string;
  schedule_date: string;
  delivered_at?: string;
  status: "negative" | "done" | "listed";
  assigned_to?: {
    _id: string;
    name: string;
    email?: string;
  };
  assigned_at?: string;
  tag?: {
    _id: string;
    name: string;
    color?: string;
  };
  notes?: Array<{
    text: string;
    added_by: { name: string; email?: string };
    added_at: string;
  }>;
  customer_notes?: Array<{
    text: string;
    added_by: { name: string; email?: string };
    added_at: string;
  }>;
  order_items?: Array<{
    _id: string;
    quantity: number;
    unit_price: number;
    product_variant_id?: {
      product_id?: {
        title: string;
        images?: string[];
        SKU?: string;
      };
    };
  }>;
  order_id?: {
    _id: string;
    order_number?: string;
    total_amount?: number;
    status?: string;
  };
  sms_status?: "sent" | "pending" | "failed";
  sms_sent_at?: string;
  is_birthday_followup?: boolean;
  birthday_alert_sent?: boolean;
  birthday_alert_date?: string;
  skip_followup?: boolean;
  skip_reason?: string;
  skip_date?: string;
  skip_created_by?: {
    _id: string;
    name: string;
  };
  created_at: string;
  updated_at: string;
  activity_log?: Array<{
    action: string;
    performed_by: string;
    timestamp: string;
  }>;
}

const STATUS_COLORS = {
  listed: "bg-blue-100 text-blue-700 border-blue-200",
  negative: "bg-red-100 text-red-700 border-red-200",
  done: "bg-green-100 text-green-700 border-green-200",
};

const STATUS_ICONS = {
  listed: Clock,
  negative: XCircle,
  done: CheckCircle,
};

const SMS_STATUS_COLORS = {
  sent: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  failed: "bg-red-100 text-red-700",
};

export function FollowupDetailsModal({
  isOpen,
  onClose,
  followupId,
}: FollowupDetailsModalProps) {
  const [details, setDetails] = useState<FollowupDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && followupId) {
      fetchDetails();
    } else {
      setDetails(null);
      setError(null);
    }
  }, [isOpen, followupId]);

  const fetchDetails = async () => {
    if (!followupId) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await getFollowupDetails(followupId);

      if (result.success) {
        setDetails(result.data as FollowupDetailData);
      } else {
        setError(result.error || "Failed to fetch details");
        toast.error(result.error || "Failed to fetch follow-up details");
      }
    } catch (err) {
      console.error("Error fetching details:", err);
      setError("Network error occurred");
      toast.error("Failed to fetch follow-up details");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Follow-up Details
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-pulse text-2xl mb-2">⏳</div>
              <p className="text-sm text-gray-600">Loading details...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center text-red-600">
              <AlertCircle className="h-12 w-12 mx-auto mb-2" />
              <p>{error}</p>
            </div>
          </div>
        ) : details ? (
          <div className="space-y-6">
            {/* Status Badges Row */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={STATUS_COLORS[details.status]}
              >
                {React.createElement(STATUS_ICONS[details.status], {
                  className: "h-3 w-3 mr-1",
                })}
                {details.status.charAt(0).toUpperCase() +
                  details.status.slice(1)}
              </Badge>

              {details.sms_status && (
                <Badge
                  variant="outline"
                  className={SMS_STATUS_COLORS[details.sms_status]}
                >
                  <Send className="h-3 w-3 mr-1" />
                  SMS: {details.sms_status.charAt(0).toUpperCase() +
                    details.sms_status.slice(1)}
                </Badge>
              )}

              {details.is_birthday_followup && (
                <Badge className="bg-purple-100 text-purple-700 border-purple-200">
                  <Cake className="h-3 w-3 mr-1" />
                  Birthday Follow-up
                </Badge>
              )}

              {details.skip_followup && (
                <Badge className="bg-gray-100 text-gray-700 border-gray-200">
                  <Ban className="h-3 w-3 mr-1" />
                  Skipped
                </Badge>
              )}

              {details.tag && (
                <Badge
                  variant="secondary"
                  style={{
                    backgroundColor: details.tag.color || "#6366f1",
                    color: "white",
                  }}
                >
                  <Tag className="h-3 w-3 mr-1" />
                  {details.tag.name}
                </Badge>
              )}
            </div>

            {/* Tabs for different sections */}
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="customer">Customer</TabsTrigger>
                <TabsTrigger value="order">Order Info</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {/* Schedule Date */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="h-4 w-4" />
                      Schedule Date
                    </div>
                    <p className="font-medium">
                      {format(
                        new Date(details.schedule_date),
                        "MMM dd, yyyy"
                      )}
                    </p>
                  </div>

                  {/* Delivered At */}
                  {details.delivered_at && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Package className="h-4 w-4" />
                        Delivered At
                      </div>
                      <p className="font-medium">
                        {format(
                          new Date(details.delivered_at),
                          "MMM dd, yyyy"
                        )}
                      </p>
                    </div>
                  )}

                  {/* Assigned To */}
                  {details.assigned_to && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <User className="h-4 w-4" />
                        Assigned To
                      </div>
                      <p className="font-medium">
                        {details.assigned_to.name}
                        {details.assigned_to.email &&
                          ` (${details.assigned_to.email})`}
                      </p>
                      {details.assigned_at && (
                        <p className="text-xs text-gray-500">
                          Since{" "}
                          {format(
                            new Date(details.assigned_at),
                            "MMM dd, yyyy"
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Created At */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      Created At
                    </div>
                    <p className="font-medium">
                      {format(
                        new Date(details.created_at),
                        "MMM dd, yyyy 'at' hh:mm a"
                      )}
                    </p>
                  </div>

                  {/* Updated At */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      Updated At
                    </div>
                    <p className="font-medium">
                      {format(
                        new Date(details.updated_at),
                        "MMM dd, yyyy 'at' hh:mm a"
                      )}
                    </p>
                  </div>

                  {/* SMS Sent At */}
                  {details.sms_sent_at && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Send className="h-4 w-4" />
                        SMS Sent At
                      </div>
                      <p className="font-medium">
                        {format(
                          new Date(details.sms_sent_at),
                          "MMM dd, yyyy 'at' hh:mm a"
                        )}
                      </p>
                    </div>
                  )}
                </div>

                {/* Birthday Info */}
                {details.is_birthday_followup && (
                  <div className="p-3 bg-purple-50 rounded-md border border-purple-200">
                    <div className="flex items-center gap-2 text-purple-800 font-medium mb-1">
                      <Cake className="h-4 w-4" />
                      Birthday Follow-up
                    </div>
                    {details.birthday_alert_date && (
                      <p className="text-sm text-purple-700">
                        Alert scheduled for{" "}
                        {format(
                          new Date(details.birthday_alert_date),
                          "MMM dd, yyyy"
                        )}
                      </p>
                    )}
                    {details.birthday_alert_sent && (
                      <Badge className="mt-2 bg-purple-100 text-purple-700">
                        Alert Sent
                      </Badge>
                    )}
                  </div>
                )}

                {/* Skip Info */}
                {details.skip_followup && (
                  <div className="p-3 bg-gray-100 rounded-md border border-gray-300">
                    <div className="flex items-center gap-2 text-gray-800 font-medium mb-2">
                      <Ban className="h-4 w-4" />
                      Skipped Follow-up
                    </div>
                    {details.skip_date && (
                      <p className="text-sm text-gray-600 mb-1">
                        Skipped on{" "}
                        {format(
                          new Date(details.skip_date),
                          "MMM dd, yyyy 'at' hh:mm a"
                        )}
                      </p>
                    )}
                    {details.skip_created_by && (
                      <p className="text-sm text-gray-600 mb-1">
                        By {details.skip_created_by.name}
                      </p>
                    )}
                    {details.skip_reason && (
                      <div className="mt-2 p-2 bg-white rounded text-sm">
                        <span className="font-medium">Reason:</span>{" "}
                        {details.skip_reason}
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* Customer Tab */}
              <TabsContent value="customer" className="space-y-4">
                <div className="space-y-3">
                  {/* Customer Name */}
                  <div className="flex items-start gap-3">
                    <User className="h-5 w-5 text-gray-500 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-gray-600">Customer Name</p>
                      <p className="font-medium">{details.customer.name}</p>
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-gray-500 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-gray-600">Phone Number</p>
                      <p className="font-medium">{details.phone}</p>
                    </div>
                  </div>

                  {/* Email */}
                  {details.customer.email && (
                    <div className="flex items-start gap-3">
                      <Mail className="h-5 w-5 text-gray-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm text-gray-600">Email</p>
                        <p className="font-medium">{details.customer.email}</p>
                      </div>
                    </div>
                  )}

                  {/* Date of Birth */}
                  {details.customer.date_of_birth && (
                    <div className="flex items-start gap-3">
                      <Cake className="h-5 w-5 text-purple-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm text-gray-600">Date of Birth</p>
                        <p className="font-medium">
                          {format(
                            new Date(details.customer.date_of_birth),
                            "MMM dd, yyyy"
                          )}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Address */}
                  {details.customer.address && (
                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-gray-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm text-gray-600">Address</p>
                        <p className="font-medium text-sm">
                          {details.customer.address}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Customer Status */}
                  <div className="flex items-start gap-3">
                    <Badge variant="outline">
                      {details.customer.status.charAt(0).toUpperCase() +
                        details.customer.status.slice(1)}
                    </Badge>
                  </div>
                </div>
              </TabsContent>

              {/* Order Info Tab */}
              <TabsContent value="order" className="space-y-4">
                {/* Order Reference */}
                {details.order_id ? (
                  <div className="p-4 bg-gray-50 rounded-md border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium">Order Information</h4>
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="h-8"
                      >
                        <a
                          href={`/admin/order-management/${details.order_id._id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View Order
                        </a>
                      </Button>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Order Number:</span>
                        <span className="font-medium">
                          {details.order_id.order_number || "N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Amount:</span>
                        <span className="font-medium">
                          ৳{details.order_id.total_amount?.toLocaleString() ||
                            "N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Status:</span>
                        <Badge variant="secondary" className="text-xs">
                          {details.order_id.status || "N/A"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">
                    No order associated with this follow-up
                  </p>
                )}

                {/* Order Items */}
                {details.order_items && details.order_items.length > 0 ? (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Order Items</h4>
                    <div className="space-y-2">
                      {details.order_items.map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center gap-3 p-2 bg-white rounded border border-gray-200"
                        >
                          {item.product_variant_id?.product_id?.images?.[0] && (
                            <img
                              src={
                                getFullUrl(
                                  item.product_variant_id.product_id.images[0]
                                ) || "/placeholder.jpg"
                              }
                              alt={
                                item.product_variant_id.product_id.title ||
                                "Product"
                              }
                              className="w-12 h-12 object-cover rounded"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {item.product_variant_id?.product_id?.title ||
                                "Unknown Product"}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-600">
                              <span>Qty: {item.quantity}</span>
                              <span>×</span>
                              <span>
                                ৳{item.unit_price?.toLocaleString() || "N/A"}
                              </span>
                            </div>
                          </div>
                          <div className="text-sm font-medium">
                            ৳
                            {((item.unit_price || 0) * item.quantity).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">
                    No items in this follow-up
                  </p>
                )}
              </TabsContent>

              {/* Notes Tab */}
              <TabsContent value="notes" className="space-y-4">
                {/* Internal Notes */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <StickyNote className="h-4 w-4" />
                    Internal Notes
                  </div>
                  {details.notes && details.notes.length > 0 ? (
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {details.notes.map((note, index) => (
                        <div
                          key={index}
                          className="p-3 bg-gray-50 rounded-md border border-gray-200"
                        >
                          <p className="text-sm text-gray-700">{note.text}</p>
                          <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                            <span>
                              {format(
                                new Date(note.added_at),
                                "MMM dd, yyyy 'at' hh:mm a"
                              )}
                            </span>
                            {note.added_by && (
                              <>
                                <span>•</span>
                                <span>By: {note.added_by.name}</span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">
                      No internal notes
                    </p>
                  )}
                </div>

                {/* Customer Notes */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <MessageSquare className="h-4 w-4" />
                    Customer Notes
                  </div>
                  {details.customer_notes &&
                  details.customer_notes.length > 0 ? (
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {details.customer_notes.map((note, index) => (
                        <div
                          key={index}
                          className="p-3 bg-blue-50 rounded-md border border-blue-200"
                        >
                          <p className="text-sm text-gray-700">{note.text}</p>
                          <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                            <span>
                              {format(
                                new Date(note.added_at),
                                "MMM dd, yyyy 'at' hh:mm a"
                              )}
                            </span>
                            {note.added_by && (
                              <>
                                <span>•</span>
                                <span>By: {note.added_by.name}</span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">
                      No customer notes
                    </p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        ) : null}

        {/* Action Buttons */}
        {!isLoading && !error && details && (
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Add React import
import React from "react";
