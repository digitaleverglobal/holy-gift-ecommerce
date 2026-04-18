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

export type MultiSelectOption = {
  value: string;
  label: string;
<<<<<<< HEAD
=======
  sku?: string;
  stock?: number;
  attributes?: string[];
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
    <Popover open={open} onOpenChange={setOpen}>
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
        <Command>
          <CommandInput placeholder="Search..." />
          <CommandList>
            <CommandEmpty>{noResultsText}</CommandEmpty>
            <CommandGroup>
<<<<<<< HEAD
              {options.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => handleSelect(opt.value)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedValues.includes(opt.value)
                        ? "opacity-100"
                        : "opacity-0"
                    )}
                  />
                  {opt.label}
                </CommandItem>
              ))}
=======
              {options.map((opt) => {
                const hasExtra = opt.sku || opt.stock !== undefined || (opt.attributes && opt.attributes.length > 0);
                const searchValue = hasExtra
                  ? `${opt.label} ${opt.attributes?.join(" ") ?? ""}`
                  : opt.label;
                return (
                  <CommandItem
                    key={opt.value}
                    value={searchValue}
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
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
