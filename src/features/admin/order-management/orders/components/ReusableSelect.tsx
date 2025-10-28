"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option = {
  label: string;
  value: string;
};

interface ReusableSelectProps {
  options: Option[];
  placeholder?: string;
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export function ReusableSelect({
  options,
  placeholder = "Select an option",
  label = "Options",
  value,
  onChange,
  className,
}: ReusableSelectProps) {
  // Filter out options with empty string values and handle empty value prop
  const validOptions = options.filter((option) => option.value !== "");
  const selectValue = value === "" ? undefined : value;

  return (
    <Select value={selectValue} onValueChange={onChange}>
      <SelectTrigger className={className || "w-[180px]"}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>{label}</SelectLabel>
          {validOptions.map((option, i) => (
            <SelectItem key={i} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
