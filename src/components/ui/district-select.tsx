"use client";

import * as React from "react";
import { ArrowLeft, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DHAKA_ZONE_LABELS,
  bangladeshCities,
  getDhakaZone,
  getDistrictsByZone,
  type DhakaZone,
} from "@/features/client/product/lib/bangladesh-locations";

interface DistrictSelectProps {
  /** Selected district name (e.g. "Dhaka City"). Empty/undefined = none. */
  value?: string;
  onChange: (district: string) => void;
  onBlur?: () => void;
  /** Adds an "All districts" entry on top (for filters). */
  allowAll?: boolean;
  allValue?: string;
  allLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  buttonClassName?: string;
  popoverClassName?: string;
  id?: string;
}

/**
 * District dropdown grouped by delivery zone: the admin first picks
 * "Inside Dhaka" or "Outside Dhaka", then the district list for that
 * zone is shown. Searching skips the zone step and matches all
 * districts. The stored value is always the district name itself —
 * the zone is display-only.
 */
export function DistrictSelect({
  value,
  onChange,
  onBlur,
  allowAll = false,
  allValue = "all",
  allLabel = "All districts",
  placeholder = "Select district...",
  searchPlaceholder = "Search district...",
  emptyText = "No district found.",
  disabled = false,
  buttonClassName,
  popoverClassName,
  id,
}: DistrictSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [zone, setZone] = React.useState<DhakaZone | null>(null);

  const selectedValue = value || "";
  const isAllSelected = allowAll && selectedValue === allValue;

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled) return;
    setOpen(nextOpen);
    if (nextOpen) {
      // Re-entering the dropdown lands on the zone of the current
      // selection, so edit forms don't force re-picking the zone.
      setZone(
        isAllSelected || !selectedValue ? null : getDhakaZone(selectedValue),
      );
    } else {
      setSearch("");
      onBlur?.();
    }
  };

  const handleSelectDistrict = (district: string) => {
    onChange(district === selectedValue ? "" : district);
    setOpen(false);
    onBlur?.();
  };

  const handleSelectAll = () => {
    onChange(allValue);
    setZone(null);
    setOpen(false);
    onBlur?.();
  };

  const districtsForZone = zone ? getDistrictsByZone(zone) : [];
  // Searching ignores the zone step so any district stays reachable.
  const searchResults = search
    ? bangladeshCities.filter((district) =>
        district.toLowerCase().includes(search.toLowerCase()),
      )
    : [];

  const displayText = isAllSelected
    ? allLabel
    : selectedValue || placeholder;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between", buttonClassName)}
        >
          <span
            className={cn("truncate", !selectedValue && "text-muted-foreground")}
          >
            {displayText}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn("w-[300px] p-0", popoverClassName)}
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>

            {allowAll && !search && (
              <CommandGroup>
                <CommandItem value={allValue} onSelect={handleSelectAll}>
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      isAllSelected ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {allLabel}
                </CommandItem>
              </CommandGroup>
            )}

            {search ? (
              <CommandGroup>
                {searchResults.map((district) => (
                  <CommandItem
                    key={district}
                    value={district}
                    onSelect={() => handleSelectDistrict(district)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedValue === district ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {district}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : zone ? (
              <>
                <CommandGroup>
                  <CommandItem
                    value="change-zone"
                    onSelect={() => setZone(null)}
                    className="text-muted-foreground"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Change zone
                  </CommandItem>
                </CommandGroup>
                <CommandGroup heading={DHAKA_ZONE_LABELS[zone]}>
                  {districtsForZone.map((district) => (
                    <CommandItem
                      key={district}
                      value={district}
                      onSelect={() => handleSelectDistrict(district)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedValue === district
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                      {district}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            ) : (
              <CommandGroup heading="Choose a zone">
                {(["inside_dhaka", "outside_dhaka"] as DhakaZone[]).map(
                  (zoneKey) => (
                    <CommandItem
                      key={zoneKey}
                      value={`zone-${zoneKey}`}
                      onSelect={() => setZone(zoneKey)}
                    >
                      <span className="flex-1">
                        {DHAKA_ZONE_LABELS[zoneKey]}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {getDistrictsByZone(zoneKey).length} districts
                      </span>
                    </CommandItem>
                  ),
                )}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
