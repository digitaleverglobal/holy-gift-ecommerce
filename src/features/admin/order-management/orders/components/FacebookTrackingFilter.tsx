"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import {
  useOrderQueryStore,
  type OrderQueryState,
} from "../utils/order-query-store";

type FacebookFilterField = Extract<
  keyof OrderQueryState,
  "fbAdAccountId" | "fbCampaignId" | "fbAdsetId" | "fbAdId"
>;

const FACEBOOK_FILTER_FIELDS: {
  key: FacebookFilterField;
  label: string;
  placeholder: string;
}[] = [
  {
    key: "fbAdAccountId",
    label: "FB Ad Account ID",
    placeholder: "e.g., 120250027041110614",
  },
  {
    key: "fbCampaignId",
    label: "FB Campaign ID",
    placeholder: "e.g., 120250027041110614",
  },
  {
    key: "fbAdsetId",
    label: "FB Ad Set ID",
    placeholder: "e.g., 120250027041200614",
  },
  { key: "fbAdId", label: "FB Ad ID", placeholder: "e.g., 120250027040920614" },
];

/**
 * FacebookTrackingFilter Component
 *
 * Provides filter inputs for Facebook Ad tracking fields:
 * - Ad Account ID
 * - Campaign ID
 * - Ad Set ID
 * - Ad ID
 *
 * These filters allow admins to find orders that came from specific Facebook ads.
 *
 * Renders as bare grid cells (no Card wrapper) so the fields line up with the
 * other filters in FilterComponent's 4-column grid instead of reading as a
 * nested panel.
 */
export function FacebookTrackingFilter() {
  const { query, setQuery } = useOrderQueryStore();

  const updateFilter = (field: FacebookFilterField, value: string) => {
    setQuery({
      [field]: value || undefined,
    });
  };

  return (
    <>
      {FACEBOOK_FILTER_FIELDS.map(({ key, label, placeholder }) => (
        <div key={key}>
          <h5 className="mb-1">{label}</h5>
          <Input
            id={key}
            placeholder={placeholder}
            value={query[key] || ""}
            onChange={(e) => updateFilter(key, e.target.value)}
            className="w-full"
          />
        </div>
      ))}
    </>
  );
}
