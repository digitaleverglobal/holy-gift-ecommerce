"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle, Loader2, Truck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getPathaoAccounts,
  sendToPathao,
} from "@/features/admin/order-details/actions/sendToPathao";

interface SelectableOrder {
  _id: string;
  invoice_id?: string;
  order_status: string;
}

interface SendResult {
  orderId: string;
  invoiceId: string;
  success: boolean;
  message: string;
}

type PathaoAccount = Awaited<
  ReturnType<typeof getPathaoAccounts>
>["data"]["accounts"][number];

/**
 * Bulk "Send to Pathao" for the confirmed-orders table. Orders are sent one by
 * one through the single-order endpoint, so each one gets the same checks
 * (confirmed, not already sent, send lock) and progress survives any number of
 * server instances. Renders nothing when no Pathao account is active.
 */
export function PathaoBulkSend({
  selectedOrders,
  onFinished,
}: {
  selectedOrders: SelectableOrder[];
  onFinished: () => void;
}) {
  const [accounts, setAccounts] = useState<PathaoAccount[]>([]);
  const [accountId, setAccountId] = useState("");
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<SendResult[]>([]);
  const [queue, setQueue] = useState<SelectableOrder[]>([]);
  const stopRequested = useRef(false);

  useEffect(() => {
    getPathaoAccounts().then((response) => {
      const list = response?.data?.accounts || [];
      setAccounts(list);
      if (list.length > 0) setAccountId((current) => current || list[0].id);
    });
  }, []);

  if (accounts.length === 0) return null;

  const eligible = selectedOrders.filter(
    (order) =>
      order.order_status === "confirmed" &&
      !(order as any).steadfast_consignment_id &&
      !(order as any).pathao_consignment_id,
  );

  const start = () => {
    if (eligible.length === 0) {
      toast.error("Select confirmed orders that are not yet sent to a courier.");
      return;
    }
    setQueue(eligible);
    setResults([]);
    setOpen(true);
  };

  const run = async () => {
    setRunning(true);
    stopRequested.current = false;
    for (const order of queue) {
      if (stopRequested.current) break;
      const result = await sendToPathao(order._id, { account_id: accountId });
      setResults((prev) => [
        ...prev,
        {
          orderId: order._id,
          invoiceId: order.invoice_id || order._id,
          success: result.success,
          message: result.success
            ? `Consignment ${result.data?.consignment_id ?? ""}`.trim()
            : result.message,
        },
      ]);
    }
    setRunning(false);
  };

  const close = () => {
    if (running) {
      stopRequested.current = true;
      return;
    }
    setOpen(false);
    if (results.length > 0) onFinished();
  };

  const succeeded = results.filter((r) => r.success).length;
  const failed = results.length - succeeded;
  const finished = !running && results.length > 0;

  return (
    <div>
      <h5 className="text-md mt-5 text-[#333333] font-semibold mb-2">
        Send to Pathao
      </h5>
      {accounts.length > 1 && (
        <div className="space-y-1 mb-2 max-w-xs">
          <Label htmlFor="pathao-bulk-account" className="text-sm">
            Pathao account
          </Label>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger id="pathao-bulk-account">
              <SelectValue placeholder="Select an account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.account_name}
                  {account.sandbox ? " (sandbox)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <Button
        onClick={start}
        disabled={eligible.length === 0 || !accountId}
        className="bg-gradient-to-b from-red-400 to-red-700 mt-2 text-white flex items-center gap-2"
      >
        <Truck className="h-4 w-4" />
        Send to Pathao
      </Button>
      {selectedOrders.length > 0 && (
        <p className="text-sm text-gray-600 mt-2">
          {eligible.length} order(s) can be sent
          {selectedOrders.length > eligible.length && (
            <span className="text-yellow-600">
              {" "}
              ({selectedOrders.length - eligible.length} not confirmed or
              already sent, will be skipped)
            </span>
          )}
        </p>
      )}

      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send {queue.length} order(s) to Pathao</DialogTitle>
            <DialogDescription>
              Account:{" "}
              {accounts.find((a) => a.id === accountId)?.account_name || "—"}.
              Orders are sent one at a time; keep this window open.
            </DialogDescription>
          </DialogHeader>

          {(running || results.length > 0) && (
            <div className="space-y-2">
              <Progress value={(results.length / Math.max(queue.length, 1)) * 100} />
              <p className="text-sm text-muted-foreground">
                {results.length} / {queue.length} processed · {succeeded} sent ·{" "}
                {failed} failed
              </p>
              <div className="max-h-64 overflow-y-auto rounded border divide-y text-sm">
                {results.map((result) => (
                  <div key={result.orderId} className="flex items-start gap-2 p-2">
                    {result.success ? (
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-medium">{result.invoiceId}</div>
                      <div className="text-xs text-muted-foreground break-words">
                        {result.message}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            {!running && !finished && (
              <Button onClick={run}>
                <Truck className="h-4 w-4 mr-2" />
                Start sending
              </Button>
            )}
            <Button variant="outline" onClick={close}>
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Stop after current
                </>
              ) : (
                "Close"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
