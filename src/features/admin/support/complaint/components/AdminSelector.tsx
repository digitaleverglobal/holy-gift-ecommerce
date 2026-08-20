"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { adminService } from "@/features/admin/employees/service/adminService";
import type { PartialAdmin } from "@/features/admin/employees/types/employee";

interface AdminSelectorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function AdminSelector({
  value,
  onChange,
  placeholder = "Select team leader",
  disabled = false,
}: AdminSelectorProps) {
  const [admins, setAdmins] = useState<PartialAdmin[]>([]);
  const [filteredAdmins, setFilteredAdmins] = useState<PartialAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [hasInitialized, setHasInitialized] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fetch admins with pagination
  const fetchAdmins = useCallback(async (pageNum = 1, search = "") => {
    try {
      const isLoadMore = pageNum > 1;
      if (isLoadMore) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      const response = await adminService.getAll({
        page: pageNum,
        limit: 100,
        search: search || undefined,
      });

      if (response.success && response.data?.users) {
        const newAdmins = response.data.users;

        if (isLoadMore && search === searchQuery) {
          setAdmins((prev) => [...prev, ...newAdmins]);
        } else if (!isLoadMore) {
          setAdmins(newAdmins);
        }

        setHasMore(
          response.data.pagination.page < response.data.pagination.totalPages
        );
      }
    } catch (error) {
      console.error("Failed to fetch admins:", error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [searchQuery]);

  // Initial fetch on mount
  useEffect(() => {
    if (!hasInitialized) {
      setHasInitialized(true);
      fetchAdmins(1, "");
    }
  }, [hasInitialized, fetchAdmins]);

  // Client-side filtering for already loaded admins
  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const filtered = admins.filter((admin) =>
        admin.name?.toLowerCase().includes(query) ||
        admin.email?.toLowerCase().includes(query)
      );
      setFilteredAdmins(filtered);
    } else {
      setFilteredAdmins(admins);
    }
  }, [searchQuery, admins]);

  // Handle search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);

    // If user is searching, do a server-side search
    if (query.length >= 2 || query.length === 0) {
      setPage(1);
      fetchAdmins(1, query);
    }
  };

  // Handle scroll for infinite scroll
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    const scrollPosition = target.scrollTop + target.clientHeight;
    const scrollHeight = target.scrollHeight;

    // Load more when near bottom (within 100px)
    if (
      scrollHeight - scrollPosition < 100 &&
      hasMore &&
      !isLoadingMore &&
      !isLoading
    ) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchAdmins(nextPage, searchQuery);
    }
  };

  // Get selected admin name for display
  const selectedAdmin = admins.find((admin) => admin._id === value);
  const displayValue = selectedAdmin
    ? `${selectedAdmin.name}${selectedAdmin.email ? ` (${selectedAdmin.email})` : ""}`
    : "";

  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id="team_leader">
        <SelectValue placeholder={isLoading ? "Loading admins..." : placeholder}>
          {value && displayValue ? displayValue : placeholder}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        ref={scrollRef}
        onScroll={handleScroll}
        className="max-h-[300px]"
      >
        {/* Search Input */}
        <div className="sticky top-0 bg-background p-2 border-b z-10">
          <Input
            ref={searchInputRef}
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={handleSearchChange}
            onClick={(e) => e.stopPropagation()}
            className="h-9"
          />
        </div>

        {/* Admins List */}
        <div className="max-h-[240px] overflow-y-auto">
          {isLoading && admins.length === 0 ? (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">
                Loading admins...
              </span>
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              {searchQuery ? "No admins found" : "No admins available"}
            </div>
          ) : (
            <>
              {filteredAdmins.map((admin) => (
                <SelectItem key={admin._id} value={admin._id || ""}>
                  <div className="flex flex-col">
                    <span className="font-medium">{admin.name}</span>
                    {admin.email && (
                      <span className="text-xs text-muted-foreground">
                        {admin.email}
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))}
              {isLoadingMore && (
                <div className="flex items-center justify-center p-2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-xs text-muted-foreground">
                    Loading more...
                  </span>
                </div>
              )}
              {!hasMore && filteredAdmins.length > 0 && (
                <div className="p-2 text-center text-xs text-muted-foreground">
                  All admins loaded
                </div>
              )}
            </>
          )}
        </div>
      </SelectContent>
    </Select>
  );
}
