"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  Loader2,
  PackageSearch,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";

const BASE_PATH = "/admin/customer-management/customers";

type Option = { _id: string; name?: string; title?: string };
type Product = { _id: string; title: string };
type Operator = "eq" | "gte" | "lte";
type MetricKey =
  | "orders"
  | "delivered_orders"
  | "order_quantity"
  | "delivered_quantity";
type MetricState = Record<MetricKey, { value: string; operator: Operator }>;

const metrics: Array<{ key: MetricKey; label: string; short: string }> = [
  { key: "orders", label: "Total orders", short: "Orders" },
  { key: "delivered_orders", label: "Delivered orders", short: "Delivered" },
  { key: "order_quantity", label: "Items ordered", short: "Items" },
  {
    key: "delivered_quantity",
    label: "Items delivered",
    short: "Items delivered",
  },
];
const operators: Array<{ value: Operator; label: string; symbol: string }> = [
  { value: "gte", label: "At least", symbol: "≥" },
  { value: "lte", label: "At most", symbol: "≤" },
  { value: "eq", label: "Exactly", symbol: "=" },
];
const levels = [
  { value: "0", label: "New (0 delivered)" },
  { value: "1", label: "Regular (1 delivered)" },
  { value: "2", label: "Silver (2–5 delivered)" },
  { value: "3", label: "Gold (6–10 delivered)" },
  { value: "4", label: "Platinum (11+ delivered)" },
  { value: "-1", label: "Fraud risk" },
];
const successRates = ["100", "90", "80", "70", "60", "50", "40", "30", "20", "10"].map(
  (rate) => ({
    value: rate === "100" ? "100" : `gt_${rate}`,
    label: rate === "100" ? "Exactly 100%" : `Above ${rate}%`,
  }),
);

/** Filters shown inside the collapsible "More filters" panel. */
const ADVANCED_KEYS = [
  "courier_success_rate",
  "order_status_filter",
  "order_source_filter",
  "product_ids",
  ...metrics.flatMap(({ key }) => [`min_${key}`, `max_${key}`]),
];
/** URL params that are not filters and survive "Apply"/"Clear". */
const VIEW_KEYS = ["limit", "sort", "order"];

function readMetric(params: URLSearchParams, key: MetricKey) {
  const min = params.get(`min_${key}`) || "";
  const max = params.get(`max_${key}`) || "";
  if (min && max && min === max) return { value: min, operator: "eq" as Operator };
  if (min) return { value: min, operator: "gte" as Operator };
  if (max) return { value: max, operator: "lte" as Operator };
  return { value: "", operator: "gte" as Operator };
}

const readMetrics = (params: URLSearchParams) =>
  Object.fromEntries(
    metrics.map(({ key }) => [key, readMetric(params, key)]),
  ) as MetricState;

const readLabels = (params: URLSearchParams): Record<string, string> => {
  try {
    return JSON.parse(params.get("product_labels") || "{}");
  } catch {
    return {};
  }
};

const optionLabel = (item: Option) => item.name || item.title || item._id;

export function CustomerAdvancedFilters({
  customerTags,
}: {
  customerTags: Option[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { statuses } = useOrderStatuses();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [successRate, setSuccessRate] = useState("all");
  const [status, setStatus] = useState("all");
  const [source, setSource] = useState("all");
  const [tag, setTag] = useState("all");
  const [metricValues, setMetricValues] = useState<MetricState>(() =>
    readMetrics(searchParams),
  );
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [productLabels, setProductLabels] = useState<Record<string, string>>(
    {},
  );
  const [showMore, setShowMore] = useState(() =>
    ADVANCED_KEYS.some((key) => searchParams.has(key)),
  );

  const [sources, setSources] = useState<Option[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [productOpen, setProductOpen] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  // Form state always mirrors the URL (back/forward, chip removal, reset).
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setLevel(searchParams.get("level") || "all");
    setSuccessRate(searchParams.get("courier_success_rate") || "all");
    setStatus(searchParams.get("order_status_filter") || "all");
    setSource(searchParams.get("order_source_filter") || "all");
    setTag(searchParams.get("tag") || "all");
    setMetricValues(readMetrics(searchParams));
    setSelectedProducts(
      (searchParams.get("product_ids") || "").split(",").filter(Boolean),
    );
    setProductLabels(readLabels(searchParams));
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/order-source")
      .then((r) => r.json())
      .then((body) => {
        if (active) setSources(body?.data?.orderSources || body?.data || []);
      })
      .catch(() => toast.error("Could not load order sources"))
      .finally(() => active && setSourcesLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Products are only fetched while the picker is open.
  useEffect(() => {
    if (!productOpen) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setProductsLoading(true);
      try {
        const query = new URLSearchParams({ limit: "50", status: "active" });
        if (productSearch.trim()) query.set("search", productSearch.trim());
        const response = await fetch(`/api/admin/products?${query}`, {
          signal: controller.signal,
        });
        const body = await response.json();
        setProducts(body?.data?.products || []);
      } catch (error) {
        if ((error as Error).name !== "AbortError")
          toast.error("Could not load products");
      } finally {
        setProductsLoading(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [productSearch, productOpen]);

  const navigate = (params: URLSearchParams) => {
    params.delete("page");
    const query = params.toString();
    startTransition(() =>
      router.push(query ? `${BASE_PATH}?${query}` : BASE_PATH, {
        scroll: false,
      }),
    );
  };

  const apply = () => {
    const params = new URLSearchParams();
    VIEW_KEYS.forEach((key) => {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    });
    if (search.trim()) params.set("search", search.trim());
    if (level !== "all") params.set("level", level);
    if (tag !== "all") params.set("tag", tag);
    if (successRate !== "all") params.set("courier_success_rate", successRate);
    if (status !== "all") params.set("order_status_filter", status);
    if (source !== "all") params.set("order_source_filter", source);
    metrics.forEach(({ key }) => {
      const { value, operator } = metricValues[key];
      if (!value) return;
      if (operator !== "lte") params.set(`min_${key}`, value);
      if (operator !== "gte") params.set(`max_${key}`, value);
    });
    if (selectedProducts.length) {
      params.set("product_ids", selectedProducts.join(","));
      params.set(
        "product_labels",
        JSON.stringify(
          Object.fromEntries(
            selectedProducts.map((id) => [id, productLabels[id] || ""]),
          ),
        ),
      );
    }
    navigate(params);
  };

  const removeParams = (...keys: string[]) => {
    const params = new URLSearchParams(searchParams.toString());
    keys.forEach((key) => params.delete(key));
    navigate(params);
  };

  const clearAll = () => {
    const params = new URLSearchParams();
    VIEW_KEYS.forEach((key) => {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    });
    navigate(params);
  };

  const toggleProduct = (product: Product) => {
    setSelectedProducts((current) =>
      current.includes(product._id)
        ? current.filter((id) => id !== product._id)
        : [...current, product._id],
    );
    setProductLabels((current) => ({ ...current, [product._id]: product.title }));
  };

  // Chips describe what is *applied* (the URL), not unsaved form edits.
  const chips = useMemo(() => {
    const list: Array<{ key: string; label: string; remove: string[] }> = [];
    const get = (key: string) => searchParams.get(key);
    const find = (items: Array<{ value: string; label: string }>, value: string) =>
      items.find((item) => item.value === value)?.label || value;

    if (get("search"))
      list.push({ key: "search", label: `“${get("search")}”`, remove: ["search"] });
    if (get("level"))
      list.push({
        key: "level",
        label: `Level: ${find(levels, get("level")!)}`,
        remove: ["level"],
      });
    if (get("tag")) {
      const value = get("tag")!;
      const name =
        value === "no_tag"
          ? "No tag"
          : optionLabel(customerTags.find((t) => t._id === value) || { _id: value });
      list.push({ key: "tag", label: `Tag: ${name}`, remove: ["tag"] });
    }
    if (get("courier_success_rate"))
      list.push({
        key: "rate",
        label: `Success rate: ${find(successRates, get("courier_success_rate")!)}`,
        remove: ["courier_success_rate"],
      });
    if (get("order_status_filter")) {
      const slug = get("order_status_filter")!;
      list.push({
        key: "status",
        label: `Status: ${statuses.find((s) => s.slug === slug)?.label || slug}`,
        remove: ["order_status_filter", "order_status_exclude"],
      });
    }
    if (get("order_source_filter")) {
      const id = get("order_source_filter")!;
      list.push({
        key: "source",
        label: `Source: ${optionLabel(sources.find((s) => s._id === id) || { _id: id })}`,
        remove: ["order_source_filter", "order_source_exclude"],
      });
    }
    metrics.forEach(({ key, short }) => {
      const { value, operator } = readMetric(searchParams, key);
      if (!value) return;
      const symbol = operators.find((o) => o.value === operator)!.symbol;
      list.push({
        key,
        label: `${short} ${symbol} ${value}`,
        remove: [`min_${key}`, `max_${key}`],
      });
    });
    const productIds = (get("product_ids") || "").split(",").filter(Boolean);
    if (productIds.length) {
      const labels = readLabels(searchParams);
      const names = productIds.map((id) => labels[id]).filter(Boolean);
      list.push({
        key: "products",
        label:
          names.length === productIds.length && names.length <= 2
            ? `Bought: ${names.join(", ")}`
            : `Bought: ${productIds.length} products`,
        remove: ["product_ids", "product_labels", "product_match"],
      });
    }
    return list;
  }, [searchParams, customerTags, statuses, sources]);

  const advancedCount = chips.filter((chip) =>
    chip.remove.some((key) => ADVANCED_KEYS.includes(key)),
  ).length;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* Primary row */}
      <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply()}
            placeholder="Search by name, phone or alternative phone"
            aria-label="Search customers"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
          <CompactSelect
            placeholder="All levels"
            value={level}
            onChange={setLevel}
            options={levels}
            className="sm:w-48"
          />
          <CompactSelect
            placeholder="All tags"
            value={tag}
            onChange={setTag}
            options={[
              { value: "no_tag", label: "No tag" },
              ...customerTags.map((item) => ({
                value: item._id,
                label: optionLabel(item),
              })),
            ]}
            className="sm:w-44"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowMore((open) => !open)}
            aria-expanded={showMore}
            className={cn(showMore && "bg-muted")}
          >
            <SlidersHorizontal className="h-4 w-4" />
            More filters
            {advancedCount > 0 && (
              <Badge className="h-5 min-w-5 rounded-full px-1.5">
                {advancedCount}
              </Badge>
            )}
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                showMore && "rotate-180",
              )}
            />
          </Button>
          <Button onClick={apply} disabled={isPending} className="min-w-24">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isPending ? "Applying" : "Apply"}
          </Button>
        </div>
      </div>

      {/* Advanced panel */}
      <Collapsible open={showMore} onOpenChange={setShowMore}>
        <CollapsibleContent>
          <div className="grid gap-6 border-t bg-muted/30 p-4 lg:grid-cols-2">
            <Section title="Orders & delivery">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Order status">
                  <CompactSelect
                    placeholder="Any status"
                    value={status}
                    onChange={setStatus}
                    options={statuses
                      .filter((item) => item.isActive)
                      .map((item) => ({ value: item.slug, label: item.label }))}
                  />
                </Field>
                <Field label="Order source">
                  <CompactSelect
                    placeholder={sourcesLoading ? "Loading..." : "Any source"}
                    value={source}
                    onChange={setSource}
                    disabled={sourcesLoading}
                    options={sources.map((item) => ({
                      value: item._id,
                      label: optionLabel(item),
                    }))}
                  />
                </Field>
                <Field label="Courier success rate">
                  <CompactSelect
                    placeholder="Any rate"
                    value={successRate}
                    onChange={setSuccessRate}
                    options={successRates}
                  />
                </Field>
                <Field label="Purchased products">
                  <Popover open={productOpen} onOpenChange={setProductOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-between bg-background font-normal"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <PackageSearch className="h-4 w-4 text-muted-foreground" />
                          {selectedProducts.length
                            ? `${selectedProducts.length} selected`
                            : "Any product"}
                        </span>
                        <ChevronDown className="h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          value={productSearch}
                          onValueChange={setProductSearch}
                          placeholder="Search products..."
                        />
                        <CommandList>
                          <CommandEmpty>
                            {productsLoading ? "Loading products..." : "No products found"}
                          </CommandEmpty>
                          <CommandGroup>
                            {products.map((product) => (
                              <CommandItem
                                key={product._id}
                                value={product._id}
                                onSelect={() => toggleProduct(product)}
                              >
                                <Check
                                  className={cn(
                                    "h-4 w-4",
                                    selectedProducts.includes(product._id)
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {product.title}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </Field>
              </div>
              {selectedProducts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedProducts.map((id) => (
                    <Badge key={id} variant="secondary" className="gap-1 pr-1">
                      {productLabels[id] || "Selected product"}
                      <button
                        type="button"
                        className="rounded-sm p-0.5 hover:bg-muted-foreground/20"
                        onClick={() =>
                          toggleProduct({ _id: id, title: productLabels[id] || "" })
                        }
                        aria-label={`Remove ${productLabels[id] || "product"}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </Section>

            <Section title="Order totals">
              <div className="grid gap-3 sm:grid-cols-2">
                {metrics.map(({ key, label }) => (
                  <MetricFilter
                    key={key}
                    label={label}
                    state={metricValues[key]}
                    onEnter={apply}
                    onChange={(next) =>
                      setMetricValues((current) => ({ ...current, [key]: next }))
                    }
                  />
                ))}
              </div>
            </Section>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Applied filters */}
      {chips.length > 0 && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 border-t px-4 py-3 transition-opacity",
            isPending && "opacity-60",
          )}
        >
          <span className="text-xs font-medium text-muted-foreground">
            Applied:
          </span>
          {chips.map((chip) => (
            <Badge
              key={chip.key}
              variant="outline"
              className="gap-1 rounded-full bg-background py-1 pl-2.5 pr-1 font-normal"
            >
              {chip.label}
              <button
                type="button"
                disabled={isPending}
                onClick={() => removeParams(...chip.remove)}
                className="rounded-full p-0.5 hover:bg-muted"
                aria-label={`Remove filter ${chip.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground"
            onClick={clearAll}
            disabled={isPending}
          >
            Clear all
          </Button>
        </div>
      )}
    </Card>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h4>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}

function MetricFilter({
  label,
  state,
  onChange,
  onEnter,
}: {
  label: string;
  state: { value: string; operator: Operator };
  onChange: (value: { value: string; operator: Operator }) => void;
  onEnter: () => void;
}) {
  return (
    <Field label={label}>
      <div className="flex">
        <Select
          value={state.operator}
          onValueChange={(operator: Operator) => onChange({ ...state, operator })}
        >
          <SelectTrigger
            className="w-28 shrink-0 rounded-r-none border-r-0 bg-background"
            aria-label={`${label} comparison`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {operators.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="min-w-0 rounded-l-none bg-background"
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          placeholder="Any"
          value={state.value}
          onChange={(e) => onChange({ ...state, value: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && onEnter()}
          aria-label={label}
        />
      </div>
    </Field>
  );
}

function CompactSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className={cn("w-full bg-background", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}</SelectItem>
        {options.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
