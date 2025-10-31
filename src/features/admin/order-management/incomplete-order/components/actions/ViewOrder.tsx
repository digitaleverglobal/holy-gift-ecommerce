"use client"

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Eye, Package, User, MapPin, Phone, Calendar, DollarSign, Clock, FileText } from 'lucide-react'
import React from 'react'
import { IIncompleteOrderDoc } from '../../utils/interface'
import { IAdmin } from '@/features/admin/admins/types/admin.types';
import { formatDistanceToNow } from 'date-fns';
  const formatDate = (date: string | Date) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return new Date(date).toLocaleDateString();
    }
  };
interface ViewOrderProps {
  order: IIncompleteOrderDoc
}

const ViewOrder = ({ order }: ViewOrderProps) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant={'outline'} className='w-full border-none justify-start p-2'>
          <Eye className="h-4 w-4 mr-2" />
          View Order
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Order Details</DialogTitle>
          <DialogDescription>
            Complete information about this order
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Customer Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <User className="h-5 w-5" />
              Customer Information
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm text-gray-600">Name</p>
                  <p className="font-medium">{order.customer?.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Phone</p>
                  <p className="font-medium">{order.phone}</p>
                </div>
                {order.customer?.email && (
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium">{order.customer.email}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Address Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Delivery Address
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm">{order.customer?.address || 'No address provided'}</p>
              {order.customer?.district && (
                <p className="text-sm text-gray-600 mt-1">District: {order.customer.district}</p>
              )}
            </div>
          </div>

          {/* Order Items */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Items
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-medium">
                    {order.product_variant_id?.product_id?.title || 'Product'}
                  </p>
                  <p className="text-sm text-gray-600">
                    Quantity: {order.quantity}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    {order.product_variant_id?.product_id?.special_price ||
                      order.product_variant_id?.product_id?.regular_price || 0} Tk
                  </p>
                </div>
              </div>
              <div className="border-t pt-2 flex justify-between">
                <p className="font-semibold">Total Amount:</p>
                <p className="font-semibold text-lg">
                  {(order.product_variant_id?.product_id?.special_price ||
                    order.product_variant_id?.product_id?.regular_price || 0) * (order.quantity || 1)} Tk
                </p>
              </div>
            </div>
          </div>

          {/* Order Status & Details */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Order Status
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                    order.status === 'confirm' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {order.status}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Order Source</p>
                  <p className="font-medium">{order.order_source || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Created At</p>
                  <p className="font-medium">
                    {new Date(order.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Last Updated</p>
                  <p className="font-medium">
                    {new Date(order.updatedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                {order.assign_to && (
                  <div>
                    <p className="text-sm text-gray-600">Assigned To</p>
                    <p className="font-medium">{order.assign_to.name}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Duplicate Warning */}
          {(order.duplicate_ip || order.duplicate_phone) && (
            <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
              <p className="text-red-800 font-medium">⚠️ Duplicate Order Warning</p>
              <p className="text-sm text-red-600 mt-1">
                {order.duplicate_ip && order.duplicate_phone
                  ? 'This order has duplicate IP and phone number'
                  : order.duplicate_ip
                  ? 'This order has duplicate IP address'
                  : 'This order has duplicate phone number'}
              </p>
            </div>
          )}

          {/* Notes */}
          <div className="flex-1 overflow-y-auto space-y-4 max-h-96">
                    {order?.notes &&  order?.notes.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No notes yet</p>
                        <p className="text-sm">Add the first note below</p>
                      </div>
                    ) : (
                      <TooltipProvider>
                        {order?.notes && order?.notes.map((note) => {
                          const admin = note?.created_by as IAdmin;
                          const userName = admin?.name || "Unknown User";
                          const userEmail = admin?.email;
                          
                          return (
                            <div
                              key={note._id.toString()}
                              className="p-4 border rounded-lg bg-muted/50"
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center space-x-2">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  {userEmail ? (
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <span className="font-medium text-sm cursor-help underline decoration-dotted underline-offset-2">
                                          {userName}
                                        </span>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>{userEmail}</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  ) : (
                                    <span className="font-medium text-sm">
                                      {userName}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {formatDate(note.createdAt)}
                                </div>
                              </div>
                              <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                            </div>
                          );
                        })}
                      </TooltipProvider>
                    )}
                  </div>
          {/* {order.notes && (
            <div className="space-y-3">
              <h3 className="font-semibold text-lg">Notes</h3>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm">{order.notes}</p>
              </div>
            </div>
          )} */}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ViewOrder