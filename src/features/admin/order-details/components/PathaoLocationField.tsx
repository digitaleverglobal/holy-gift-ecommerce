"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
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
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { getPathaoAccounts } from "../actions/sendToPathao";

export interface PathaoLocationValue {
  city_id: number;
  city_name: string;
  zone_id: number;
  zone_name: string;
  area_id: number | null;
  area_name: string;
}

interface Option {
  id: number;
  name: string;
}

interface SearchResult {
  city_id: number;
  city_name: string;
  zone_id: number;
  zone_name: string;
  area_id?: number;
  area_name?: string;
  label: string;
}

async function fetchLocations(params: Record<string, string | number>) {
  const query = new URLSearchParams(
    Object.entries(params).map(([key, value]) => [key, String(value)]),
  );
  const response = await fetch(`/api/admin/pathao/locations?${query}`);
  const result = await response.json();
  // sendResponse() replies with `status`, not `success`.
  if (result.status !== true) throw new Error(result.message || "Could not load Pathao locations");
  return result.data as Array<Record<string, any>>;
}

export function formatPathaoLocation(location?: PathaoLocationValue | null) {
  if (!location) return "n/a";
  return [location.area_name, location.zone_name, location.city_name]
    .filter(Boolean)
    .join(", ");
}

/** Searchable single-select used for city, zone and area. */
function LocationCombobox({
  label,
  required,
  placeholder,
  options,
  value,
  loading,
  disabled,
  onChange,
}: {
  label: string;
  required?: boolean;
  placeholder: string;
  options: Option[];
  value: number | null;
  loading?: boolean;
  disabled?: boolean;
  onChange: (option: Option | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.id === value);
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium text-gray-700">
        {label}
        {required && "*"}
      </Label>
      {/* modal: the list renders outside the Dialog, whose scroll lock would
          otherwise swallow wheel/touch scrolling and cut it off after ~9 rows. */}
      <Popover open={open} onOpenChange={setOpen} modal>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="w-full justify-between font-normal"
          >
            <span className="truncate">
              {loading ? "Loading..." : selected?.name || placeholder}
            </span>
            {loading ? (
              <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin opacity-50" />
            ) : (
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[260px] p-0" align="start">
          <Command>
            <CommandInput placeholder={`Search ${label.toLowerCase()}...`} />
            <CommandList>
              <CommandEmpty>No {label.toLowerCase()} found.</CommandEmpty>
              <CommandGroup>
                {!required && value !== null && (
                  <CommandItem
                    value="__none__"
                    onSelect={() => {
                      onChange(null);
                      setOpen(false);
                    }}
                  >
                    <span className="text-muted-foreground">None</span>
                  </CommandItem>
                )}
                {options.map((option) => (
                  <CommandItem
                    key={option.id}
                    value={`${option.name} ${option.id}`}
                    onSelect={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        option.id === value ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {option.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/**
 * "Pathao Location: … (Change)" under the address, with a dialog to pick
 * Pathao's city / zone / area. The selection is sent to Pathao as
 * recipient_city / recipient_zone / recipient_area. Hidden when no Pathao
 * account is active.
 */
export function PathaoLocationField({
  orderId,
  location,
  canEdit = true,
}: {
  orderId: string;
  location?: PathaoLocationValue | null;
  /** Hide the "(Change)" link; the current location still shows. */
  canEdit?: boolean;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [cities, setCities] = useState<Option[]>([]);
  const [zones, setZones] = useState<Option[]>([]);
  const [areas, setAreas] = useState<Option[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingZones, setLoadingZones] = useState(false);
  const [loadingAreas, setLoadingAreas] = useState(false);

  const [city, setCity] = useState<Option | null>(null);
  const [zone, setZone] = useState<Option | null>(null);
  const [area, setArea] = useState<Option | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const searchRequest = useRef(0);

  useEffect(() => {
    getPathaoAccounts().then((response) =>
      setEnabled((response?.data?.accounts || []).length > 0),
    );
  }, []);

  const loadZones = async (cityId: number) => {
    setLoadingZones(true);
    try {
      const data = await fetchLocations({ type: "zones", city_id: cityId });
      setZones(data.map((z) => ({ id: z.zone_id, name: String(z.zone_name).trim() })));
    } catch (error: any) {
      toast.error(error.message);
      setZones([]);
    } finally {
      setLoadingZones(false);
    }
  };

  const loadAreas = async (zoneId: number) => {
    setLoadingAreas(true);
    try {
      const data = await fetchLocations({ type: "areas", zone_id: zoneId });
      setAreas(data.map((a) => ({ id: a.area_id, name: String(a.area_name).trim() })));
    } catch (error: any) {
      toast.error(error.message);
      setAreas([]);
    } finally {
      setLoadingAreas(false);
    }
  };

  const openDialog = async () => {
    setOpen(true);
    setSearchText("");
    setResults([]);
    setCity(location ? { id: location.city_id, name: location.city_name } : null);
    setZone(location ? { id: location.zone_id, name: location.zone_name } : null);
    setArea(
      location?.area_id ? { id: location.area_id, name: location.area_name } : null,
    );
    if (cities.length === 0) {
      setLoadingCities(true);
      try {
        const data = await fetchLocations({ type: "cities" });
        setCities(data.map((c) => ({ id: c.city_id, name: c.city_name })));
      } catch (error: any) {
        toast.error(error.message);
      } finally {
        setLoadingCities(false);
      }
    }
    if (location) {
      loadZones(location.city_id);
      loadAreas(location.zone_id);
    }
  };

  // Debounced search across Pathao zones and areas.
  useEffect(() => {
    const text = searchText.trim();
    if (text.length < 2) {
      setResults([]);
      return;
    }
    const requestId = ++searchRequest.current;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = (await fetchLocations({ type: "search", q: text })) as SearchResult[];
        if (requestId === searchRequest.current) setResults(data);
      } catch (error: any) {
        if (requestId === searchRequest.current) toast.error(error.message);
      } finally {
        if (requestId === searchRequest.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  const pickSearchResult = (result: SearchResult) => {
    setCity({ id: result.city_id, name: result.city_name });
    setZone({ id: result.zone_id, name: result.zone_name });
    setArea(result.area_id ? { id: result.area_id, name: result.area_name || "" } : null);
    setSearchOpen(false);
    loadZones(result.city_id);
    loadAreas(result.zone_id);
  };

  const submit = async () => {
    if (!city || !zone) {
      toast.error("City and zone are required");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/pathao-location`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city_id: city.id, zone_id: zone.id, area_id: area?.id ?? null }),
      });
      const result = await response.json();
      if (result.status !== true) throw new Error(result.message || "Could not save Pathao location");
      toast.success("Pathao location updated");
      setOpen(false);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (!enabled) return null;

  return (
    <>
      <p className="text-sm text-gray-600">
        <span className="font-medium text-gray-700">Pathao Location:</span>{" "}
        {formatPathaoLocation(location)}{" "}
        {canEdit && (
          <button
            type="button"
            onClick={openDialog}
            className="text-blue-600 hover:text-blue-800 hover:underline"
          >
            (Change)
          </button>
        )}
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Update Pathao Location</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Search Areas</Label>
              <Popover open={searchOpen} onOpenChange={setSearchOpen} modal>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-full justify-between font-normal text-muted-foreground"
                  >
                    Search Areas
                    <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Type a zone or area, e.g. Uttara"
                      value={searchText}
                      onValueChange={setSearchText}
                    />
                    <CommandList>
                      {searching ? (
                        <div className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Searching Pathao locations...
                        </div>
                      ) : (
                        <CommandEmpty>
                          {searchText.trim().length < 2
                            ? "Type at least 2 letters"
                            : "No matching location"}
                        </CommandEmpty>
                      )}
                      <CommandGroup>
                        {results.map((result) => (
                          <CommandItem
                            key={`${result.zone_id}-${result.area_id ?? ""}`}
                            value={`${result.zone_id}-${result.area_id ?? ""}`}
                            onSelect={() => pickSearchResult(result)}
                          >
                            {result.label}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <LocationCombobox
                label="City"
                required
                placeholder="Select City"
                options={cities}
                value={city?.id ?? null}
                loading={loadingCities}
                onChange={(option) => {
                  setCity(option);
                  setZone(null);
                  setArea(null);
                  setZones([]);
                  setAreas([]);
                  if (option) loadZones(option.id);
                }}
              />
              <LocationCombobox
                label="Zones"
                required
                placeholder="Select Zone"
                options={zones}
                value={zone?.id ?? null}
                loading={loadingZones}
                disabled={!city}
                onChange={(option) => {
                  setZone(option);
                  setArea(null);
                  setAreas([]);
                  if (option) loadAreas(option.id);
                }}
              />
              <LocationCombobox
                label="Area"
                placeholder="Select Area"
                options={areas}
                value={area?.id ?? null}
                loading={loadingAreas}
                disabled={!zone}
                onChange={setArea}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving || !city || !zone}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
