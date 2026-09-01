"use client";

import React, { useEffect, useState } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { usePermission } from "@/hook/usePermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { AccessDenied } from "@/features/admin/permission/components/AccessDenied";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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

  const [startDate, setStartDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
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
    appointment_date: new Date().toISOString().slice(0, 10),
    serial: "",
    payment: "",
    note: "",
  });
  const [setting, setSetting] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showEdit, setShowEdit] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "", appointment_date: "", payment: "", note: "" });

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
  }, [page]);

  useEffect(() => {
    fetchSetting();
  }, []);

  async function fetchSetting() {
    const res = await fetch(`/api/admin/appointments/settings`);
    const json = await res.json();
    if (json.success) setSetting(json.data);
  }

  function resetFilters() {
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate(new Date().toISOString().slice(0, 10));
    setSearch("");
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
    if (!confirm("Delete this appointment?")) return;
    const res = await fetch(`/api/admin/appointments`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    const json = await res.json();
    if (json.success) {
      fetchData();
    } else alert(json.message || "Failed to delete");
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) return;
    if (!confirm(`Delete ${selectedIds.length} selected appointments?`)) return;
    const res = await fetch(`/api/admin/appointments`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: selectedIds }) });
    const json = await res.json();
    if (json.success) {
      setSelectedIds([]);
      fetchData();
    } else alert(json.message || "Failed to delete selected");
  }

  function openEdit(appointment: Appointment) {
    setEditingAppointment(appointment);
    setEditForm({ name: appointment.name || "", phone: appointment.phone || "", appointment_date: (appointment.appointment_date ? new Date(appointment.appointment_date).toISOString().slice(0,10) : new Date().toISOString().slice(0,10)), payment: appointment.payment || "", note: appointment.note || "" });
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

        <div className="bg-white border rounded p-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg font-semibold">Appointment Serial</h1>
            <div className="flex items-center gap-2">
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

          <div className="grid grid-cols-12 gap-3 items-end mb-4">
            <div className="col-span-3">
              <Label>Start Date</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="col-span-3">
              <Label>End Date</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div className="col-span-4">
              <Label>Search</Label>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="name, phone or serial" />
            </div>
            <div className="col-span-2 flex gap-2">
              <Button variant="default" className="mt-6" onClick={() => { setPage(1); fetchData(); }}>
                Filter
              </Button>
              <Button variant="outline" className="mt-6" onClick={resetFilters}>
                Reset
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">
                    <input type="checkbox" checked={selectedIds.length === data.length && data.length>0} onChange={toggleSelectAll} />
                  </th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Serial</th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Name</th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Phone</th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Appointment Date</th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Payment</th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Note</th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y">
                {data.map((d: any) => (
                  <tr key={d._id}>
                    <td className="px-4 py-2 text-sm text-gray-700">
                      <input type="checkbox" checked={selectedIds.includes(d._id)} onChange={() => toggleSelect(d._id)} />
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-700">{d.serial}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{d.name}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{d.phone}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{new Date(d.appointment_date).toLocaleString()}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{d.payment}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{d.note}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">
                      <div className="flex gap-2">
                        <Button size="xs" variant="outline" onClick={() => openEdit(d)}>Edit</Button>
                        {canDelete && <Button size="xs" variant="destructive" onClick={() => handleDelete(d._id)}>Delete</Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex items-center gap-2">
            {selectedIds.length > 0 && showCreateButton && (
              <Button variant="destructive" onClick={handleBulkDelete}>Delete Selected ({selectedIds.length})</Button>
            )}

          <div className="mt-4 flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Prev
            </Button>
            <div>Page {page}</div>
            <Button size="sm" variant="outline" onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
            <div className="ml-auto">Total: {total}</div>
          </div>
        </div>

        {showEdit && editingAppointment && (
          <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
            <form onSubmit={handleEditSubmit} className="bg-white p-6 rounded shadow-md w-full max-w-lg">
              <h2 className="text-lg font-semibold mb-4">Edit Appointment</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Name*</Label>
                  <Input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div>
                  <Label>Phone*</Label>
                  <Input required value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                </div>
                <div>
                  <Label>Appointment Date*</Label>
                  <Input type="date" required value={editForm.appointment_date} onChange={(e) => setEditForm({ ...editForm, appointment_date: e.target.value })} />
                </div>
                <div>
                  <Label>Payment</Label>
                  <Input type="number" value={editForm.payment} onChange={(e) => setEditForm({ ...editForm, payment: e.target.value })} />
                </div>
                <div className="col-span-2">
                  <Label>Note</Label>
                  <Textarea value={editForm.note} onChange={(e) => setEditForm({ ...editForm, note: e.target.value })} />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setShowEdit(false); setEditingAppointment(null); }}>Cancel</Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </div>
        )}

        {showCreate && (
          <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
            <form onSubmit={handleCreate} className="bg-white p-6 rounded shadow-md w-full max-w-lg">
              <h2 className="text-lg font-semibold mb-4">Create Appointment</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Name*</Label>
                  <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <Label>Phone*</Label>
                  <Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div>
                  <Label>Appointment Date*</Label>
                  <Input type="date" required value={form.appointment_date} onChange={(e) => setForm({ ...form, appointment_date: e.target.value })} />
                </div>
                <div>
                  <Label>Serial (optional)</Label>
                  <Input value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} />
                </div>
                <div>
                  <Label>Payment</Label>
                  <Input type="number" value={form.payment} onChange={(e) => setForm({ ...form, payment: e.target.value })} />
                </div>
                <div className="col-span-2">
                  <Label>Note</Label>
                  <Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit">Create</Button>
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
          </div>
      </StrictUserPermissionsWrapper>
    </div>
  );
}
