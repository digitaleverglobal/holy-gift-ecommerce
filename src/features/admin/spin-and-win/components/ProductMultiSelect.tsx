"use client";

import { useEffect, useState } from "react";
import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

// ═══════════════════════════════════════════════════════════════
// PRODUCT MULTI-SELECT
// ═══════════════════════════════════════════════════════════════
// Picks products by name; stores their slugs, because the storefront
// routes are slug-based. Searching is done server-side, so the list is
// never capped by whatever happened to load first.

interface ProductOption {
  slug: string;
  title: string;
}

export function ProductMultiSelect({
  value,
  onChange,
}: {
  /** Selected product slugs. */
  value: string[];
  onChange: (slugs: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Slug → title for everything we've seen, so a selected chip stays
  // readable after the search results move on.
  const [titles, setTitles] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const search = query.trim();

    const timer = setTimeout(
      async () => {
        setIsLoading(true);
        setError(null);
        try {
          const params = new URLSearchParams({ status: "active", limit: "50" });
          if (search.length >= 2) params.set("search", search);

          const response = await fetch(
            `/api/admin/products?${params.toString()}`,
            { signal: controller.signal },
          );
          const json = await response.json();
          if (!response.ok || json?.success === false) {
            throw new Error(json?.error?.message || "Could not load products");
          }

          const list: ProductOption[] = (json?.data?.products || [])
            .filter((product: any) => product?.slug)
            .map((product: any) => ({
              slug: String(product.slug),
              title: String(product.title || product.slug),
            }));

          setProducts(list);
          setTitles((previous) => {
            const next = { ...previous };
            for (const product of list) next[product.slug] = product.title;
            return next;
          });
        } catch (caught) {
          if (!(caught instanceof DOMException && caught.name === "AbortError")) {
            setProducts([]);
            setError(
              caught instanceof Error
                ? caught.message
                : "Could not load products",
            );
          }
        } finally {
          setIsLoading(false);
        }
      },
      search.length >= 2 ? 400 : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const toggle = (slug: string) =>
    onChange(
      value.includes(slug)
        ? value.filter((item) => item !== slug)
        : [...value, slug],
    );

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            {value.length === 0
              ? "All products"
              : `${value.length} product${value.length === 1 ? "" : "s"} selected`}
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="w-[--radix-popover-trigger-width] p-0"
          align="start"
        >
          {/* Filtering happens on the server, so cmdk must not also filter. */}
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search products..."
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
              {isLoading && (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading products...
                </div>
              )}
              {!isLoading && products.length === 0 && (
                <CommandEmpty>
                  {error || "No active products found"}
                </CommandEmpty>
              )}
              {!isLoading && products.length > 0 && (
                <CommandGroup>
                  {products.map((product) => {
                    const selected = value.includes(product.slug);
                    return (
                      <CommandItem
                        key={product.slug}
                        value={product.slug}
                        onSelect={() => toggle(product.slug)}
                      >
                        <Check
                          className={`mr-2 h-4 w-4 ${
                            selected ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <span className="truncate">{product.title}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((slug) => (
            <Badge key={slug} variant="secondary" className="gap-1 pr-1">
              <span className="max-w-[12rem] truncate">
                {titles[slug] || slug}
              </span>
              <button
                type="button"
                onClick={() => toggle(slug)}
                aria-label={`Remove ${titles[slug] || slug}`}
                className="rounded-full p-0.5 transition hover:bg-background/60"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
