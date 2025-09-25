"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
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
};

interface SelectComboWithSearchProps {
  options: SelectComboWithSearchOption[];
  placeholder?: string;
  noResultsText?: string;
  value?: string; // controlled
  onChange?: (value: string) => void; // controlled
  className?: string; // container
  buttonClassName?: string; // trigger button
  popoverClassName?: string; // dropdown
}

export function SelectComboWithSearch({
  options,
  placeholder = "Select an option...",
  noResultsText = "No results found.",
  value: controlledValue,
  onChange,
  className,
  buttonClassName,
  popoverClassName,
}: SelectComboWithSearchProps) {
  const [open, setOpen] = React.useState(false);
  const [internalValue, setInternalValue] = React.useState("");

  const selectedValue =
    controlledValue !== undefined ? controlledValue : internalValue;

  const handleSelect = (currentValue: string) => {
    const newValue = currentValue === selectedValue ? "" : currentValue;

    if (onChange) {
      onChange(newValue);
    } else {
      setInternalValue(newValue);
    }

    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between", buttonClassName)}
        >
          {selectedValue
            ? options.find((opt) => opt.value === selectedValue)?.label
            : placeholder}
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className={cn("w-[220px] p-0", popoverClassName, className)}
      >
        <Command>
          <CommandInput placeholder="Search..." className="h-9" />
          <CommandList>
            <CommandEmpty>{noResultsText}</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.value}
                  onSelect={handleSelect}
                >
                  {opt.label}
                  <Check
                    className={cn(
                      "ml-auto",
                      selectedValue === opt.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
