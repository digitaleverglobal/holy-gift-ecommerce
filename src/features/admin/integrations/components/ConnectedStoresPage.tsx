"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Store,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface StoreRecord {
  _id: string;
  display_name: string;
  normalized_url: string;
  platform: "woocommerce" | "shopify" | "custom";
  status: string;
  is_active?: boolean;
  currency?: string;
  product_last_sync_at?: string;
  product_count: number;
  webhook_count: number;
  last_error_code?: string;
  last_error_message?: string;
}

interface ProductRecord {
  _id: string;
  external_product_id: string;
  name: string;
  sku?: string;
  product_type?: string;
  is_active?: boolean;
  images?: Array<{ src?: string }>;
  price?: number;
  regular_price?: number;
  stock_status?: string;
  stock_quantity?: number | null;
  last_synced_at?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

type Feedback = { tone: "success" | "error"; text: string } | null;
type Channel = StoreRecord["platform"];

const enabled = (item: { is_active?: boolean }) => item.is_active !== false;

function formatDate(value?: string) {
  if (!value) return "Not yet";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not yet" : date.toLocaleString();
}

function formatPrice(value?: number, currency = "BDT") {
  if (value === undefined) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function AvailabilityBadge({ active }: { active: boolean }) {
  return (
    <Badge
      variant="outline"
      className={
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-50 text-slate-600"
      }
    >
      {active ? "Active" : "Inactive"}
    </Badge>
  );
}

function ConnectionBadge({ status }: { status: string }) {
  const healthy = status === "active";
  const busy = status === "connecting" || status === "syncing";
  return (
    <Badge
      variant="outline"
      className={
        healthy
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : busy
            ? "border-blue-200 bg-blue-50 text-blue-700"
            : "border-amber-200 bg-amber-50 text-amber-700"
      }
    >
      {status.replaceAll("_", " ")}
    </Badge>
  );
}

export default function ConnectedStoresPage() {
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [loadingStores, setLoadingStores] = useState(true);
  const [channel, setChannel] = useState<Channel>("woocommerce");
  const [storeUrl, setStoreUrl] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [changingStoreId, setChangingStoreId] = useState<string | null>(null);
  const [syncingStoreId, setSyncingStoreId] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState<StoreRecord | null>(null);
  const [reconnectingStoreId, setReconnectingStoreId] = useState<string | null>(null);
  const [reconnectError, setReconnectError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<StoreRecord | null>(null);
  const [deletingStoreId, setDeletingStoreId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productPage, setProductPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 25,
    total: 0,
    pages: 0,
  });
  const [changingProductId, setChangingProductId] = useState<string | null>(
    null,
  );
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const hasBusyStore = stores.some(
    (store) => store.status === "connecting" || store.status === "syncing",
  );
  const selectedStorePlatform = stores.find(
    (store) => store._id === selectedStoreId,
  )?.platform;

  const loadStores = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/connected-stores", {
        cache: "no-store",
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to load connected stores");
      const next: StoreRecord[] = body.data || [];
      setStores(next);
      setSelectedStoreId((current) =>
        next.some((store) => store._id === current)
          ? current
          : (next[0]?._id ?? ""),
      );
    } catch (error) {
      setFeedback({
        tone: "error",
        text: error instanceof Error ? error.message : "Unable to load stores",
      });
    } finally {
      setLoadingStores(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    if (!selectedStoreId) {
      setProducts([]);
      setPagination({ page: 1, limit: 25, total: 0, pages: 0 });
      return;
    }
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams({
        page: String(productPage),
        limit: "25",
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (selectedStorePlatform === "custom")
        throw new Error("Custom catalog integration is not available yet");
      const resource =
        selectedStorePlatform === "shopify"
          ? "shopify-products"
          : "woocommerce-products";
      const response = await fetch(
        `/api/admin/connected-stores/${selectedStoreId}/${resource}?${params}`,
        { cache: "no-store" },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to load products");
      setProducts(body.data || []);
      setPagination(body.pagination);
    } catch (error) {
      setFeedback({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Unable to load products",
      });
    } finally {
      setLoadingProducts(false);
    }
  }, [
    debouncedSearch,
    productPage,
    selectedStoreId,
    selectedStorePlatform,
  ]);

  useEffect(() => {
    void loadStores();
    if (!hasBusyStore) return;
    const interval = window.setInterval(() => void loadStores(), 5_000);
    return () => window.clearInterval(interval);
  }, [hasBusyStore, loadStores]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setProductPage(1);
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => void loadProducts(), [loadProducts]);

  const selectedStore = stores.find((store) => store._id === selectedStoreId);
  const totals = useMemo(
    () => ({
      stores: stores.filter(enabled).length,
      products: stores.reduce(
        (sum, store) => sum + (store.product_count || 0),
        0,
      ),
    }),
    [stores],
  );

  async function connectStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (channel === "custom") return;
    setConnecting(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/admin/connected-stores/${channel}/connect`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            store_url: storeUrl,
            display_name: displayName || undefined,
          }),
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to connect store");
      window.location.assign(body.data.authorize_url);
    } catch (error) {
      setFeedback({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Unable to connect store",
      });
      setConnecting(false);
    }
  }

  async function setStoreActive(store: StoreRecord, isActive: boolean) {
    setChangingStoreId(store._id);
    try {
      const response = await fetch(`/api/admin/connected-stores/${store._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: isActive }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to update store");
      setStores((current) =>
        current.map((item) =>
          item._id === store._id ? { ...item, is_active: isActive } : item,
        ),
      );
      setFeedback({ tone: "success", text: body.message });
    } catch (error) {
      setFeedback({
        tone: "error",
        text: error instanceof Error ? error.message : "Unable to update store",
      });
    } finally {
      setChangingStoreId(null);
    }
  }

  async function syncProducts(store: StoreRecord) {
    setSyncingStoreId(store._id);
    try {
      const response = await fetch(
        `/api/admin/connected-stores/${store._id}/sync`,
        { method: "POST" },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to queue product sync");
      setFeedback({
        tone: "success",
        text: "Product synchronization has been queued.",
      });
    } catch (error) {
      setFeedback({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to queue product sync",
      });
    } finally {
      setSyncingStoreId(null);
    }
  }

  async function reconnectStore(store: StoreRecord) {
    if (store.platform === "custom" || reconnectingStoreId) return;
    setReconnectingStoreId(store._id);
    setReconnectError(null);
    try {
      const response = await fetch(
        `/api/admin/connected-stores/${store.platform}/connect`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            store_url: store.normalized_url,
            reconnect_store_id: store._id,
          }),
        },
      );
      const body = await response.json();
      if (!response.ok || !body.data?.authorize_url)
        throw new Error(body.message || "Unable to reconnect store");
      window.location.assign(body.data.authorize_url);
    } catch (error) {
      setReconnectError(error instanceof Error ? error.message : "Unable to reconnect store");
      setReconnectingStoreId(null);
      await loadStores();
    }
  }

  async function removeStore(store: StoreRecord) {
    setDeletingStoreId(store._id);
    try {
      const response = await fetch(`/api/admin/connected-stores/${store._id}`, {
        method: "DELETE",
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to remove store");
      setRemoving(null);
      setFeedback({
        tone: "success",
        text: `Store removed. ${body.data?.preserved_orders || 0} historical order(s) were preserved.`,
      });
      await loadStores();
    } catch (error) {
      setFeedback({
        tone: "error",
        text: error instanceof Error ? error.message : "Unable to remove store",
      });
      await loadStores();
    } finally {
      setDeletingStoreId(null);
    }
  }

  async function setProductActive(product: ProductRecord, isActive: boolean) {
    setChangingProductId(product._id);
    try {
      const resource = selectedStore?.platform === "shopify"
        ? "shopify-products"
        : "woocommerce-products";
      const response = await fetch(
        `/api/admin/connected-stores/${selectedStoreId}/${resource}/${product._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "set_active", is_active: isActive }),
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to update product");
      setProducts((current) =>
        current.map((item) =>
          item._id === product._id ? { ...item, is_active: isActive } : item,
        ),
      );
      setFeedback({ tone: "success", text: body.message });
    } catch (error) {
      setFeedback({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Unable to update product",
      });
    } finally {
      setChangingProductId(null);
    }
  }

  function editProduct(product: ProductRecord) {
    setEditing(product);
    setEditName(product.name);
    setEditPrice(String(product.price ?? product.regular_price ?? 0));
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const variable = editing.product_type === "variable";
    const price = Number(editPrice);
    if (!variable && (!Number.isFinite(price) || price < 0)) {
      setFeedback({ tone: "error", text: "Enter a valid non-negative price." });
      return;
    }
    setSavingProduct(true);
    try {
      const resource = selectedStore?.platform === "shopify"
        ? "shopify-products"
        : "woocommerce-products";
      const response = await fetch(
        `/api/admin/connected-stores/${selectedStoreId}/${resource}/${editing._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_details",
            name: editName,
            ...(variable ? {} : { price }),
          }),
        },
      );
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Unable to update product");
      setEditing(null);
      setFeedback({ tone: "success", text: body.message });
      await Promise.all([loadProducts(), loadStores()]);
    } catch (error) {
      setFeedback({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Unable to update product",
      });
    } finally {
      setSavingProduct(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Sales channels</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Commerce integrations
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Connect storefronts, control incoming orders, and manage mirrored
            products from one workspace.
          </p>
        </div>
        <div className="flex gap-6 text-sm">
          <div>
            <p className="text-muted-foreground">Order-enabled stores</p>
            <p className="text-xl font-semibold">{totals.stores}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Mirrored products</p>
            <p className="text-xl font-semibold">{totals.products}</p>
          </div>
        </div>
      </header>

      {feedback && (
        <Alert variant={feedback.tone === "error" ? "destructive" : "default"}>
          {feedback.tone === "success" ? <CheckCircle2 /> : <AlertCircle />}
          <AlertDescription>{feedback.text}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="stores" className="gap-5">
        <TabsList className="h-11 w-full justify-start rounded-none border-b bg-transparent p-0">
          <TabsTrigger
            value="stores"
            className="h-11 flex-none rounded-none border-x-0 border-t-0 px-5 data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none"
          >
            <Store /> Stores
          </TabsTrigger>
          <TabsTrigger
            value="products"
            className="h-11 flex-none rounded-none border-x-0 border-t-0 px-5 data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none"
          >
            <Boxes /> Products
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stores" className="space-y-5">
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Plus className="size-5" /> Add store
              </CardTitle>
              <CardDescription>
                Connect WooCommerce or Shopify stores. Custom channels remain
                reserved for the next integration phase.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={connectStore}
                className="grid gap-4 lg:grid-cols-[220px_1fr_1fr_auto] lg:items-start"
              >
                <div className="space-y-2">
                  <Label htmlFor="channel">Store type</Label>
                  <Select
                    value={channel}
                    onValueChange={(value) => setChannel(value as Channel)}
                  >
                    <SelectTrigger id="channel" className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="woocommerce">WooCommerce</SelectItem>
                      <SelectItem value="shopify">Shopify</SelectItem>
                      <SelectItem value="custom">
                        Custom · Coming soon
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="store-url">
                    {channel === "shopify" ? "Shopify domain" : "WordPress URL"}
                  </Label>
                  <Input
                    id="store-url"
                    className="h-10"
                    type={channel === "shopify" ? "text" : "url"}
                    placeholder={
                      channel === "shopify"
                        ? "your-store.myshopify.com"
                        : "https://your-store.com"
                    }
                    value={storeUrl}
                    onChange={(event) => setStoreUrl(event.target.value)}
                    disabled={channel === "custom"}
                    required={channel !== "custom"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="display-name">Display name</Label>
                  <Input
                    id="display-name"
                    className="h-10"
                    placeholder="Optional internal name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    disabled={channel === "custom"}
                  />
                </div>
                <Button
                  type="submit"
                  className="h-10 lg:mt-7"
                  disabled={connecting || channel === "custom"}
                >
                  {connecting ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <ExternalLink />
                  )}{" "}
                  Connect
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0 shadow-none">
            <CardHeader className="border-b py-5">
              <CardTitle className="text-lg">Connected stores</CardTitle>
              <CardDescription>
                Inactive stores continue catalog synchronization, but order
                webhooks are ignored.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Store</TableHead>
                    <TableHead>Connection</TableHead>
                    <TableHead>Order processing</TableHead>
                    <TableHead className="text-right">Products</TableHead>
                    <TableHead className="text-right">Webhooks</TableHead>
                    <TableHead>Last product sync</TableHead>
                    <TableHead className="w-16 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingStores ? (
                    Array.from({ length: 3 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={7}>
                          <Skeleton className="h-10 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : stores.length ? (
                    stores.map((store) => (
                      <TableRow key={store._id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                              <Boxes className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium">
                                {store.display_name}
                              </p>
                              <p className="max-w-64 truncate text-xs text-muted-foreground">
                                {store.normalized_url}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-72 space-y-1">
                            <ConnectionBadge status={store.status} />
                            {store.last_error_message ? (
                              <p className="text-xs text-destructive">
                                {store.last_error_message}
                              </p>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <AvailabilityBadge active={enabled(store)} />
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {store.product_count || 0}
                        </TableCell>
                        <TableCell className="text-right">
                          {store.webhook_count || 0}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatDate(store.product_last_sync_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={changingStoreId === store._id || reconnectingStoreId === store._id || deletingStoreId === store._id}
                                aria-label={`Actions for ${store.display_name}`}
                              >
                                {changingStoreId === store._id ? (
                                  <Loader2 className="animate-spin" />
                                ) : (
                                  <MoreHorizontal />
                                )}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem
                                onSelect={() =>
                                  void setStoreActive(store, !enabled(store))
                                }
                              >
                                {enabled(store) ? <PowerOff /> : <Power />}
                                {enabled(store)
                                  ? "Set order inactive"
                                  : "Set order active"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={syncingStoreId === store._id}
                                onSelect={() => void syncProducts(store)}
                              >
                                <RefreshCw
                                  className={
                                    syncingStoreId === store._id
                                      ? "animate-spin"
                                      : undefined
                                  }
                                />{" "}
                                Sync products
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={store.platform === "custom" || Boolean(reconnectingStoreId)}
                                onSelect={() => {
                                  setReconnectError(null);
                                  setReconnecting(store);
                                }}
                              >
                                <RefreshCw /> Reconnect store
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <a
                                  href={store.normalized_url}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <ExternalLink /> Open storefront
                                </a>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => setRemoving(store)}
                              >
                                <Trash2 /> Remove store
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center">
                        <Store className="mx-auto mb-2 size-8 text-muted-foreground" />
                        <p className="font-medium">No stores connected</p>
                        <p className="text-sm text-muted-foreground">
                          Add your first WooCommerce or Shopify store above.
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="products">
          <Card className="gap-0 overflow-hidden py-0 shadow-none">
            <CardHeader className="border-b py-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <CardTitle className="text-lg">Store products</CardTitle>
                  <CardDescription className="mt-1">
                    Inactive products remain synchronized, but new orders
                    containing them are not imported.
                  </CardDescription>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="space-y-1.5">
                    <Label htmlFor="product-store" className="text-xs">
                      Store
                    </Label>
                    <Select
                      value={selectedStoreId}
                      onValueChange={(value) => {
                        setSelectedStoreId(value);
                        setProductPage(1);
                      }}
                    >
                      <SelectTrigger
                        id="product-store"
                        className="w-full sm:w-64"
                      >
                        <SelectValue placeholder="Select a store" />
                      </SelectTrigger>
                      <SelectContent>
                        {stores.map((store) => (
                          <SelectItem key={store._id} value={store._id}>
                            {store.display_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="product-search" className="text-xs">
                      Search products
                    </Label>
                    <Input
                      id="product-search"
                      className="w-full sm:w-72"
                      placeholder="Title or SKU"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      disabled={!selectedStoreId}
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU / Type</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Order processing</TableHead>
                    <TableHead>Last sync</TableHead>
                    <TableHead className="w-16 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingProducts ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={7}>
                          <Skeleton className="h-11 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : products.length ? (
                    products.map((product) => (
                      <TableRow key={product._id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="size-10 overflow-hidden rounded-md border bg-muted">
                              {product.images?.[0]?.src ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={product.images[0].src}
                                  alt=""
                                  className="size-full object-cover"
                                />
                              ) : (
                                <Boxes className="m-2.5 size-5 text-muted-foreground" />
                              )}
                            </div>
                            <div>
                              <p className="max-w-80 font-medium">
                                {product.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {selectedStorePlatform === "shopify"
                                  ? "Shopify ID"
                                  : selectedStorePlatform === "woocommerce"
                                    ? "Woo ID"
                                    : "External ID"}{" "}
                                {product.external_product_id}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">{product.sku || "No SKU"}</p>
                          <p className="text-xs capitalize text-muted-foreground">
                            {product.product_type || "product"}
                          </p>
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatPrice(
                            product.price ?? product.regular_price,
                            selectedStore?.currency,
                          )}
                        </TableCell>
                        <TableCell>
                          <p className="text-sm capitalize">
                            {(product.stock_status || "unknown").replaceAll(
                              "_",
                              " ",
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {product.stock_quantity ?? "Not managed"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <AvailabilityBadge active={enabled(product)} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatDate(product.last_synced_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={changingProductId === product._id}
                                aria-label={`Actions for ${product.name}`}
                              >
                                {changingProductId === product._id ? (
                                  <Loader2 className="animate-spin" />
                                ) : (
                                  <MoreHorizontal />
                                )}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onSelect={() => editProduct(product)}
                              >
                                <Pencil /> Edit title and price
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() =>
                                  void setProductActive(
                                    product,
                                    !enabled(product),
                                  )
                                }
                              >
                                {enabled(product) ? <PowerOff /> : <Power />}
                                {enabled(product)
                                  ? "Set inactive"
                                  : "Set active"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="h-36 text-center">
                        <Boxes className="mx-auto mb-2 size-8 text-muted-foreground" />
                        <p className="font-medium">
                          {selectedStoreId
                            ? "No products found"
                            : "Select a store"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {selectedStoreId
                            ? "Try another search or run product sync from the Stores tab."
                            : "Choose a connected store to view its catalog."}
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {pagination.total
                  ? `${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total}`
                  : "0 products"}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={productPage <= 1 || loadingProducts}
                  onClick={() =>
                    setProductPage((page) => Math.max(1, page - 1))
                  }
                >
                  <ChevronLeft /> Previous
                </Button>
                <span className="min-w-16 text-center text-sm">
                  {pagination.page} / {Math.max(1, pagination.pages)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={productPage >= pagination.pages || loadingProducts}
                  onClick={() => setProductPage((page) => page + 1)}
                >
                  Next <ChevronRight />
                </Button>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent>
          <form onSubmit={saveProduct} className="space-y-5">
            <DialogHeader>
              <DialogTitle>
                Edit {selectedStore?.platform === "shopify" ? "Shopify" : "WooCommerce"} product
              </DialogTitle>
              <DialogDescription>
                Changes are sent to{" "}
                {selectedStore?.display_name || "the connected store"} and saved
                locally from the channel response.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="edit-name">Product title</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                required
                maxLength={200}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-price">Price</Label>
              <Input
                id="edit-price"
                type="number"
                min="0"
                step="0.01"
                value={editPrice}
                onChange={(event) => setEditPrice(event.target.value)}
                disabled={editing?.product_type === "variable"}
                required={editing?.product_type !== "variable"}
              />
              <p className="text-xs text-muted-foreground">
                {editing?.product_type === "variable"
                  ? "Variable pricing is controlled by variations; the title can still be changed."
                  : selectedStore?.platform === "shopify"
                    ? "This updates the price of the product's single Shopify variant."
                    : "This becomes the WooCommerce regular price and clears an existing sale price."}
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingProduct}>
                {savingProduct && <Loader2 className="animate-spin" />} Save to
                {selectedStore?.platform === "shopify" ? "Shopify" : "WooCommerce"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(reconnecting)}
        onOpenChange={(open) => {
          if (!open && !reconnectingStoreId) setReconnecting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Reconnect {reconnecting?.display_name || "this store"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              You will be taken to {reconnecting?.platform === "shopify" ? "Shopify" : "WooCommerce"} to
              authorize access again. After approval, we will repair missing or disabled
              webhooks, update the connection, refresh products, and enable order processing.
              Existing orders and product mappings will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {reconnectError && <p role="alert" className="text-sm text-destructive">{reconnectError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(reconnectingStoreId)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={Boolean(reconnectingStoreId)}
              onClick={(event) => {
                event.preventDefault();
                if (reconnecting) void reconnectStore(reconnecting);
              }}
            >
              {reconnectingStoreId && <Loader2 className="animate-spin" />}
              {reconnectingStoreId ? "Opening store…" : "Reconnect store"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {removing?.display_name || "this store"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Products, credentials, webhooks, payloads, and synchronization
              data for this connection will be permanently removed. Historical
              orders and their product snapshots remain intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deletingStoreId === removing?._id}
              onClick={(event) => {
                event.preventDefault();
                if (removing) void removeStore(removing);
              }}
            >
              {deletingStoreId === removing?._id && (
                <Loader2 className="animate-spin" />
              )}{" "}
              Remove store
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
