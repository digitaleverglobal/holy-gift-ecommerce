"use client";
import React, { useEffect } from "react";
import { create } from "zustand";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import { useRouter, useSearchParams } from "next/navigation";
import { ReusableSelect } from "../../orders/components/ReusableSelect";
import { useIncompleteOrderFilterStore } from "../utils/incomplete-filter-store";
import { incompleteOrderStatusEnums } from "../utils/constants";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

// "confirm" is not offered: confirming an incomplete order deletes it, so the
// status can only exist on rows written by the previous behaviour.
const incompleteStatus = [
  "all",
  ...incompleteOrderStatusEnums.filter((status) => status !== "confirm"),
];
const incompleteStatusObj = incompleteStatus.map((val) => ({
  value: val,
  label:
    String(val).charAt(0).toUpperCase() +
    String(val).slice(1).replace("_", " "),
}));

const hasNoteOptions = [
  { value: "all", label: "All" },
  { value: "has_note", label: "Has Note" },
  { value: "no_note", label: "No Note" },
];

const Filters = ({ employee }: { employee: any[] }) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    from,
    to,
    status,
    employee: selectedEmployee,
    hasNote,
    setFrom,
    setTo,
    setStatus,
    setEmployee,
    setHasNote,
    setFilters,
    resetFilters,
    getDefaultDates,
  } = useIncompleteOrderFilterStore();

  // Initialize from URL params on mount
  useEffect(() => {
    const urlFrom = searchParams.get("from");
    const urlTo = searchParams.get("to");
    const urlStatus = searchParams.get("status");
    const urlEmployee = searchParams.get("employee");
    const urlHasNote = searchParams.get("hasNote");

    if (urlFrom || urlTo || urlStatus || urlEmployee || urlHasNote) {
      const defaults = getDefaultDates();
      setFilters({
        from: urlFrom || defaults.from,
        to: urlTo || defaults.to,
        status: urlStatus || "new",
        employee: urlEmployee || "all",
        hasNote: (urlHasNote as any) || "all",
      });
    }
  }, []);

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());

    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (status) params.set("status", status);
    if (selectedEmployee) params.set("employee", selectedEmployee);
    if (hasNote && hasNote !== "all") {
      params.set("hasNote", hasNote);
    } else {
      params.delete("hasNote");
    }

    router.push(`?${params.toString()}`, { scroll: false });
  }, [from, to, status, selectedEmployee, hasNote, router, searchParams]);

  const handleClearFilters = () => {
    resetFilters();
  };

  return (
    <div>
      <Accordion
        type="single"
        collapsible
        className="w-full space-y-2 border-1 rounded-lg mb-2"
      >
        <AccordionItem value="arfat" className="border rounded-lg px-4">
          <AccordionTrigger className="text-left hover:no-underline hover:text-primary transition-colors">
            <div className="flex items-start gap-3 w-full">
              <div className="flex-1 flex items-center gap-2">
                <p className="font-medium">Filters</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="text-muted-foreground pt-2 pb-4">
            <div className="mb-4 flex items-center gap-3 justify-end">
              <Button onClick={handleClearFilters} type="button">
                Clear All Filters
              </Button>
            </div>
            {/* All filters */}
            <div className="grid grid-cols-4 gap-3">
              {/* Order Created at */}
              <div>
                <h5>Order Created At</h5>
                <DatePickerWithRange
                  date={{
                    from: from ? new Date(from) : undefined,
                    to: to ? new Date(to) : undefined,
                  }}
                  setDate={(data) => {
                    // Clear button passes undefined. The page always needs a
                    // date range (server redirects to the last 30 days when
                    // from/to are missing), so clearing resets to that default.
                    if (!data) {
                      const defaults = getDefaultDates();
                      setFilters({ ...defaults, page: 1 });
                      return;
                    }
                    if (data) {
                      if (data.from) {
                        const fromDate = new Date(data.from);
                        const fromStr = `${fromDate.getFullYear()}-${String(
                          fromDate.getMonth() + 1
                        ).padStart(2, "0")}-${String(
                          fromDate.getDate()
                        ).padStart(2, "0")}`;
                        setFrom(fromStr);
                      }
                      if (data.to) {
                        const toDate = new Date(data.to);
                        const toStr = `${toDate.getFullYear()}-${String(
                          toDate.getMonth() + 1
                        ).padStart(2, "0")}-${String(toDate.getDate()).padStart(
                          2,
                          "0"
                        )}`;
                        setTo(toStr);
                      }
                    }
                  }}
                  className="w-full"
                  buttonClassName="w-full"
                />
              </div>
              {/* Status */}
              <div>
                <h5>Status</h5>
                <ReusableSelect
                  options={[...incompleteStatusObj]}
                  value={status}
                  className="w-full"
                  onChange={(data) => setStatus(data)}
                  placeholder="Select Status"
                />
              </div>
              {/* Employee Filter */}
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.INCOMPLETE_ORDER.SEARCH_BY_EMPLOYEE}
              >
                <div>
                  <h5>Employee</h5>
                  <ReusableSelect
                    options={[
                      { value: "all", label: "All" },
                      { value: "unassigned", label: "Unassigned" },
                      ...employee,
                    ]}
                    value={selectedEmployee}
                    className="w-full"
                    onChange={(data) => setEmployee(data)}
                    placeholder="Select Employee"
                  />
                </div>
              </StrictUserPermissionsWrapper>
              {/* Notes Filter */}
              <div>
                <h5>Notes</h5>
                <ReusableSelect
                  options={hasNoteOptions}
                  value={hasNote}
                  className="w-full"
                  onChange={(data) => setHasNote(data as any)}
                  placeholder="Select Notes"
                />
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default Filters;
