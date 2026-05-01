import { ColumnDef } from "@tanstack/react-table";
import { ReturnCollectionItem } from "../types/returnCollection.types";
import { Badge } from "@/components/ui/badge";
import ColumnAction from "./ColumnAction";
import { getFullUrl } from "@/lib/uploadToCloud";
import { CourierHistoryDisplay } from "@/features/admin/order-management/orders/components/CourierHistoryDisplay";

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "pending":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    case "processing":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    case "delivered":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    case "returned":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    case "confirmed":
      return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  }
};

interface GetColumnsOptions {
  onDelete: (id: string, orderId: string) => void;
  onUndo: (id: string, orderId: string) => void;
  isDeleted: (id: string) => boolean;
}

export const getColumns = ({
  onDelete,
  onUndo,
  isDeleted,
}: GetColumnsOptions): ColumnDef<ReturnCollectionItem, any>[] => [
  {
    accessorKey: "orderItems",
    header: "Order Items",
    cell: ({ row }) => (
      <div className="flex flex-col gap-2 min-w-[250px]">
        <p className="text-xs text-muted-foreground">
          Invoice ID: {row.original.id}
        </p>
        {row.original.orderItems && row.original.orderItems.length > 0 ? (
          row.original.orderItems.map((item, index) => {
            // Get product title - handle both string and object cases
            const productTitle =
              typeof item.product_variant_id?.product_id === "object" &&
              item.product_variant_id.product_id !== null
                ? item.product_variant_id.product_id.title
                : null;

            return (
              <div
                key={item._id || index}
                className="flex items-start gap-2 p-2 bg-muted/50 rounded"
              >
                {item.product_variant_id?.image_url?.[0] && (
                  <img
                    src={getFullUrl(item.product_variant_id.image_url[0])}
                    alt={productTitle || item.product_variant_id.SKU}
                    className="w-10 h-10 object-cover rounded"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">
                    {productTitle || item.product_variant_id?.SKU || "N/A"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Qty: {item.quantity} × ৳{item.unit_price.toLocaleString()}
                  </p>
                  <p className="text-xs font-semibold">
                    ৳{item.grand_total.toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <span className="text-xs text-muted-foreground">No items</span>
        )}
      </div>
    ),
  },
  {
    accessorKey: "dateData",
    header: "Date Information",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1 min-w-[180px]">
        <div>
          <p className="text-xs font-medium">Created:</p>
          <p className="text-xs text-muted-foreground">
            {new Date(row.original.dateData.created_at).toLocaleString(
              "en-US",
              {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }
            )}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium">Updated:</p>
          <p className="text-xs text-muted-foreground">
            {new Date(row.original.dateData.updated_at).toLocaleString(
              "en-US",
              {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }
            )}
          </p>
        </div>
        <div>
          <Badge variant="secondary" className="text-xs">
            By: {row.original.dateData.last_updated_by}
          </Badge>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "orderInfo",
    header: "Customer Info",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1 min-w-[200px]">
        <span className="font-medium text-sm">
          {row.original.orderInfo.customerName}
        </span>
        <span className="text-xs text-muted-foreground">
          {row.original.orderInfo.phone}
        </span>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-sm font-semibold">
            ৳{row.original.orderInfo.amount.toLocaleString()}
          </span>
          <Badge
            variant="secondary"
            className={getStatusColor(row.original.orderInfo.status)}
          >
            {row.original.orderInfo.status}
          </Badge>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "staffNotes",
    header: "Staff Notes",
    cell: ({ row }) => {
      const notes = row.original.staffNotes;
      console.log("Staff Notes for order:", row.original.id, notes);

      return (
        <div className="flex flex-col gap-2 min-w-[280px] max-w-[350px]">
          {notes && notes.length > 0 ? (
            <>
              <div className="text-[10px] text-muted-foreground mb-1">
                Total: {notes.length} note{notes.length > 1 ? "s" : ""}
              </div>
              {notes.map((note, index) => (
                <div
                  key={note._id || note.id || index}
                  className="p-2 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/50 dark:to-indigo-950/50 border border-blue-200 dark:border-blue-800 rounded-md shadow-sm"
                >
                  <div className="space-y-2">
                    {/* Note Content */}
                    <p className="text-xs text-foreground leading-relaxed whitespace-pre-wrap break-words">
                      {note.content || "No content"}
                    </p>

                    {/* Note Metadata */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-blue-200/50 dark:border-blue-800/50">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(note.createdAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="flex items-center justify-center p-3 border border-dashed border-muted-foreground/30 rounded-md">
              <span className="text-xs text-muted-foreground italic">
                No staff notes available
              </span>
            </div>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "courierInfo",
    header: "Courier Information",
    cell: ({ row }) => {
      const courier = row.original.courierInfo;
      return (
        <div className="flex flex-col gap-2 min-w-[180px]">
          {courier.steadfast_invoice && (
            <div className="space-y-1">
              <Badge variant="outline" className="text-xs">
                Steadfast
              </Badge>
              <p className="text-xs font-mono">{courier.steadfast_invoice}</p>
              {courier.steadfast_status && (
                <Badge variant="secondary" className="text-xs">
                  {courier.steadfast_status}
                </Badge>
              )}
            </div>
          )}
          {courier.pathao_invoice && (
            <div className="space-y-1">
              <Badge variant="outline" className="text-xs">
                Pathao
              </Badge>
              <p className="text-xs font-mono">{courier.pathao_invoice}</p>
              {courier.pathao_status && (
                <Badge variant="secondary" className="text-xs">
                  {courier.pathao_status}
                </Badge>
              )}
            </div>
          )}
          {courier.redx_invoice && (
            <div className="space-y-1">
              <Badge variant="outline" className="text-xs">
                Redx
              </Badge>
              <p className="text-xs font-mono">{courier.redx_invoice}</p>
              {courier.redx_status && (
                <Badge variant="secondary" className="text-xs">
                  {courier.redx_status}
                </Badge>
              )}
            </div>
          )}
          {!courier.steadfast_invoice &&
            !courier.pathao_invoice &&
            !courier.redx_invoice && (
              <span className="text-xs text-muted-foreground italic">
                No courier info
              </span>
            )}
        </div>
      );
    },
  },
  {
    accessorKey: "courierHistory",
    header: "Courier History",
    cell: ({ row }) => {
      const phone = row.original.orderInfo.phone;
      return (
        <div className="flex flex-col gap-2 min-w-[200px]">
          <CourierHistoryDisplay phone={phone} />
        </div>
      );
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => (
      <ColumnAction
        id={row.original.id}
        orderId={row.original.orderId}
        onDelete={onDelete}
        onUndo={onUndo}
        isDeleted={isDeleted(row.original.id)}
      />
    ),
  },
];
