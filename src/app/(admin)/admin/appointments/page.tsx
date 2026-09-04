"use client";

import React, { useEffect, useState } from "react";
import type { DateRange } from "react-day-picker";
import { CalendarRange, Trash2, X } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { usePermission } from "@/hook/usePermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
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

function toDateInputValue(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

type Appointment = any;

export default function AppointmentsPage() {
  const { hasPermission: hasPermFn, isInitialized: permsInitialized } = usePermission();
  const hasPermission = hasPermFn(PERMISSIONS.APPOINTMENT.VIEW as any);
  const canCreate = hasPermFn(PERMISSIONS.APPOINTMENT.CREATE as any);
  const canExport = hasPermFn(PERMISSIONS.APPOINTMENT.EXPORT as any);
  const canSettings = hasPermFn(PERMISSIONS.APPOINTMENT.SETTINGS as any);
  const canDelete = hasPermFn(PERMISSIONS.APPOINTMENT.DELETE as any);

  // While permissions are still initializing, show action buttons to avoid hiding them during load.
  const showCreateButton = permsInitialized ? canCreate : true;
  const showExportButton = permsInitialized ? canExport : true;
  const showSettingsButton = permsInitialized ? canSettings : true;

  // if (!hasPermission) return <AccessDenied />;

  const breadcrumbs = [
    { label: "Admin", href: "/admin/dashboard" },
    { label: "Appointments", href: "/admin/appointments" },
  ];

  const today = new Date();
  const [startDate, setStartDate] = useState<string>(toDateInputValue(today));
  const [endDate, setEndDate] = useState<string>(toDateInputValue(today));
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: today,
    to: today,
  });
  const [search, setSearch] = useState("");
  const [data, setData] = useState<Appointment[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    appointment_date: toDateInputValue(today),
    serial: "",
    payment: "",
    note: "",
  });
  const [setting, setSetting] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showEdit, setShowEdit] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "", appointment_date: "", payment: "", note: "" });
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const showDeleteButton = permsInitialized ? canDelete : true;

  const applyDateRange = (range?: DateRange) => {
    setDateRange(range);
    if (!range?.from) {
      const defaultDate = new Date();
      setStartDate(toDateInputValue(defaultDate));
      setEndDate(toDateInputValue(defaultDate));
      return;
    }
    setStartDate(toDateInputValue(range.from));
    setEndDate(toDateInputValue(range.to || range.from));
  };

  async function fetchData() {
    const s = new URLSearchParams();
    s.set("page", String(page));
    s.set("pageSize", String(pageSize));
    s.set("startDate", startDate);
    const e = new Date(endDate);
    e.setDate(e.getDate() + 1);
    s.set("endDate", e.toISOString());
    if (search) s.set("search", search);

    const res = await fetch(`/api/admin/appointments?${s.toString()}`);
    const json = await res.json();
    if (json.success) {
      setData(json.data);
      setTotal(json.total || 0);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, startDate, endDate, search]);

  useEffect(() => {
    fetchSetting();
  }, []);

  async function fetchSetting() {
    const res = await fetch(`/api/admin/appointments/settings`);
    const json = await res.json();
    if (json.success) setSetting(json.data);
  }

  function resetFilters() {
    const defaultDate = new Date();
    setDateRange({ from: defaultDate, to: defaultDate });
    setStartDate(toDateInputValue(defaultDate));
    setEndDate(toDateInputValue(defaultDate));
    setSearch("");
    setPage(1);
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAll() {
    if (selectedIds.length === data.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(data.map((d: any) => d._id));
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/appointments`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    const json = await res.json();
    if (json.success) {
      setDeleteTargetId(null);
      fetchData();
    } else alert(json.message || "Failed to delete");
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) return;
    const res = await fetch(`/api/admin/appointments`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: selectedIds }) });
    const json = await res.json();
    if (json.success) {
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      fetchData();
    } else alert(json.message || "Failed to delete selected");
  }

  function openEdit(appointment: Appointment) {
    setEditingAppointment(appointment);
    setEditForm({
      name: appointment.name || "",
      phone: appointment.phone || "",
      appointment_date: appointment.appointment_date ? toDateInputValue(new Date(appointment.appointment_date)) : toDateInputValue(new Date()),
      payment: appointment.payment || "",
      note: appointment.note || "",
    });
    setShowEdit(true);
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAppointment) return;
    const res = await fetch(`/api/admin/appointments`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editingAppointment._id, ...editForm }) });
    const json = await res.json();
    if (json.success) {
      setShowEdit(false);
      setEditingAppointment(null);
      fetchData();
    } else alert(json.message || "Failed to update");
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/admin/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (json.success) {
      setShowCreate(false);
      setForm({
        name: "",
        phone: "",
        appointment_date: new Date().toISOString().slice(0, 10),
        serial: "",
        payment: "",
        note: "",
      });
      fetchData();
    } else {
      alert(json.message || "Failed");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/admin/appointments/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(setting),
    });
    const json = await res.json();
    if (json.success) {
      setShowSettings(false);
      fetchSetting();
    } else alert("Failed to save");
  }

  function exportCsv() {
    const s = new URLSearchParams();
    s.set("startDate", startDate);
    const e = new Date(endDate);
    e.setDate(e.getDate() + 1);
    s.set("endDate", e.toISOString());
    if (search) s.set("search", search);
    s.set("export", "csv");
    window.location.href = `/api/admin/appointments?${s.toString()}`;
  }

  return (
    <div className="container mx-auto py-6">
      <StrictUserPermissionsWrapper permission={PERMISSIONS.APPOINTMENT.VIEW}>
        <Breadcrumbs items={breadcrumbs} />

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b bg-slate-50 px-5 py-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Appointments</p>
                <h1 className="text-2xl font-bold text-slate-900">Appointment Serial</h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {showSettingsButton && (
                  <Button variant="outline" size="sm" onClick={() => setShowSettings(true)}>
                    Settings
                  </Button>
                )}
                {showExportButton && (
                  <Button variant="outline" size="sm" onClick={exportCsv}>
                    Export
                  </Button>
                )}
                {showCreateButton && (
                  <Button size="sm" onClick={() => setShowCreate(true)}>
                    Create Appointment
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 mb-5">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1.2fr_1.6fr_auto] lg:items-end">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Date Range</Label>
                  <DatePickerWithRange
                    date={dateRange}
                    setDate={(nextValue) => {
                      applyDateRange(nextValue);
                      setPage(1);
                    }}
                    buttonClassName="h-11 justify-between rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Search</Label>
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Name, phone or serial"
                    className="h-11 rounded-xl border-slate-200"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Quick summary</Label>
                  <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600">
                    <CalendarRange className="h-4 w-4 text-slate-500" />
                    {startDate === endDate ? `Showing ${startDate}` : `Showing ${startDate} to ${endDate}`}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    className="h-11"
                    onClick={() => {
                      setPage(1);
                      fetchData();
                    }}
                  >
                    Filter
                  </Button>
                  <Button variant="outline" className="h-11" onClick={resetFilters}>
                    Reset
                  </Button>
                </div>
              </div>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedIds.length === data.length && data.length > 0}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span className="text-sm text-slate-600">Select all</span>
              </div>

              {selectedIds.length > 0 && showDeleteButton && (
                <div className="flex items-center gap-2">
                  <Button variant="destructive" size="sm" onClick={() => setBulkDeleteOpen(true)}>
                    <Trash2 className="mr-2 h-4 w-4" /> Delete Selected ({selectedIds.length})
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setSelectedIds([])}>
                    <X className="mr-2 h-4 w-4" /> Clear
                  </Button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                      <span className="sr-only">Select</span>
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Serial</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Phone</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Appointment Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Payment</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Note</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {data.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">
                        No appointments found for this date range.
                      </td>
                    </tr>
                  ) : (
                    data.map((d: any) => (
                      <tr key={d._id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 text-sm text-slate-700">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(d._id)}
                            onChange={() => toggleSelect(d._id)}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-slate-700">{d.serial}</td>
                        <td className="px-4 py-3 text-sm text-slate-700">{d.name}</td>
                        <td className="px-4 py-3 text-sm text-slate-700">{d.phone}</td>
                        <td className="px-4 py-3 text-sm text-slate-700">{new Date(d.appointment_date).toLocaleString()}</td>
                        <td className="px-4 py-3 text-sm text-slate-700">{d.payment || "—"}</td>
                        <td className="px-4 py-3 text-sm text-slate-700 max-w-xs truncate">{d.note || "—"}</td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => openEdit(d)}>
                              Edit
                            </Button>
                            {showDeleteButton && (
                              <Button size="sm" variant="destructive" onClick={() => setDeleteTargetId(d._id)}>
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-slate-600">Total records: {total}</div>

              <div className="flex items-center gap-3">
                <Button size="sm" variant="outline" onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Prev
                </Button>
                <div className="text-sm font-medium text-slate-700">Page {page}</div>
                <Button size="sm" variant="outline" onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          </div>
        </div>

        <AlertDialog
          open={Boolean(deleteTargetId)}
          onOpenChange={(open) => {
            if (!open) setDeleteTargetId(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete appointment</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently remove this appointment record. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteTargetId(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteTargetId) handleDelete(deleteTargetId);
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete selected appointments</AlertDialogTitle>
              <AlertDialogDescription>
                You are about to delete {selectedIds.length} selected appointment(s). This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleBulkDelete}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {showEdit && editingAppointment && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <form onSubmit={handleEditSubmit} className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Update</p>
                  <h2 className="mt-1 text-2xl font-bold text-slate-900">Edit Appointment</h2>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => { setShowEdit(false); setEditingAppointment(null); }} className="text-slate-500 hover:text-slate-800">
                  Close
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Name *</Label>
                  <Input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Phone *</Label>
                  <Input required value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Appointment Date *</Label>
                  <Input type="date" required value={editForm.appointment_date} onChange={(e) => setEditForm({ ...editForm, appointment_date: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Payment</Label>
                  <Input type="number" value={editForm.payment} onChange={(e) => setEditForm({ ...editForm, payment: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-sm font-medium text-slate-700">Note</Label>
                  <Textarea value={editForm.note} onChange={(e) => setEditForm({ ...editForm, note: e.target.value })} className="min-h-[110px] rounded-xl border-slate-200" />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
                <Button type="button" variant="outline" onClick={() => { setShowEdit(false); setEditingAppointment(null); }}>
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </div>
        )}

        {showCreate && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <form onSubmit={handleCreate} className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">New</p>
                  <h2 className="mt-1 text-2xl font-bold text-slate-900">Create Appointment</h2>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowCreate(false)} className="text-slate-500 hover:text-slate-800">
                  Close
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Name *</Label>
                  <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Phone *</Label>
                  <Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Appointment Date *</Label>
                  <Input type="date" required value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Serial (optional)</Label>
                  <Input value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Payment</Label>
                  <Input type="number" value={form.payment} onChange={(e) => setForm({ ...form, payment: e.target.value })} className="h-11 rounded-xl border-slate-200" />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-sm font-medium text-slate-700">Note</Label>
                  <Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="min-h-[110px] rounded-xl border-slate-200" />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Appointment</Button>
              </div>
            </form>
          </div>
        )}

        {showSettings && (
          <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
            <form onSubmit={handleSaveSettings} className="bg-white p-6 rounded shadow-md w-full max-w-md">
              <h2 className="text-lg font-semibold mb-4">Serial Settings</h2>
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <Label>Prefix</Label>
                  <Input value={setting?.prefix || ""} onChange={(e) => setSetting({ ...setting, prefix: e.target.value })} />
                </div>
                <div>
                  <Label>Digits</Label>
                  <Input type="number" value={setting?.digits || 4} onChange={(e) => setSetting({ ...setting, digits: parseInt(e.target.value || "4", 10) })} />
                </div>
                <div>
                  <Label>Start From</Label>
                  <Input type="number" value={setting?.start_from || 1} onChange={(e) => setSetting({ ...setting, start_from: parseInt(e.target.value || "1", 10) })} />
                </div>
                <div>
                  <Label>Reset</Label>
                  <select className="w-full rounded-md border px-3 py-2" value={setting?.reset || "never"} onChange={(e) => setSetting({ ...setting, reset: e.target.value })}>
                    <option value="never">Never (continuous)</option>
                    <option value="everyday">Everyday</option>
                  </select>
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowSettings(false)}>Cancel</Button>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </div>
        )}
      </StrictUserPermissionsWrapper>
    </div>
  );
}
