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
            "justify-start w-full items-start flex-wrap gap-1 py-1 h-auto",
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
                    className="flex items-center gap-1 px-2 py-1 rounded-xl border bg-slate-200 text-xs font-medium"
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
              {options.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.value}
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
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
