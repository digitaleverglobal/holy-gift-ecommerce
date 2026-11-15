"use client";

import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";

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
import { filterSelectOptions } from "../utils/filterSelectOptions";

export type MultiSelectOption = {
  value: string;
  label: string;
  sku?: string;
  stock?: number;
  attributes?: string[];
};

interface MultiSelectProps {
  options: MultiSelectOption[];
  placeholder?: string;
  noResultsText?: string;
  value?: string[]; // controlled
  onChange?: (values: string[]) => void; // controlled
  buttonClassName?: string;
  popoverClassName?: string;
}

export function MultiSelect({
  options,
  placeholder = "Select options...",
  noResultsText = "No results found.",
  value: controlledValue,
  onChange,
  buttonClassName,
  popoverClassName,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [internalValue, setInternalValue] = React.useState<string[]>([]);
  const [search, setSearch] = React.useState("");

  // Exact SKU first, otherwise continuous text; never the fuzzy built-in match
  const visibleOptions = React.useMemo(
    () => filterSelectOptions(options, search),
    [options, search]
  );

  const selectedValues = controlledValue ?? internalValue;

  const handleSelect = (val: string) => {
    let newValues: string[];

    if (selectedValues.includes(val)) {
      newValues = selectedValues.filter((item) => item !== val);
    } else {
      newValues = [...selectedValues, val];
    }

    if (onChange) {
      onChange(newValues);
    } else {
      setInternalValue(newValues);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "justify-start w-full items-start flex-wrap gap-1 py-[6px] h-auto",
            buttonClassName
          )}
        >
          {selectedValues.length > 0 ? (
            <div className="flex flex-wrap gap-1 w-full max-h-28 overflow-y-auto">
              {selectedValues.map((val) => {
                const option = options.find((o) => o.value === val);
                if (!option) return null;
                return (
                  <div
                    key={val}
                    className="flex items-center gap-1 px-2 py-1 rounded-xl border bg-slate-200 text-xs "
                  >
                    {option.label}
                    <div
                      role="button"
                      className="flex items-center justify-center cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect(val);
                      }}
                      title="Remove"
                    >
                      <X className="w-3 h-3" />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <span className="text-slate-400">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-auto h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className={cn(" p-0", popoverClassName)}>
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>{noResultsText}</CommandEmpty>
            <CommandGroup>
              {visibleOptions.map((opt) => {
                const hasExtra = opt.sku || opt.stock !== undefined || (opt.attributes && opt.attributes.length > 0);
                return (
                  <CommandItem
                    key={opt.value}
                    // Unique per option; filtering is done above
                    value={opt.value}
                    onSelect={() => handleSelect(opt.value)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4 flex-shrink-0",
                        selectedValues.includes(opt.value)
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm">{opt.label}</span>
                      {hasExtra && (
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          {opt.stock !== undefined && (
                            <span className="text-xs text-gray-500">
                              Stock: {opt.stock}
                            </span>
                          )}
                          {opt.attributes?.map((attr, i) => (
                            <span
                              key={i}
                              className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded"
                            >
                              {attr}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
