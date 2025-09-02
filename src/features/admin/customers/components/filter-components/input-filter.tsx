"use client";

import { Input } from "@/components/ui/input";

interface InputFilterProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  type?: string;
}

export function InputFilter({
  value,
  onChange,
  label,
  placeholder,
  type = "text",
}: InputFilterProps) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || `Enter ${label.toLowerCase()}`}
        className="w-full"
      />
    </div>
  );
}
