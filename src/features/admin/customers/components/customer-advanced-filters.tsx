"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, Check, Filter, Loader2, PackageSearch, RotateCcw, Search, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";

type Option = { _id: string; name?: string; title?: string };
type Product = { _id: string; title: string };
type Operator = "eq" | "gte" | "lte";
type MetricKey = "orders" | "delivered_orders" | "order_quantity" | "delivered_quantity";
type MetricState = Record<MetricKey, { value: string; operator: Operator }>;

const metrics: Array<{ key: MetricKey; label: string }> = [
  { key: "orders", label: "Number of orders" },
  { key: "delivered_orders", label: "Delivered/completed orders" },
  { key: "order_quantity", label: "Number of ordered items" },
  { key: "delivered_quantity", label: "Delivered/completed quantity" },
];
const operators = [
  { value: "eq", label: "Equal to" },
  { value: "gte", label: "Greater than or equal" },
  { value: "lte", label: "Less than or equal" },
];
const successRates = ["100", "90", "80", "70", "60", "50", "40", "30", "20", "10"];

function readMetric(params: URLSearchParams, key: MetricKey) {
  const min = params.get(`min_${key}`) || "";
  const max = params.get(`max_${key}`) || "";
  if (min && max && min === max) return { value: min, operator: "eq" as Operator };
  if (min) return { value: min, operator: "gte" as Operator };
  if (max) return { value: max, operator: "lte" as Operator };
  return { value: "", operator: "gte" as Operator };
}

export function CustomerAdvancedFilters({ customerTags }: { customerTags: Option[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { statuses } = useOrderStatuses();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [level, setLevel] = useState(searchParams.get("level") || "all");
  const [successRate, setSuccessRate] = useState(searchParams.get("courier_success_rate") || "all");
  const [status, setStatus] = useState(searchParams.get("order_status_filter") || "all");
  const [source, setSource] = useState(searchParams.get("order_source_filter") || "all");
  const [tag, setTag] = useState(searchParams.get("tag") || "all");
  const [metricValues, setMetricValues] = useState<MetricState>(() =>
    Object.fromEntries(metrics.map(({ key }) => [key, readMetric(searchParams, key)])) as MetricState,
  );
  const [sources, setSources] = useState<Option[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState(() =>
    (searchParams.get("product_ids") || "").split(",").filter(Boolean),
  );
  const [productLabels, setProductLabels] = useState<Record<string, string>>(() => {
    try { return JSON.parse(searchParams.get("product_labels") || "{}"); } catch { return {}; }
  });

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    setLevel(searchParams.get("level") || "all");
    setSuccessRate(searchParams.get("courier_success_rate") || "all");
    setStatus(searchParams.get("order_status_filter") || "all");
    setSource(searchParams.get("order_source_filter") || "all");
    setTag(searchParams.get("tag") || "all");
    setMetricValues(
      Object.fromEntries(
        metrics.map(({ key }) => [key, readMetric(searchParams, key)]),
      ) as MetricState,
    );
    setSelectedProducts(
      (searchParams.get("product_ids") || "").split(",").filter(Boolean),
    );
    try {
      setProductLabels(JSON.parse(searchParams.get("product_labels") || "{}"));
    } catch {
      setProductLabels({});
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/order-source").then((r) => r.json()).then((body) => {
      if (active) setSources(body?.data?.orderSources || body?.data || []);
    }).catch(() => toast.error("Could not load order sources"))
      .finally(() => active && setOptionsLoading(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setProductsLoading(true);
      try {
        const query = new URLSearchParams({ limit: "50", status: "active" });
        if (productSearch.trim()) query.set("search", productSearch.trim());
        const response = await fetch(`/api/admin/products?${query}`, { signal: controller.signal });
        const body = await response.json();
        setProducts(body?.data?.products || []);
      } catch (error) {
        if ((error as Error).name !== "AbortError") toast.error("Could not load products");
      } finally { setProductsLoading(false); }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [productSearch]);

  const activeCount = useMemo(() => [
    search, level !== "all", successRate !== "all", status !== "all",
    source !== "all", tag !== "all", ...metrics.map(({ key }) => metricValues[key].value),
    selectedProducts.length,
  ].filter(Boolean).length, [search, level, successRate, status, source, tag, metricValues, selectedProducts]);

  const apply = () => {
    const params = new URLSearchParams();
    ["limit", "sort", "order"].forEach((key) => {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    });
    if (search.trim()) params.set("search", search.trim());
    if (level !== "all") params.set("level", level);
    if (successRate !== "all") params.set("courier_success_rate", successRate);
    if (status !== "all") params.set("order_status_filter", status);
    if (source !== "all") params.set("order_source_filter", source);
    if (tag !== "all") params.set("tag", tag);
    metrics.forEach(({ key }) => {
      const { value, operator } = metricValues[key];
      if (!value) return;
      if (operator === "eq") {
        params.set(`min_${key}`, value); params.set(`max_${key}`, value);
      } else params.set(`${operator === "gte" ? "min" : "max"}_${key}`, value);
    });
    if (selectedProducts.length) {
      params.set("product_ids", selectedProducts.join(","));
      params.set("product_labels", JSON.stringify(productLabels));
    }
    startTransition(() => router.push(`?${params.toString()}`, { scroll: false }));
  };

  const reset = () => {
    setSearch(""); setLevel("all"); setSuccessRate("all"); setStatus("all");
    setSource("all"); setTag("all"); setSelectedProducts([]); setProductLabels({});
    setMetricValues(Object.fromEntries(metrics.map(({ key }) => [key, { value: "", operator: "gte" }])) as MetricState);
    startTransition(() => router.push("/admin/customer-management/customers", { scroll: false }));
  };

  const toggleProduct = (product: Product) => {
    setSelectedProducts((current) => current.includes(product._id)
      ? current.filter((id) => id !== product._id) : [...current, product._id]);
    setProductLabels((current) => ({ ...current, [product._id]: product.title }));
  };

  return (
    <Card className="gap-0">
      <CardHeader className="flex-row items-center justify-between border-b pb-4">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5" /><h3 className="font-semibold">Customer filters</h3>
          {activeCount > 0 && <Badge variant="secondary">{activeCount} selected</Badge>}
        </div>
        <Button variant="outline" size="sm" onClick={reset} disabled={isPending}>
          <RotateCcw className="h-4 w-4" />Reset
        </Button>
      </CardHeader>
      <CardContent className={`relative space-y-6 pt-5 transition-opacity ${isPending ? "pointer-events-none opacity-60" : ""}`}>
        {isPending && <div className="absolute inset-0 z-10 flex items-center justify-center rounded-b-xl bg-background/40"><div className="flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm font-medium shadow-sm"><Loader2 className="h-4 w-4 animate-spin" />Filtering customers...</div></div>}

        <FilterGroup icon={<UserRound className="h-4 w-4" />} title="Customer information" description="Find customers by identity, level, or delivery performance.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Customer name or number">
            <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && apply()} placeholder="Name, phone or alternative phone" />
            </div>
          </Field>
          <FilterSelect label="Customer level" value={level} onChange={setLevel} options={[
            { value: "0", label: "New (0 completed)" }, { value: "1", label: "Regular (1 completed)" },
            { value: "2", label: "Silver (2–5 completed)" }, { value: "3", label: "Gold (6–10 completed)" },
            { value: "4", label: "Platinum (11+ completed)" }, { value: "-1", label: "Fraud risk" },
          ]} />
          <FilterSelect label="Courier success rate" value={successRate} onChange={setSuccessRate} options={successRates.map((rate) => ({ value: rate === "100" ? "100" : `gt_${rate}`, label: rate === "100" ? "Exactly 100%" : `Above ${rate}%` }))} />
        </div>
        </FilterGroup>

        <FilterGroup icon={<BarChart3 className="h-4 w-4" />} title="Order statistics" description="Enter a number and choose how customer totals should compare.">
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {metrics.map(({ key, label }) => <MetricFilter key={key} label={label} state={metricValues[key]} onChange={(next) => setMetricValues((current) => ({ ...current, [key]: next }))} />)}
        </div>
        </FilterGroup>

        <FilterGroup icon={<PackageSearch className="h-4 w-4" />} title="Order details" description="Filter customers by attributes of their orders and products.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <FilterSelect label="Order source" value={source} onChange={setSource} loading={optionsLoading} options={sources.map((item) => ({ value: item._id, label: item.name || item.title || item._id }))} />
          <FilterSelect label="Order status" value={status} onChange={setStatus} options={statuses.filter((item) => item.isActive).map((item) => ({ value: item.slug, label: item.label }))} />
          <FilterSelect label="Customer tag" value={tag} onChange={setTag} options={[{ value: "no_tag", label: "No tag" }, ...customerTags.map((item) => ({ value: item._id, label: item.name || item.title || item._id }))]} />
        </div>

        <Field label="Purchased product">
          <Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start md:w-80" disabled={productsLoading && products.length === 0}>{productsLoading && products.length === 0 ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageSearch className="h-4 w-4" />}Select products ({selectedProducts.length})</Button></PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="start"><Command shouldFilter={false}><CommandInput value={productSearch} onValueChange={setProductSearch} placeholder="Search products..." /><CommandList>
              <CommandEmpty>{productsLoading ? "Loading products..." : "No products found"}</CommandEmpty><CommandGroup>{products.map((product) => <CommandItem key={product._id} value={product._id} onSelect={() => toggleProduct(product)}><Check className={selectedProducts.includes(product._id) ? "opacity-100" : "opacity-0"} />{product.title}</CommandItem>)}</CommandGroup>
            </CommandList></Command></PopoverContent>
          </Popover>
          {selectedProducts.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{selectedProducts.map((id) => <Badge key={id} variant="secondary">{productLabels[id] || "Selected product"}<button type="button" className="ml-1" onClick={() => toggleProduct({ _id: id, title: productLabels[id] || "Selected product" })} aria-label="Remove product"><X className="h-3 w-3" /></button></Badge>)}</div>}
        </Field>
        </FilterGroup>

        <div className="flex justify-end"><Button onClick={apply} disabled={isPending || optionsLoading}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Filter className="h-4 w-4" />}
          {isPending ? "Loading customers..." : "Apply filters"}
        </Button></div>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-2"><label className="text-sm font-medium">{label}</label>{children}</div>;
}

function FilterGroup({ icon, title, description, children }: { icon: React.ReactNode; title: string; description: string; children: React.ReactNode }) {
  return <section className="space-y-4 rounded-xl border bg-muted/20 p-4"><div className="flex items-start gap-2"><div className="mt-0.5 rounded-md bg-primary/10 p-2 text-primary">{icon}</div><div><h4 className="text-sm font-semibold">{title}</h4><p className="text-xs text-muted-foreground">{description}</p></div></div>{children}</section>;
}

function MetricFilter({ label, state, onChange }: { label: string; state: { value: string; operator: Operator }; onChange: (value: { value: string; operator: Operator }) => void }) {
  return <Field label={label}><div className="grid grid-cols-[minmax(80px,1fr)_minmax(150px,1.4fr)] gap-2"><Input className="min-w-0" type="number" min={0} step={1} inputMode="numeric" placeholder="Number" value={state.value} onChange={(e) => onChange({ ...state, value: e.target.value })} />
    <Select value={state.operator} onValueChange={(operator: Operator) => onChange({ ...state, operator })}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{operators.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select>
  </div></Field>;
}

function FilterSelect({ label, value, onChange, options, loading = false }: { label: string; value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }>; loading?: boolean }) {
  return <Field label={label}><Select value={value} onValueChange={onChange} disabled={loading}><SelectTrigger className="w-full"><SelectValue placeholder={loading ? "Loading..." : "Select"} /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem>{options.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></Field>;
}
