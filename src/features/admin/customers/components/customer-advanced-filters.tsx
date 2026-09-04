"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Download,
  Loader2,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { useOrderStatuses } from "@/hooks/useOrderStatuses";

type Rule = { status: string; min?: number; max?: number };
type Product = { _id: string; title: string };
const fields = [
  ["min_orders", "Min total orders"],
  ["max_orders", "Max total orders"],
  ["min_order_amount", "Min total spend"],
  ["max_order_amount", "Max total spend"],
  ["min_average_order_value", "Min average value"],
  ["max_average_order_value", "Max average value"],
  ["min_courier_orders", "Min courier orders"],
  ["min_success_rate", "Min courier success %"],
  ["max_success_rate", "Max courier success %"],
] as const;

export function CustomerAdvancedFilters() {
  const router = useRouter(),
    searchParams = useSearchParams();
  const { statuses } = useOrderStatuses();
  const [open, setOpen] = useState(false),
    [exporting, setExporting] = useState(false),
    [status, setStatus] = useState(""),
    [operator, setOperator] = useState("gte"),
    [count, setCount] = useState("");
  const [search, setSearch] = useState(""),
    [products, setProducts] = useState<Product[]>([]),
    [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map(([key]) => [key, searchParams.get(key) || ""]),
    ),
  );
  const selected = (searchParams.get("product_ids") || "")
    .split(",")
    .filter(Boolean);
  const selectedLabels = useMemo<Record<string, string>>(() => {
    try {
      return JSON.parse(searchParams.get("product_labels") || "{}");
    } catch {
      return {};
    }
  }, [searchParams]);
  const rules = useMemo<Rule[]>(() => {
    try {
      return JSON.parse(searchParams.get("status_counts") || "[]");
    } catch {
      return [];
    }
  }, [searchParams]);
  const update = (fn: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(searchParams.toString());
    fn(p);
    p.delete("page");
    router.push(`?${p}`, { scroll: false });
  };
  useEffect(() => {
    const c = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const q = new URLSearchParams({ limit: "50", status: "active" });
        if (search.trim()) q.set("search", search.trim());
        const r = await fetch(`/api/admin/products?${q}`, { signal: c.signal });
        const json = await r.json();
        setProducts(json?.data?.products || []);
      } catch (e) {
        if ((e as Error).name !== "AbortError")
          toast.error("Could not load products");
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [search]);
  const toggle = (product: Product) =>
    update((p) => {
      const ids = new Set(
        (p.get("product_ids") || "").split(",").filter(Boolean),
      );
      const labels = { ...selectedLabels };
      if (ids.has(product._id)) {
        ids.delete(product._id);
        delete labels[product._id];
      } else {
        ids.add(product._id);
        labels[product._id] = product.title;
      }
      ids.size
        ? p.set("product_ids", [...ids].join(","))
        : p.delete("product_ids");
      ids.size
        ? p.set("product_labels", JSON.stringify(labels))
        : p.delete("product_labels");
    });
  const apply = () =>
    update((p) =>
      fields.forEach(([key]) =>
        draft[key] ? p.set(key, draft[key]) : p.delete(key),
      ),
    );
  const addRule = () => {
    if (!status || count === "")
      return toast.error("Select a status and enter a count");
    const n = Number(count),
      rule: Rule =
        operator === "eq"
          ? { status, min: n, max: n }
          : operator === "gte"
            ? { status, min: n }
            : { status, max: n };
    update((p) =>
      p.set(
        "status_counts",
        JSON.stringify([...rules.filter((r) => r.status !== status), rule]),
      ),
    );
    setCount("");
  };
  const removeRule = (slug: string) =>
    update((p) => {
      const left = rules.filter((r) => r.status !== slug);
      left.length
        ? p.set("status_counts", JSON.stringify(left))
        : p.delete("status_counts");
    });
  const exportData = async () => {
    setExporting(true);
    try {
      const p = new URLSearchParams(searchParams.toString());
      p.delete("page");
      p.delete("limit");
      const r = await fetch(`/api/admin/customers/export?${p}`);
      if (!r.ok) throw Error();
      const url = URL.createObjectURL(await r.blob()),
        a = document.createElement("a");
      a.href = url;
      a.download = `customers_export_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not export filtered customers");
    } finally {
      setExporting(false);
    }
  };
  return (
    <Card className="gap-2">
      <CardHeader className="flex-row items-center justify-between">
        <Button variant="ghost" onClick={() => setOpen((v) => !v)}>
          <SlidersHorizontal className="h-4 w-4" />
          Advanced analytics
        </Button>
        <Button variant="outline" disabled={exporting} onClick={exportData}>
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Export filtered XLSX
        </Button>
      </CardHeader>
      {open && (
        <CardContent className="space-y-4 border-t pt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {fields.map(([key, label]) => (
              <Input
                key={key}
                type="number"
                min={0}
                max={key.includes("success_rate") ? 100 : undefined}
                placeholder={label}
                value={draft[key]}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, [key]: e.target.value }))
                }
              />
            ))}
          </div>
          <section className="space-y-2 rounded-md border p-3">
            <p className="text-sm font-medium">Products</p>
            <div className="flex flex-wrap gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    Select products ({selected.length})
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Search products..."
                      value={search}
                      onValueChange={setSearch}
                    />
                    <CommandList>
                      <CommandEmpty>
                        {loading ? "Loading..." : "No products found"}
                      </CommandEmpty>
                      <CommandGroup>
                        {products.map((p) => (
                          <CommandItem
                            key={p._id}
                            value={p._id}
                            onSelect={() => toggle(p)}
                          >
                            <Check
                              className={
                                selected.includes(p._id)
                                  ? "opacity-100"
                                  : "opacity-0"
                              }
                            />
                            {p.title}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              {selected.length > 0 && (
                <Select
                  value={searchParams.get("product_match") || "any"}
                  onValueChange={(v) =>
                    update((p) => p.set("product_match", v))
                  }
                >
                  <SelectTrigger className="w-52">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Purchased any selected</SelectItem>
                    <SelectItem value="all">Purchased all selected</SelectItem>
                    <SelectItem value="none">
                      Never purchased selected
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            {selected.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selected.map((id) => (
                  <Badge key={id} variant="secondary">
                    {selectedLabels[id] ||
                      products.find((product) => product._id === id)?.title ||
                      "Selected product"}
                    <button
                      type="button"
                      className="ml-1"
                      aria-label="Remove product"
                      onClick={() =>
                        toggle({
                          _id: id,
                          title: selectedLabels[id] || "Selected product",
                        })
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </section>
          <section className="space-y-2 rounded-md border p-3">
            <p className="text-sm font-medium">Order status count</p>
            <p className="text-xs text-muted-foreground">
              Example: Delivered + At least + 8 finds customers with 8 or more
              delivered orders.
            </p>
            <div className="flex flex-wrap gap-2">
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-52">
                  <SelectValue placeholder="Choose status" />
                </SelectTrigger>
                <SelectContent>
                  {statuses
                    .filter((s) => s.isActive)
                    .map((s) => (
                      <SelectItem key={s.slug} value={s.slug}>
                        {s.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Select value={operator} onValueChange={setOperator}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="eq">Exactly</SelectItem>
                  <SelectItem value="gte">At least</SelectItem>
                  <SelectItem value="lte">At most</SelectItem>
                </SelectContent>
              </Select>
              <Input
                className="w-28"
                type="number"
                min={0}
                placeholder="Count"
                value={count}
                onChange={(e) => setCount(e.target.value)}
              />
              <Button variant="outline" onClick={addRule}>
                <Plus className="h-4 w-4" />
                Apply status filter
              </Button>
            </div>
            {rules.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {rules.map((r) => {
                  const label =
                      statuses.find((s) => s.slug === r.status)?.label ||
                      r.status,
                    condition =
                      r.min === r.max
                        ? `= ${r.min}`
                        : `${r.min != null ? `≥ ${r.min}` : ""}${r.max != null ? `≤ ${r.max}` : ""}`;
                  return (
                    <Badge key={r.status} variant="secondary">
                      {label} {condition}
                      <button
                        className="ml-1"
                        aria-label={`Remove ${label}`}
                        onClick={() => removeRule(r.status)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })}
              </div>
            )}
          </section>
          <div className="flex justify-end">
            <Button onClick={apply}>Apply advanced filters</Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
