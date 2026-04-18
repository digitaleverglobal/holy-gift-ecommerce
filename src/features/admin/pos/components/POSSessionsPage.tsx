"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Eye,
  Edit,
  ChevronLeft,
  ChevronRight,
  Receipt,
  Plus,
  Play,
} from "lucide-react";
import { POSSession } from "../lib/api/posSessionService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ViewSessionModal } from "./ViewSessionModal";
import { ViewSessionDetailsModal } from "./ViewSessionDetailsModal";
import { EditSessionModal } from "./EditSessionModal";
import { formatCurrency } from "@/utils/formatCurrency";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRouter, useSearchParams } from "next/navigation";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { POSSessionStart } from "./POSSessionStart";

interface POSSessionsPageProps {
  sessionsResponse: {
    sessions: POSSession[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  showPOSButton?: boolean;
}

export function POSSessionsPage({
  sessionsResponse,
  showPOSButton = false,
}: POSSessionsPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedSession, setSelectedSession] = useState<POSSession | null>(
    null
  );
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isViewDetailsModalOpen, setIsViewDetailsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isStartSessionOpen, setIsStartSessionOpen] = useState(false);

  const currentPage = sessionsResponse.pagination.page;
  const currentStatus = searchParams?.get("status") || "all";

  // Find active session
  const activeSession = sessionsResponse.sessions.find(
    (session) => session.status === "open"
  );

  const handleViewSession = (session: POSSession) => {
    setSelectedSession(session);
    setIsViewModalOpen(true);
  };

  const handleViewSessionDetails = (session: POSSession) => {
    setSelectedSession(session);
    setIsViewDetailsModalOpen(true);
  };

  const handleEditSession = (session: POSSession) => {
    setSelectedSession(session);
    setIsEditModalOpen(true);
  };

  const handleSessionUpdated = () => {
    setIsEditModalOpen(false);
    setSelectedSession(null);
    router.refresh();
  };

  const handleOpenPOS = () => {
    router.push("/admin/pos/interface");
  };

  const handleSessionStarted = () => {
    setIsStartSessionOpen(false);
    router.refresh();
  };

  const handleStatusChange = (status: string) => {
    const params = new URLSearchParams(searchParams?.toString());
    params.set("status", status);
    params.set("page", "1");
    router.push(`?${params.toString()}`);
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams?.toString());
    params.set("page", page.toString());
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">POS Sessions</h1>
        <div className="flex items-center gap-4">
          {showPOSButton && activeSession && (
            <Button
              onClick={handleOpenPOS}
              className="bg-teal-600 hover:bg-teal-700"
            >
              <Play className="h-4 w-4 mr-2" />
              Open POS
            </Button>
          )}
          <Button
            onClick={() => setIsStartSessionOpen(true)}
            variant={activeSession ? "outline" : "default"}
            className={!activeSession ? "bg-teal-600 hover:bg-teal-700" : ""}
          >
            <Plus className="h-4 w-4 mr-2" />
            Start New Session
          </Button>
          <Select value={currentStatus} onValueChange={handleStatusChange}>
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
      </div>

      <div className="rounded-md border bg-white">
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
            {sessionsResponse.sessions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  No sessions found
                </TableCell>
              </TableRow>
            ) : (
              sessionsResponse.sessions.map((session) => (
                <TableRow key={session._id}>
                  <TableCell>
                    {format(new Date(session.start_time), "PPp")}
                  </TableCell>
                  <TableCell>
                    {session.end_time
                      ? format(new Date(session.end_time), "PPp")
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        session.status === "open" ? "default" : "secondary"
                      }
                    >
                      {session.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {typeof session.opened_by === "object" &&
                    session.opened_by?.name
                      ? session.opened_by.name
                      : "N/A"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {(session as any).order_count || 0} orders
                    </Badge>
                  </TableCell>
                  <TableCell>{formatCurrency(session.opening_cash)}</TableCell>
                  <TableCell>
                    {session.closing_cash !== null &&
                    session.closing_cash !== undefined
                      ? formatCurrency(session.closing_cash)
                      : "-"}
                  </TableCell>
                  <TableCell>
                    {formatCurrency(session.total_sales || 0)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewSession(session)}
                        title="View Session Summary"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewSessionDetails(session)}
                        title="View Orders"
                      >
                        <Receipt className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditSession(session)}
                        title="Edit Session"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {sessionsResponse.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * sessionsResponse.pagination.limit + 1}{" "}
            to{" "}
            {Math.min(
              currentPage * sessionsResponse.pagination.limit,
              sessionsResponse.pagination.total
            )}{" "}
            of {sessionsResponse.pagination.total} sessions
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <div className="text-sm">
              Page {currentPage} of {sessionsResponse.pagination.totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                handlePageChange(
                  Math.min(
                    sessionsResponse.pagination.totalPages,
                    currentPage + 1
                  )
                )
              }
              disabled={currentPage === sessionsResponse.pagination.totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {selectedSession && (
        <>
          <ViewSessionModal
            session={selectedSession}
            isOpen={isViewModalOpen}
            onClose={() => {
              setIsViewModalOpen(false);
              setSelectedSession(null);
            }}
          />
          <ViewSessionDetailsModal
            session={selectedSession}
            isOpen={isViewDetailsModalOpen}
            onClose={() => {
              setIsViewDetailsModalOpen(false);
              setSelectedSession(null);
            }}
          />
          <EditSessionModal
            session={selectedSession}
            isOpen={isEditModalOpen}
            onClose={() => {
              setIsEditModalOpen(false);
              setSelectedSession(null);
            }}
            onSuccess={handleSessionUpdated}
          />
        </>
      )}

      {/* Start New Session Dialog */}
      <Dialog open={isStartSessionOpen} onOpenChange={setIsStartSessionOpen}>
        <DialogContent className="max-w-md p-0">
          <POSSessionStart onSessionStarted={handleSessionStarted} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
