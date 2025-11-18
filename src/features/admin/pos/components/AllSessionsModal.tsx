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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Eye, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { getAllPOSSessions } from "../lib/api/posSessionsListService";
import { POSSession } from "../lib/api/posSessionService";
import { formatCurrency } from "@/utils/formatCurrency";
import { format } from "date-fns";
import { toast } from "sonner";
import { ViewSessionModal } from "./ViewSessionModal";

interface AllSessionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AllSessionsModal({ isOpen, onClose }: AllSessionsModalProps) {
  const [sessions, setSessions] = useState<POSSession[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [status, setStatus] = useState<"open" | "closed" | "all">("all");
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<POSSession | null>(
    null
  );
  const [showViewModal, setShowViewModal] = useState(false);

  const fetchSessions = async () => {
    setIsLoading(true);
    try {
      const response = await getAllPOSSessions(page, limit, status);
      if (response.success) {
        setSessions(response.data.sessions);
        setTotalPages(response.data.pagination.totalPages);
        setTotal(response.data.pagination.total);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to fetch sessions");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSessions();
    }
  }, [isOpen, page, status]);

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus as "open" | "closed" | "all");
    setPage(1);
  };

  const handleViewSession = (session: POSSession) => {
    setSelectedSession(session);
    setShowViewModal(true);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              All POS Sessions
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Filter */}
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Total: {total} sessions
              </div>
              <Select value={status} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sessions</SelectItem>
                  <SelectItem value="open">Open Sessions</SelectItem>
                  <SelectItem value="closed">Closed Sessions</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Start Time</TableHead>
                      <TableHead>End Time</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Opened By</TableHead>
                      <TableHead>Order Count</TableHead>
                      <TableHead>Opening Cash</TableHead>
                      <TableHead>Closing Cash</TableHead>
                      <TableHead>Total Sales</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={9}
                          className="text-center py-8 text-muted-foreground"
                        >
                          No sessions found
                        </TableCell>
                      </TableRow>
                    ) : (
                      sessions.map((session) => (
                        <TableRow key={session._id}>
                          <TableCell className="text-sm">
                            {format(new Date(session.start_time), "PP p")}
                          </TableCell>
                          <TableCell className="text-sm">
                            {session.end_time
                              ? format(new Date(session.end_time), "PP p")
                              : "-"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                session.status === "open"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {session.status.toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            {typeof session.opened_by === "object" &&
                            session.opened_by?.name
                              ? session.opened_by.name
                              : "N/A"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {session.order_count || 0} orders
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {formatCurrency(session.opening_cash)}
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {session.closing_cash !== null &&
                            session.closing_cash !== undefined
                              ? formatCurrency(session.closing_cash)
                              : "-"}
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {formatCurrency(session.total_sales || 0)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewSession(session)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Showing {(page - 1) * limit + 1} to{" "}
                  {Math.min(page * limit, total)} of {total} sessions
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1 || isLoading}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <div className="text-sm">
                    Page {page} of {totalPages}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages || isLoading}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* View Session Details Modal */}
      {selectedSession && (
        <ViewSessionModal
          session={selectedSession}
          isOpen={showViewModal}
          onClose={() => {
            setShowViewModal(false);
            setSelectedSession(null);
          }}
        />
      )}
    </>
  );
}
