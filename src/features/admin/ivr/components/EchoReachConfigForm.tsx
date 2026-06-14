"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Phone, Save, Upload, Trash2, RefreshCw, Search, Music, Globe, Package, ChevronRight,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Image from "next/image";
import { getProductVariants } from "@/features/admin/order-details/server/getProductVarient";
import type { IProductVariantForModal } from "@/features/admin/order-details/types/product-variant";
import { getEffectivePrice, getProductImage } from "@/features/admin/order-details/types/product-variant";
import { getFullUrl } from "@/lib/uploadToCloud";
import { useDebounce } from "@/hook/useDebounce";

interface EchoReachConfig {
  enabled: boolean;
  email: string;
  password: string;
  vid: string;
  wait_sec: number;
  global_voice_id: number | null;
  global_voice_title: string | null;
  global_voice_file_url: string | null;
}

interface VoiceItem {
  id: number;
  title: string;
  voice_file: string;
  created_at: string;
}

interface ProductVoiceMapping {
  id: string;
  product_id: string;
  variant_id: string | null;
  product_name: string;
  variant_label: string;
  voice_id: number;
  voice_title: string;
  voice_file_url: string;
}

const DEFAULT_CONFIG: EchoReachConfig = {
  enabled: false,
  email: "",
  password: "",
  vid: "",
  wait_sec: 5,
  global_voice_id: null,
  global_voice_title: null,
  global_voice_file_url: null,
};

// ─────────────────────────────────────────
// Variant Picker Dialog (same style as AddProductModal)
// ─────────────────────────────────────────
function VariantPickerDialog({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (variant: IProductVariantForModal) => void;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [variants, setVariants] = useState<IProductVariantForModal[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 300);

  const loadVariants = useCallback(
    async (search: string, pageNum: number, append: boolean) => {
      setLoading(true);
      try {
        const result = await getProductVariants({ search, page: pageNum, limit: 20 });
        if (result.success && result.data) {
          setVariants((prev) => (append ? [...prev, ...result.data!] : result.data!));
          setHasMore(result.pagination?.hasNext ?? false);
        }
      } catch {
        toast.error("Failed to load products");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (open) {
      setPage(1);
      loadVariants(debouncedSearch, 1, false);
    }
  }, [open, debouncedSearch, loadVariants]);

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      const next = page + 1;
      setPage(next);
      loadVariants(debouncedSearch, next, true);
    }
  };

  const handleClose = () => {
    setSearchTerm("");
    setVariants([]);
    setPage(1);
    onClose();
  };

  const handleSelect = (variant: IProductVariantForModal) => {
    onSelect(variant);
    handleClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full md:max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Select Product Variant
          </DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search products by name, SKU, or barcode..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* List */}
        <div className="flex-1 border rounded-lg overflow-hidden min-h-0">
          <div className="p-3 border-b bg-gray-50">
            <h3 className="font-medium text-sm">
              Available Products ({variants.length})
            </h3>
          </div>
          <ScrollArea className="h-[400px]">
            <div className="p-2 space-y-2">
              {loading && variants.length === 0 ? (
                <div className="flex items-center justify-center p-8 text-gray-500">
                  Loading products...
                </div>
              ) : variants.length === 0 ? (
                <div className="flex items-center justify-center p-8 text-gray-500">
                  No products found
                </div>
              ) : (
                variants.map((variant) => (
                  <div
                    key={variant._id}
                    className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition-colors group"
                    onClick={() => handleSelect(variant)}
                  >
                    {/* Image */}
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
                      <Image
                        src={getFullUrl(getProductImage(variant)) || "/placeholder.svg"}
                        alt={variant.product?.title || variant.SKU}
                        fill
                        className="object-cover"
                        sizes="48px"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder.svg";
                        }}
                      />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-medium text-sm truncate">
                            {variant.product?.title || "Unknown Product"}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="outline" className="text-xs">
                              {variant.SKU}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              Stock: {variant.stock}
                            </span>
                            {variant.attributes?.map((attr) => (
                              <Badge key={attr._id} variant="secondary" className="text-xs">
                                {attr.item_name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-medium text-sm">
                            ৳{getEffectivePrice(variant).toLocaleString()}
                          </div>
                          {variant.special_price && variant.special_price > 0 && (
                            <div className="text-xs text-gray-400 line-through">
                              ৳{variant.regular_price.toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-blue-500 flex-shrink-0" />
                  </div>
                ))
              )}

              {hasMore && (
                <div className="flex justify-center p-3">
                  <Button
                    variant="outline"
                    onClick={handleLoadMore}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? "Loading..." : "Load More"}
                  </Button>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        <div className="flex justify-end pt-2 border-t">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────
// Audio Preview Component
// ─────────────────────────────────────────
function AudioPreview({ url, compact = false }: { url: string; compact?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  console.log("[AudioPreview] Rendering with URL:", url);
  console.log("[AudioPreview] Compact mode:", compact);

  const handleError = (e: React.SyntheticEvent<HTMLAudioElement, Event>) => {
    const audio = e.currentTarget;
    console.error("[AudioPreview] Audio error:", {
      url,
      error: audio.error,
      networkState: audio.networkState,
      readyState: audio.readyState,
      currentSrc: audio.currentSrc,
    });
    setLoading(false);
    setError("Unavailable to play");
  };

  if (error) {
    return (
      <div className="flex flex-col gap-1">
        <span className="inline-flex items-center gap-1 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-2 py-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          {error}
        </span>
        {!compact && (
          <span className="text-[10px] text-muted-foreground max-w-[200px]">
            The voice file may still be processing on EchoReach. Try refreshing in a few moments.
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative inline-flex items-center">
      {loading && (
        <span className="absolute inset-0 flex items-center pl-2 text-xs text-muted-foreground pointer-events-none">
          Loading…
        </span>
      )}
      <audio
        controls
        preload="metadata"
        src={url}
        className={compact ? "h-7 min-w-[180px]" : "h-8 min-w-[220px]"}
        onCanPlay={() => {
          console.log("[AudioPreview] Audio can play - URL:", url);
          setLoading(false);
        }}
        onLoadedMetadata={() => {
          console.log("[AudioPreview] Metadata loaded - URL:", url);
          setLoading(false);
        }}
        onError={handleError}
        onLoadStart={() => {
          console.log("[AudioPreview] Load started - URL:", url);
        }}
        onCanPlayThrough={() => {
          console.log("[AudioPreview] Can play through - URL:", url);
        }}
      />
    </div>
  );
}

// ─────────────────────────────────────────
// Main Form
// ─────────────────────────────────────────
export function EchoReachConfigForm() {
  const [config, setConfig] = useState<EchoReachConfig>(DEFAULT_CONFIG);
  const [isSaving, setIsSaving] = useState(false);
  const [voiceList, setVoiceList] = useState<VoiceItem[]>([]);
  const [isLoadingVoices, setIsLoadingVoices] = useState(false);
  const [mappings, setMappings] = useState<ProductVoiceMapping[]>([]);
  const [isLoadingMappings, setIsLoadingMappings] = useState(false);

  // Global voice upload state
  const [globalVoiceTitle, setGlobalVoiceTitle] = useState("");
  const [globalVoiceFile, setGlobalVoiceFile] = useState<File | null>(null);
  const [isUploadingGlobal, setIsUploadingGlobal] = useState(false);

  // Variant picker dialog
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<IProductVariantForModal | null>(null);

  // Voice assignment for selected variant
  const [mappingVoiceId, setMappingVoiceId] = useState<string>("");
  const [mappingVoiceFile, setMappingVoiceFile] = useState<File | null>(null);
  const [mappingVoiceTitle, setMappingVoiceTitle] = useState("");
  const [isSavingMapping, setIsSavingMapping] = useState(false);

  const fetchConfig = useCallback(async () => {
    console.log("[EchoReach Config] Fetching config...");
    try {
      const res = await fetch("/api/admin/ivr/echoreach/config");
      const data = await res.json();
      console.log("[EchoReach Config] Config response:", data);
      if (data.success) {
        setConfig(data.data);
        console.log("[EchoReach Config] Config set:", {
          enabled: data.data.enabled,
          global_voice_id: data.data.global_voice_id,
          global_voice_title: data.data.global_voice_title,
          global_voice_file_url: data.data.global_voice_file_url,
        });
      }
    } catch (error) {
      console.error("[EchoReach Config] Error fetching config:", error);
      toast.error("Failed to load EchoReach configuration");
    }
  }, []);

  const fetchMappings = useCallback(async () => {
    setIsLoadingMappings(true);
    try {
      const res = await fetch("/api/admin/ivr/echoreach/product-voice");
      const data = await res.json();
      if (data.success) setMappings(data.data);
    } catch {
      toast.error("Failed to load voice mappings");
    } finally {
      setIsLoadingMappings(false);
    }
  }, []);

  const fetchVoiceList = useCallback(async (): Promise<VoiceItem[]> => {
    console.log("[Voice List] Fetching voice list from EchoReach...");
    setIsLoadingVoices(true);
    try {
      const res = await fetch("/api/admin/ivr/echoreach/voice/list");
      const data = await res.json();
      console.log("[Voice List] Response:", data);
      if (data.success) {
        setVoiceList(data.data);
        console.log("[Voice List] Loaded", data.data.length, "voices");
        return data.data;
      } else {
        console.error("[Voice List] Error:", data.error);
        toast.error(data.error?.message || "Failed to load voice list");
        return [];
      }
    } catch (error) {
      console.error("[Voice List] Fetch error:", error);
      toast.error("Failed to load voice list");
      return [];
    } finally {
      setIsLoadingVoices(false);
    }
  }, []);

  useEffect(() => {
    console.log("[EchoReach Config Form] Component mounted, fetching initial data");
    fetchConfig();
    fetchMappings();
  }, [fetchConfig, fetchMappings]);

  useEffect(() => {
    console.log("[EchoReach Config Form] Config changed:", config);
  }, [config]);

  const handleSaveConfig = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/ivr/echoreach/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("EchoReach IVR configuration saved");
        if (config.enabled) toast.info("Legacy IVR has been automatically disabled");
      } else {
        toast.error(data.error?.message || "Failed to save configuration");
      }
    } catch {
      toast.error("Failed to save configuration");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadGlobalVoice = async () => {
    if (!globalVoiceTitle.trim() || !globalVoiceFile) {
      console.error("[Global Voice Upload] Missing title or file");
      toast.error("Please provide a title and select a voice file");
      return;
    }

    console.log("[Global Voice Upload] Starting upload:", {
      title: globalVoiceTitle,
      fileName: globalVoiceFile.name,
      fileSize: globalVoiceFile.size,
      fileType: globalVoiceFile.type,
    });

    setIsUploadingGlobal(true);
    try {
      const fd = new FormData();
      fd.append("title", globalVoiceTitle.trim());
      fd.append("voice_file", globalVoiceFile);
      fd.append("set_as_global", "true");

      console.log("[Global Voice Upload] Sending to API...");
      const res = await fetch("/api/admin/ivr/echoreach/voice/upload", { method: "POST", body: fd });
      const data = await res.json();

      console.log("[Global Voice Upload] Response:", data);

      if (data.success) {
        console.log("[Global Voice Upload] Upload successful:", {
          id: data.data.id,
          title: data.data.title,
          voice_file: data.data.voice_file,
        });

        toast.success("Global voice uploaded and set successfully");
        setConfig((prev) => ({
          ...prev,
          global_voice_id: data.data.id,
          global_voice_title: data.data.title,
          global_voice_file_url: data.data.voice_file,
        }));
        setGlobalVoiceTitle("");
        setGlobalVoiceFile(null);
        fetchVoiceList();
      } else {
        console.error("[Global Voice Upload] Upload failed:", data.error);
        toast.error(data.error?.message || "Upload failed");
      }
    } catch (error) {
      console.error("[Global Voice Upload] Exception:", error);
      toast.error("Upload failed");
    } finally {
      setIsUploadingGlobal(false);
    }
  };

  const handleSelectGlobalVoice = (voiceIdStr: string) => {
    console.log("[Global Voice Select] Selecting voice ID:", voiceIdStr);
    const voice = voiceList.find((v) => v.id.toString() === voiceIdStr);
    if (voice) {
      console.log("[Global Voice Select] Found voice:", voice);
      setConfig((prev) => ({
        ...prev,
        global_voice_id: voice.id,
        global_voice_title: voice.title,
        global_voice_file_url: voice.voice_file,
      }));
      console.log("[Global Voice Select] Config updated");
    } else {
      console.error("[Global Voice Select] Voice not found in list:", voiceIdStr);
    }
  };

  const handleVariantSelected = (variant: IProductVariantForModal) => {
    setSelectedVariant(variant);
    setMappingVoiceId("");
    setMappingVoiceFile(null);
    setMappingVoiceTitle("");
  };

  const handleSaveMapping = async () => {
    if (!selectedVariant) {
      toast.error("Select a product variant first");
      return;
    }

    let finalVoiceId: number | null = null;
    let finalVoiceTitle = "";
    let finalVoiceFileUrl = "";

    if (mappingVoiceId && mappingVoiceId !== "upload-new") {
      const voice = voiceList.find((v) => v.id.toString() === mappingVoiceId);
      if (voice) {
        finalVoiceId = voice.id;
        finalVoiceTitle = voice.title;
        finalVoiceFileUrl = voice.voice_file;
      }
    } else if (mappingVoiceFile && mappingVoiceTitle.trim()) {
      setIsSavingMapping(true);
      try {
        const fd = new FormData();
        fd.append("title", mappingVoiceTitle.trim());
        fd.append("voice_file", mappingVoiceFile);
        fd.append("set_as_global", "false");
        const res = await fetch("/api/admin/ivr/echoreach/voice/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!data.success) {
          toast.error(data.error?.message || "Voice upload failed");
          setIsSavingMapping(false);
          return;
        }
        finalVoiceId = data.data.id;
        finalVoiceTitle = data.data.title;

        // Refresh voice list to get the canonical URL from EchoReach
        const refreshedVoices = await fetchVoiceList();

        // Use the voice_file from the refreshed list for correct playback URL
        const refreshedVoice = refreshedVoices.find((v) => v.id === finalVoiceId);
        if (refreshedVoice) {
          finalVoiceFileUrl = refreshedVoice.voice_file;
        } else {
          finalVoiceFileUrl = data.data.voice_file;
        }
      } catch {
        toast.error("Voice upload failed");
        setIsSavingMapping(false);
        return;
      }
    } else {
      toast.error("Select an existing voice or upload a new one");
      return;
    }

    if (!finalVoiceId) {
      toast.error("Could not determine voice ID");
      setIsSavingMapping(false);
      return;
    }

    const variantLabel =
      selectedVariant.attributes && selectedVariant.attributes.length > 0
        ? selectedVariant.attributes.map((a) => a.item_name).join(" / ")
        : selectedVariant.SKU;

    try {
      const res = await fetch("/api/admin/ivr/echoreach/product-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: selectedVariant.product_id,
          variant_id: selectedVariant._id,
          product_name: selectedVariant.product?.title || selectedVariant.SKU,
          variant_label: variantLabel,
          voice_id: finalVoiceId,
          voice_title: finalVoiceTitle,
          voice_file_url: finalVoiceFileUrl,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Voice mapping saved");
        fetchMappings();
        setSelectedVariant(null);
        setMappingVoiceId("");
        setMappingVoiceFile(null);
        setMappingVoiceTitle("");
      } else {
        toast.error(data.error?.message || "Failed to save mapping");
      }
    } catch {
      toast.error("Failed to save mapping");
    } finally {
      setIsSavingMapping(false);
    }
  };

  const handleDeleteMapping = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/ivr/echoreach/product-voice/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        toast.success("Voice mapping removed");
        setMappings((prev) => prev.filter((m) => m.id !== id));
      } else {
        toast.error(data.error?.message || "Failed to delete mapping");
      }
    } catch {
      toast.error("Failed to delete mapping");
    }
  };

  return (
    <div className="space-y-6">
      {/* Variant Picker Dialog */}
      <VariantPickerDialog
        open={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelect={handleVariantSelected}
      />

      {/* ── Credentials ── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            EchoReach SSL Wireless Configuration
          </CardTitle>
          <CardDescription>
            Configure EchoReach IVR for automated order confirmation calls.
            Enabling this will disable the legacy IVR service.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="echoreach-enabled">Enable EchoReach IVR</Label>
              <p className="text-sm text-muted-foreground">
                Only one IVR service can be active at a time
              </p>
            </div>
            <Switch
              id="echoreach-enabled"
              checked={config.enabled}
              onCheckedChange={(checked) => setConfig({ ...config, enabled: checked })}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="echoreach-email">Email</Label>
              <Input
                id="echoreach-email"
                type="email"
                value={config.email}
                onChange={(e) => setConfig({ ...config, email: e.target.value })}
                placeholder="holygiftxyz@gmail.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="echoreach-password">Password</Label>
              <Input
                id="echoreach-password"
                type="password"
                value={config.password}
                onChange={(e) => setConfig({ ...config, password: e.target.value })}
                placeholder="Enter password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="echoreach-vid">VID</Label>
              <Input
                id="echoreach-vid"
                value={config.vid}
                onChange={(e) => setConfig({ ...config, vid: e.target.value })}
                placeholder="HLYGIFTHOLYGIFT0364"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="echoreach-wait">Wait Seconds</Label>
              <Input
                id="echoreach-wait"
                type="number"
                min={1}
                max={30}
                value={config.wait_sec}
                onChange={(e) => setConfig({ ...config, wait_sec: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSaveConfig} disabled={isSaving}>
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── Global Voice ── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Global Voice
          </CardTitle>
          <CardDescription>
            Used for all orders unless a product-specific voice is assigned.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Debug Info */}
          <div className="rounded-md bg-slate-950 text-slate-50 p-3 text-xs font-mono">
            <p className="font-semibold mb-2">Debug Info (config state):</p>
            <div className="space-y-1">
              <p>enabled: {String(config.enabled)}</p>
              <p>global_voice_id: {String(config.global_voice_id)}</p>
              <p>global_voice_title: {String(config.global_voice_title)}</p>
              <p className="break-all">global_voice_file_url: {String(config.global_voice_file_url)}</p>
            </div>
          </div>

          {config.global_voice_id && (
            <div className="rounded-lg border p-3 bg-muted/40 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Current global voice</p>
                <p className="text-sm text-muted-foreground">
                  ID: {config.global_voice_id} — {config.global_voice_title}
                </p>
              </div>
              {config.global_voice_file_url ? (
                <AudioPreview
                  url={`/api/admin/ivr/echoreach/voice/proxy?url=${encodeURIComponent(config.global_voice_file_url)}`}
                />
              ) : (
                <span className="text-xs text-amber-600">No voice file URL available</span>
              )}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>Select from Voice Studio</Label>
              <Button type="button" variant="ghost" size="sm" onClick={fetchVoiceList} disabled={isLoadingVoices}>
                <RefreshCw className={`h-3 w-3 ${isLoadingVoices ? "animate-spin" : ""}`} />
              </Button>
            </div>
            {voiceList.length > 0 && (
              <Select onValueChange={handleSelectGlobalVoice}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a voice..." />
                </SelectTrigger>
                <SelectContent>
                  {voiceList.map((v) => (
                    <SelectItem key={v.id} value={v.id.toString()}>
                      {v.title} (ID: {v.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="relative flex items-center gap-2">
            <div className="flex-1 border-t" />
            <span className="text-xs text-muted-foreground px-2">or upload new</span>
            <div className="flex-1 border-t" />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="global-voice-title">Voice Title</Label>
              <Input
                id="global-voice-title"
                value={globalVoiceTitle}
                onChange={(e) => setGlobalVoiceTitle(e.target.value)}
                placeholder="e.g., Order Confirmation Bengali"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="global-voice-file">Voice File (.wav)</Label>
              <Input
                id="global-voice-file"
                type="file"
                accept=".wav,audio/*"
                onChange={(e) => setGlobalVoiceFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          <Button
            type="button"
            onClick={handleUploadGlobalVoice}
            disabled={isUploadingGlobal || !globalVoiceTitle || !globalVoiceFile}
          >
            <Upload className="h-4 w-4 mr-2" />
            {isUploadingGlobal ? "Uploading..." : "Upload & Set as Global"}
          </Button>
        </CardContent>
      </Card>

      {/* ── Product Variant Voice Mapping ── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Music className="h-5 w-5" />
            Product Variant Voice Mapping
          </CardTitle>
          <CardDescription>
            Assign a specific voice to a product variant. Used when a single-product order
            is placed for that variant instead of the global voice.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">

          {/* ── Add new mapping ── */}
          <div className="rounded-lg border p-4 space-y-4">
            <p className="text-sm font-medium">Add New Mapping</p>

            {/* Step 1: Select variant */}
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Step 1 — Select product variant</Label>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => setIsPickerOpen(true)}
              >
                <Package className="h-4 w-4 text-muted-foreground" />
                {selectedVariant
                  ? selectedVariant.product?.title
                  : "Click to select a product variant..."}
                {selectedVariant && (
                  <Badge variant="secondary" className="ml-auto text-xs">
                    {selectedVariant.SKU}
                  </Badge>
                )}
              </Button>

              {/* Selected variant card */}
              {selectedVariant && (
                <div className="flex items-center gap-3 p-3 border rounded-lg bg-blue-50 border-blue-200">
                  <div className="relative w-10 h-10 rounded overflow-hidden border flex-shrink-0">
                    <Image
                      src={getFullUrl(getProductImage(selectedVariant)) || "/placeholder.svg"}
                      alt={selectedVariant.product?.title || selectedVariant.SKU}
                      fill
                      className="object-cover"
                      sizes="40px"
                      onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {selectedVariant.product?.title || "Unknown"}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <Badge variant="outline" className="text-xs">{selectedVariant.SKU}</Badge>
                      {selectedVariant.attributes?.map((a) => (
                        <Badge key={a._id} variant="secondary" className="text-xs">{a.item_name}</Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground"
                    onClick={() => setIsPickerOpen(true)}
                  >
                    Change
                  </Button>
                </div>
              )}
            </div>

            {/* Step 2: Assign voice — only show when variant selected */}
            {selectedVariant && (
              <div className="space-y-3">
                <Label className="text-xs text-muted-foreground">Step 2 — Assign voice</Label>

                {/* Pick from existing */}
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    {voiceList.length > 0 ? (
                      <Select
                        value={mappingVoiceId}
                        onValueChange={(v) => {
                          setMappingVoiceId(v);
                          setMappingVoiceFile(null);
                          setMappingVoiceTitle("");
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select from Voice Studio..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="upload-new">— Upload new voice instead —</SelectItem>
                          {voiceList.map((v) => (
                            <SelectItem key={v.id} value={v.id.toString()}>
                              {v.title} (ID: {v.id})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Button type="button" variant="outline" size="sm" onClick={fetchVoiceList} disabled={isLoadingVoices}>
                        <RefreshCw className={`h-3 w-3 mr-1 ${isLoadingVoices ? "animate-spin" : ""}`} />
                        Load voices from EchoReach
                      </Button>
                    )}
                  </div>
                </div>

                {/* Upload new */}
                {(!mappingVoiceId || mappingVoiceId === "upload-new") && (
                  <div className="grid gap-2 md:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Title</Label>
                      <Input
                        value={mappingVoiceTitle}
                        onChange={(e) => setMappingVoiceTitle(e.target.value)}
                        placeholder="Voice title"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Voice File (.wav)</Label>
                      <Input
                        type="file"
                        accept=".wav,audio/*"
                        onChange={(e) => setMappingVoiceFile(e.target.files?.[0] || null)}
                        className="h-8 text-sm"
                      />
                    </div>
                  </div>
                )}

                <Button
                  type="button"
                  onClick={handleSaveMapping}
                  disabled={isSavingMapping}
                  size="sm"
                >
                  <Save className="h-3 w-3 mr-1" />
                  {isSavingMapping ? "Saving..." : "Save Mapping"}
                </Button>
              </div>
            )}
          </div>

          {/* ── Mappings table ── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium">Current Mappings</p>
              <Button type="button" variant="ghost" size="sm" onClick={fetchMappings} disabled={isLoadingMappings}>
                <RefreshCw className={`h-3 w-3 ${isLoadingMappings ? "animate-spin" : ""}`} />
              </Button>
            </div>

            {mappings.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6 border rounded-md">
                No voice mappings configured yet.
              </p>
            ) : (
              <div className="border rounded-md overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Variant</TableHead>
                      <TableHead>Voice ID</TableHead>
                      <TableHead>Voice Title</TableHead>
                      <TableHead>Preview</TableHead>
                      <TableHead className="w-16">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mappings.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="text-sm font-medium">{m.product_name}</TableCell>
                        <TableCell className="text-sm">{m.variant_label}</TableCell>
                        <TableCell className="text-sm">{m.voice_id}</TableCell>
                        <TableCell className="text-sm">{m.voice_title}</TableCell>
                        <TableCell>
                          {m.voice_file_url && (
                            <AudioPreview
                              url={`/api/admin/ivr/echoreach/voice/proxy?url=${encodeURIComponent(m.voice_file_url)}`}
                              compact
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => handleDeleteMapping(m.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
