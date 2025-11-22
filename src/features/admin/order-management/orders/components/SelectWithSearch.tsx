"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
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

export type SelectComboWithSearchOption = {
  value: string;
  label: string;
  sku?: string;
  disabled?: boolean;
};

interface SelectComboWithSearchProps {
  options: SelectComboWithSearchOption[];
  placeholder?: string;
  noResultsText?: string;
  value?: string; // controlled
  onChange?: (value: string) => void; // controlled
  onBlur?: () => void; // for form validation
  className?: string; // container
  buttonClassName?: string; // trigger button
  popoverClassName?: string; // dropdown
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  required?: boolean;
  commandItemClassName?: string;
}

export function SelectComboWithSearch({
  options,
  placeholder = "Select an option...",
  noResultsText = "No results found.",
  value: controlledValue,
  onChange,
  onBlur,
  className,
  buttonClassName,
  popoverClassName,
  disabled = false,
  loading = false,
  error = false,
  required = false,
  commandItemClassName,
}: SelectComboWithSearchProps) {
  const [open, setOpen] = React.useState(false);
  const [internalValue, setInternalValue] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");

  const selectedValue =
    controlledValue !== undefined ? controlledValue : internalValue;

  // Filter options based on search query
  const filteredOptions = React.useMemo(() => {
    if (!searchQuery) return options;

    const query = searchQuery.toLowerCase();
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) ||
        option.sku?.toLowerCase().includes(query) ||
        option.value.toLowerCase().includes(query)
    );
  }, [options, searchQuery]);

  const handleSelect = (currentValue: string) => {
    const newValue = currentValue === selectedValue ? "" : currentValue;

    if (onChange) {
      onChange(newValue);
    } else {
      setInternalValue(newValue);
    }

    setOpen(false);
    setSearchQuery(""); // Reset search on selection
    onBlur?.(); // Trigger blur for form validation
  };

  const handleOpenChange = (open: boolean) => {
    if (disabled) return;

    setOpen(open);
    if (!open) {
      setSearchQuery(""); // Reset search when closing
      onBlur?.(); // Trigger blur when closing
    }
  };

  const selectedOption = options.find((opt) => opt.value === selectedValue);

  // Get display text for button
  const getDisplayText = () => {
    if (loading) return "Loading...";
    if (selectedOption) {
      return selectedOption.label;
    }
    return placeholder;
  };

  return (
    <div className={cn("w-full", className)}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled || loading}
            className={cn(
              "w-full justify-between transition-colors",
              error && "border-red-500 focus:border-red-500 focus:ring-red-500",
              disabled && "opacity-50 cursor-not-allowed",
              loading && "opacity-70 cursor-wait",
              buttonClassName
            )}
            type="button" // Prevent form submission
          >
            <span
              className={cn(
                "truncate",
                !selectedValue && "text-muted-foreground"
              )}
            >
              {getDisplayText()}
            </span>
            <div className="flex items-center gap-1 ml-2">
              {loading ? (
                <Loader2 className="h-4 w-4 opacity-50 animate-spin" />
              ) : (
                <ChevronsUpDown className="h-4 w-4 opacity-50" />
              )}
            </div>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className={cn(
            "w-full p-0 min-w-[var(--radix-popover-trigger-width)]",
            popoverClassName
          )}
          align="start"
          side="bottom"
          sideOffset={4}
          onWheel={(e) => e.stopPropagation()}
        >
          <Command shouldFilter={false}>
            {" "}
            {/* We handle filtering manually */}
            <CommandInput
              placeholder="Search..."
              className="h-9"
              value={searchQuery}
              onValueChange={setSearchQuery}
              disabled={loading}
            />
            <CommandList className="max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
              {loading ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">
                    Loading options...
                  </span>
                </div>
              ) : (
                <>
                  <CommandEmpty>{noResultsText}</CommandEmpty>
                  <CommandGroup>
                    {filteredOptions.map((opt) => (
                      <CommandItem
                        key={opt.value}
                        value={opt.value}
                        onSelect={() =>
                          !opt.disabled && handleSelect(opt.value)
                        }
                        disabled={opt.disabled}
                        className={cn(
                          "flex flex-col items-start py-2",
                          opt.disabled && "opacity-50 cursor-not-allowed",
                          commandItemClassName
                        )}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-medium">{opt.label}</span>
                          <Check
                            className={cn(
                              "ml-auto h-4 w-4 flex-shrink-0",
                              selectedValue === opt.value
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                        </div>
                        {opt.sku && (
                          <span className="text-xs text-muted-foreground mt-1">
                            SKU: {opt.sku}
                          </span>
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected value display with additional info */}
      {selectedOption && (selectedOption.sku || required) && (
        <div className="flex items-center justify-between mt-1">
          {selectedOption.sku && (
            <span className="text-xs text-muted-foreground">
              SKU: {selectedOption.sku}
            </span>
          )}
          {required && !selectedValue && (
            <span className="text-xs text-red-500">This field is required</span>
          )}
        </div>
      )}
    </div>
  );
}
