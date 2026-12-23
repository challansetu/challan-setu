"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR, { mutate as globalMutate } from "swr";
import { Search, X, Phone, Car, MapPin, Calendar, Globe, Plus, Pencil, Trash2, Check, Loader2, ChevronDown, TrendingDown, FileText } from "lucide-react";
import { adminApi } from "@/lib/admin-api";
import { Badge } from "@/components/admin/ui/Badge";
import { Pagination } from "@/components/admin/ui/Pagination";
import { SkeletonTable } from "@/components/admin/ui/Skeleton";
import { formatDate, formatDateTime } from "@/lib/utils";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import type { Lead, LeadsResponse, LeadChallan, LeadStatusHistoryEntry } from "@/types/admin";

const CRM_STATUSES = [
  { value: "new", label: "New" },
  { value: "follow_up", label: "Follow Up" },
  { value: "converted", label: "Converted" },
  { value: "dead", label: "Dead" },
];

const PAYMENT_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "payment_done", label: "Payment Done" },
];

const CRM_STATUS_VARIANT: Record<string, "gray" | "blue" | "green" | "red" | "yellow"> = {
  new: "gray",
  follow_up: "yellow",
  converted: "green",
  dead: "red",
};

const LAWYER_STATUSES = [
  { value: "not_connected", label: "Not Connected" },
  { value: "in_progress", label: "In Progress" },
  { value: "connected", label: "Connected" },
  { value: "not_interested", label: "Not Interested" },
  { value: "incorrect_lead", label: "Incorrect Lead" },
];

const LAWYER_STATUS_VARIANT: Record<string, "gray" | "blue" | "green" | "red" | "yellow" | "orange"> = {
  not_connected: "gray",
  in_progress: "yellow",
  connected: "green",
  not_interested: "red",
  incorrect_lead: "orange",
};

const CHALLAN_LOCATIONS = ["Delhi", "Gurgaon", "Noida", "Faridabad", "Ghaziabad", "Chandigarh", "Himachal"];
const EMPTY_CHALLAN = { challanNumber: "", realAmount: "", amount: "", location: "Delhi", settledAmount: "" };

type ChallanTotals = { totalRealAmount: number; totalAmountPaid: number; totalSettled: number };

function LeadChallansSection({ leadId, onTotalsChange, readOnly }: { leadId: string; onTotalsChange?: (t: ChallanTotals) => void; readOnly?: boolean }) {
  const { data: challans, isLoading, mutate } = useSWR<LeadChallan[]>(
    `lead-challans-${leadId}`,
    () => adminApi.getLeadChallans(leadId),
    { revalidateOnFocus: false }
  );

  const [form, setForm] = useState(EMPTY_CHALLAN);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_CHALLAN);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const totalCount = challans?.length ?? 0;
  const totalRealAmount = challans?.reduce((s, c) => s + (c.realAmount ?? 0), 0) ?? 0;
  const totalAmountPaid = challans?.reduce((s, c) => s + c.amount, 0) ?? 0;
  const totalSettled = challans?.reduce((s, c) => s + (c.settledAmount ?? 0), 0) ?? 0;
  const totalProfit = challans?.reduce((s, c) => s + (c.settledAmount != null ? c.amount - c.settledAmount : 0), 0) ?? 0;

  useEffect(() => {
    if (challans) {
      onTotalsChange?.({ totalRealAmount, totalAmountPaid, totalSettled });
    }
  }, [challans]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.challanNumber.trim() || !form.amount) return;
    setSaving(true);
    setSaveError(null);
    try {
      await adminApi.createLeadChallan(leadId, {
        challanNumber: form.challanNumber.trim(),
        realAmount: form.realAmount ? parseFloat(form.realAmount) : null,
        amount: parseFloat(form.amount),
        location: form.location,
        settledAmount: form.settledAmount ? parseFloat(form.settledAmount) : null,
      });
      setForm(EMPTY_CHALLAN);
      await mutate();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add challan";
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (challanId: string) => {
    setSaving(true);
    try {
      await adminApi.updateLeadChallan(leadId, challanId, {
        challanNumber: editForm.challanNumber.trim(),
        realAmount: editForm.realAmount ? parseFloat(editForm.realAmount) : null,
        amount: parseFloat(editForm.amount),
        location: editForm.location,
        settledAmount: editForm.settledAmount ? parseFloat(editForm.settledAmount) : null,
      });
      setEditId(null);
      await mutate();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (challanId: string) => {
    setDeletingId(challanId);
    try {
      await adminApi.deleteLeadChallan(leadId, challanId);
      await mutate();
    } catch {
    } finally {
      setDeletingId(null);
    }
  };

  const inputCls = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white";

  return (
    <div>
      <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-3 flex items-center gap-1.5">
        <FileText className="h-3 w-3" /> Challans
      </p>

      {/* Summary */}
      {totalCount > 0 && (
        <div className="grid grid-cols-2 gap-2 mb-3">
          {[
            { label: "Count", value: totalCount, color: "text-gray-900" },
            { label: "Real Fine", value: `₹${totalRealAmount.toLocaleString("en-IN")}`, color: "text-red-600" },
            { label: "Settled At", value: `₹${totalSettled.toLocaleString("en-IN")}`, color: "text-orange-500" },
            { label: "Profit", value: `₹${totalProfit.toLocaleString("en-IN")}`, color: "text-emerald-600" },
          ].map((s) => (
            <div key={s.label} className="bg-gray-50 rounded-lg p-2 text-center">
              <div className={`text-sm font-bold ${s.color}`}>{s.value}</div>
              <div className="text-[10px] text-gray-400">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Add form */}
      {!readOnly && (
      <form onSubmit={handleCreate} className="mb-3 p-3 bg-indigo-50 rounded-xl border border-indigo-100 space-y-2">
        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Add Challan</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Challan number"
            value={form.challanNumber}
            onChange={(e) => setForm((f) => ({ ...f, challanNumber: e.target.value }))}
            className={`col-span-2 ${inputCls}`}
            required
          />
          <div className="relative">
            <select
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className={`appearance-none pr-7 ${inputCls}`}
            >
              {CHALLAN_LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
          <input
            type="number"
            placeholder="Real Amount (₹)"
            value={form.realAmount}
            onChange={(e) => setForm((f) => ({ ...f, realAmount: e.target.value }))}
            className={inputCls}
            min={0} step={0.01}
          />
          <input
            type="number"
            placeholder="Amt paid by owner (₹)"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            className={inputCls}
            min={0} step={0.01} required
          />
          <input
            type="number"
            placeholder="Settled at (₹)"
            value={form.settledAmount}
            onChange={(e) => setForm((f) => ({ ...f, settledAmount: e.target.value }))}
            className={`col-span-2 ${inputCls}`}
            min={0} step={0.01}
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving || !form.challanNumber.trim() || !form.amount}
            className="flex items-center gap-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg px-3 py-1.5 transition-colors"
          >
            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
            Add
          </button>
          {saveError && <p className="text-xs text-red-600 font-medium">{saveError}</p>}
        </div>
      </form>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-1.5">
          {[1, 2].map((i) => <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />)}
        </div>
      ) : !challans?.length ? (
        <p className="text-xs text-gray-400 text-center py-3">No challans added yet</p>
      ) : (
        <div className="space-y-1.5">
          {challans.map((c) => {
            const profit = c.settledAmount != null ? c.amount - c.settledAmount : null;
            const isEditing = editId === c.id;

            if (isEditing) {
              return (
                <div key={c.id} className="p-2.5 rounded-lg border border-indigo-200 bg-indigo-50 space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input type="text" value={editForm.challanNumber}
                      onChange={(e) => setEditForm((f) => ({ ...f, challanNumber: e.target.value }))}
                      className={`col-span-2 ${inputCls}`} />
                    <div className="relative">
                      <select value={editForm.location}
                        onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))}
                        className={`appearance-none pr-7 ${inputCls}`}>
                        {CHALLAN_LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
                    </div>
                    <input type="number" placeholder="Real Amount (₹)" value={editForm.realAmount}
                      onChange={(e) => setEditForm((f) => ({ ...f, realAmount: e.target.value }))}
                      className={inputCls} min={0} step={0.01} />
                    <input type="number" placeholder="Amt paid by owner (₹)" value={editForm.amount}
                      onChange={(e) => setEditForm((f) => ({ ...f, amount: e.target.value }))}
                      className={inputCls} min={0} step={0.01} />
                    <input type="number" placeholder="Settled at (₹)" value={editForm.settledAmount}
                      onChange={(e) => setEditForm((f) => ({ ...f, settledAmount: e.target.value }))}
                      className={`col-span-2 ${inputCls}`} min={0} step={0.01} />
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => handleUpdate(c.id)} disabled={saving}
                      className="flex items-center gap-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg px-2.5 py-1 transition-colors">
                      {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Save
                    </button>
                    <button onClick={() => setEditId(null)}
                      className="flex items-center gap-1 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg px-2.5 py-1 transition-colors">
                      <X className="w-3 h-3" /> Cancel
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={c.id} className="flex items-center gap-2 p-2.5 rounded-lg border border-gray-100 bg-gray-50 group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-gray-900">{c.challanNumber}</span>
                    <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full font-medium">{c.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs flex-wrap">
                    {c.realAmount != null && (
                      <span className="text-red-500 font-medium">₹{c.realAmount.toLocaleString("en-IN")}</span>
                    )}
                    <span className="text-blue-600 font-medium">₹{c.amount.toLocaleString("en-IN")} owner</span>
                    {c.settledAmount != null && (
                      <>
                        <span className="text-gray-300">→</span>
                        <span className="text-orange-500 font-medium">₹{c.settledAmount.toLocaleString("en-IN")} settled</span>
                        {profit != null && profit > 0 && (
                          <span className="flex items-center gap-0.5 text-emerald-600 font-semibold">
                            <TrendingDown className="w-2.5 h-2.5" />₹{profit.toLocaleString("en-IN")} profit
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
                {!readOnly && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => { setEditId(c.id); setEditForm({ challanNumber: c.challanNumber, realAmount: c.realAmount != null ? String(c.realAmount) : "", amount: String(c.amount), location: c.location, settledAmount: c.settledAmount != null ? String(c.settledAmount) : "" }); }}
                    className="p-1 text-gray-400 hover:text-indigo-600 transition-colors rounded hover:bg-indigo-50">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(c.id)} disabled={deletingId === c.id}
                    className="p-1 text-gray-400 hover:text-red-500 transition-colors rounded hover:bg-red-50 disabled:opacity-50">
                    {deletingId === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Super Admin / admin visibility only — which lawyer changed a lead's contact
// status, to what, and when (lawyers cannot reach this endpoint, see LawyerScopeGuard).
function LeadStatusHistorySection({ leadId }: { leadId: string }) {
  const { data: history, isLoading } = useSWR<LeadStatusHistoryEntry[]>(
    `lead-status-history-${leadId}`,
    () => adminApi.getLeadStatusHistory(leadId),
    { revalidateOnFocus: false }
  );

  return (
    <div>
      <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-3">Status History</p>
      {isLoading ? (
        <p className="text-xs text-gray-400">Loading…</p>
      ) : history && history.length > 0 ? (
        <div className="space-y-3">
          {history.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3">
              <div className="h-2 w-2 rounded-full bg-primary-400 mt-1.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  <Badge label={LAWYER_STATUSES.find((s) => s.value === entry.oldStatus)?.label ?? entry.oldStatus} variant={LAWYER_STATUS_VARIANT[entry.oldStatus] ?? "gray"} />
                  <span className="text-gray-300">→</span>
                  <Badge label={LAWYER_STATUSES.find((s) => s.value === entry.newStatus)?.label ?? entry.newStatus} variant={LAWYER_STATUS_VARIANT[entry.newStatus] ?? "gray"} />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {entry.admin ? <span className="font-medium text-gray-700">{entry.admin.name}</span> : "Unknown"}
                  <span className="text-gray-400"> · {formatDateTime(entry.createdAt)}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-gray-400">No status changes yet</p>
      )}
    </div>
  );
}

function LeadDrawer({ lead, onClose, onUpdate, readOnly }: { lead: Lead; onClose: () => void; onUpdate: (updated: Lead) => void; readOnly?: boolean }) {
  const [form, setForm] = useState({
    crmStatus: lead.crmStatus ?? "new",
    paymentStatus: lead.paymentStatus ?? "pending",
    challanSettled: lead.challanSettled ?? "no",
    totalChallan: lead.totalChallan ?? "",
    paidAmount: lead.paidAmount ?? "",
    settledAmount: lead.settledAmount ?? "",
    discountGiven: lead.discountGiven ?? "",
  });

  const handleChallansChange = useCallback((totals: ChallanTotals) => {
    const profit = Math.max(0, totals.totalAmountPaid - totals.totalSettled);
    setForm((prev) => ({
      ...prev,
      totalChallan: String(totals.totalRealAmount),
      paidAmount: String(totals.totalAmountPaid),
      settledAmount: String(totals.totalSettled),
      discountGiven: String(profit),
    }));
  }, []);

  const updateForm = (patch: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [lawyerStatus, setLawyerStatus] = useState(lead.lawyerStatus ?? "not_connected");
  const [savingLawyerStatus, setSavingLawyerStatus] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const handleLawyerStatusChange = async (value: string) => {
    setLawyerStatus(value);
    setSavingLawyerStatus(true);
    try {
      const updated = await adminApi.updateLeadLawyerStatus(lead.id, value);
      onUpdate(updated);
      globalMutate(`lead-status-history-${lead.id}`);
    } catch {
      setLawyerStatus(lead.lawyerStatus ?? "not_connected");
    } finally {
      setSavingLawyerStatus(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await adminApi.updateLead(lead.id, {
        crmStatus: form.crmStatus,
        paymentStatus: form.paymentStatus,
        challanSettled: form.challanSettled,
        totalChallan: form.totalChallan !== "" ? Number(form.totalChallan) : null,
        paidAmount: form.paidAmount !== "" ? Number(form.paidAmount) : null,
        settledAmount: form.settledAmount !== "" ? Number(form.settledAmount) : null,
        discountGiven: form.discountGiven !== "" ? Number(form.discountGiven) : null,
      });
      onUpdate(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const labelCls = "block text-xs font-semibold text-gray-500 mb-1";
  const inputCls = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white";

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30" />

      {/* Drawer */}
      <div
        className="relative ml-auto h-full w-full max-w-lg bg-white shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">{lead.fullName}</h2>
            <p className="text-xs text-gray-400 mt-0.5">Lead ID: {lead.id.slice(-8).toUpperCase()}</p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
            <X className="h-4 w-4 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Lead Info */}
          <div>
            <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-3">Lead Info</p>
            <div className="rounded-xl bg-gray-50 divide-y divide-gray-100 overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3">
                <Phone className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Mobile</p>
                  <p className="text-sm font-semibold text-gray-800">{lead.mobileNumber}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <Car className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Vehicle</p>
                  <p className="text-sm font-semibold font-mono text-gray-800">{lead.vehicleNumber}</p>
                </div>
              </div>
              {lead.city && (
                <div className="flex items-center gap-3 px-4 py-3">
                  <MapPin className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-400 font-medium">City</p>
                    <p className="text-sm font-semibold text-gray-800 capitalize">{lead.city.replace(/-/g, " ")}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 px-4 py-3">
                <Globe className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Source</p>
                  <p className="text-sm font-semibold text-gray-800 capitalize">{lead.source.replace(/_/g, " ")}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <Calendar className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Created</p>
                  <p className="text-sm font-semibold text-gray-800">{formatDate(lead.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="h-3.5 w-3.5 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Consent</p>
                  <Badge label={lead.consentAccepted ? "Accepted" : "Missing"} variant={lead.consentAccepted ? "green" : "red"} />
                </div>
              </div>
            </div>
          </div>

          {/* Lawyer Contact Status — editable by lawyers and admins alike */}
          <div>
            <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-3 flex items-center gap-2">
              Contact Status
              {savingLawyerStatus && <Loader2 className="w-3 h-3 animate-spin text-gray-400" />}
            </p>
            <select
              value={lawyerStatus}
              onChange={(e) => handleLawyerStatusChange(e.target.value)}
              disabled={savingLawyerStatus}
              className={inputCls}
            >
              {LAWYER_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* Status History — who changed the Contact Status, and when (not shown to lawyers) */}
          {!readOnly && <LeadStatusHistorySection leadId={lead.id} />}

          {/* CRM Fields */}
          <div>
            <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-3">CRM</p>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Lead Status</label>
                  <select
                    value={form.crmStatus}
                    onChange={(e) => updateForm({ crmStatus: e.target.value })}
                    className={inputCls}
                    disabled={readOnly}
                  >
                    {CRM_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Payment Status</label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => updateForm({ paymentStatus: e.target.value })}
                    className={inputCls}
                    disabled={readOnly}
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className={labelCls}>Challan Settled</label>
                  <select
                    value={form.challanSettled}
                    onChange={(e) => updateForm({ challanSettled: e.target.value })}
                    className={inputCls}
                    disabled={readOnly}
                  >
                    <option value="no">No</option>
                    <option value="initiated">Initiated</option>
                    <option value="yes">Yes</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Per-challan entries */}
          <LeadChallansSection leadId={lead.id} onTotalsChange={handleChallansChange} readOnly={readOnly} />

          {/* Challan Financials */}
          <div>
            <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-1">Challan Financials</p>
            <p className="text-[10px] text-gray-400 mb-3">Auto-calculated from challans above</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Total Challan (₹)</label>
                <input
                  type="number"
                  value={form.totalChallan}
                  readOnly
                  placeholder="0"
                  className={`${inputCls} bg-gray-50 text-gray-500 cursor-default`}
                />
              </div>
              <div>
                <label className={labelCls}>Paid by Owner (₹)</label>
                <input
                  type="number"
                  value={form.paidAmount}
                  readOnly
                  placeholder="0"
                  className={`${inputCls} bg-gray-50 text-gray-500 cursor-default`}
                />
              </div>
              <div>
                <label className={labelCls}>Settled Amount (₹)</label>
                <input
                  type="number"
                  value={form.settledAmount}
                  readOnly
                  placeholder="0"
                  className={`${inputCls} bg-gray-50 text-gray-500 cursor-default`}
                />
              </div>
              <div>
                <label className={labelCls}>Profit (₹)</label>
                <input
                  type="number"
                  value={form.discountGiven}
                  readOnly
                  placeholder="0"
                  className={`${inputCls} bg-gray-50 text-emerald-600 font-semibold cursor-default`}
                />
                <p className="text-[10px] text-gray-400 mt-1">= Paid by owner − Settled</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
          {saved && <p className="text-xs font-semibold text-green-600">Saved ✓</p>}
          {!saved && <span />}
          <div className="flex gap-3">
            <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              {readOnly ? "Close" : "Cancel"}
            </button>
            {!readOnly && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                {saving ? "Saving…" : "Save Changes"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LeadsMonthChart({ days }: { days: { date: string; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const monthLabel = days[0]
    ? new Date(days[0].date + "T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "";
  return (
    <div className="bg-white rounded-xl shadow-sm p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-bold text-gray-900">Daily leads — {monthLabel}</p>
          <p className="text-xs text-gray-400">Unique vehicles per day (IST, 12am to 12am)</p>
        </div>
        <p className="text-xs text-gray-500">Peak: <b className="text-gray-800">{max}</b></p>
      </div>
      <div className="flex items-end gap-[3px] h-40">
        {days.map((d) => {
          const pct = (d.count / max) * 100;
          const dayNum = Number(d.date.slice(-2));
          const showLabel = dayNum === 1 || dayNum % 5 === 0;
          return (
            <div
              key={d.date}
              className="group relative flex-1 flex flex-col items-center justify-end h-full"
              title={`${d.date}: ${d.count} unique ${d.count === 1 ? "lead" : "leads"}`}
            >
              <span className="text-[9px] font-semibold text-gray-600 mb-0.5 opacity-0 group-hover:opacity-100 transition-opacity">{d.count}</span>
              <div
                className="w-full rounded-t bg-indigo-500/80 group-hover:bg-indigo-600 transition-colors"
                style={{ height: `${d.count > 0 ? Math.max(pct, 4) : 0}%` }}
              />
              <span className="text-[8px] text-gray-400 mt-1 h-3">{showLabel ? dayNum : ""}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function LeadsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { admin } = useAdminAuth();
  const isLawyer = admin?.role === "LAWYER";
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const getParams = useCallback(() => ({
    page: parseInt(searchParams.get("page") ?? "1"),
    search: searchParams.get("search") ?? "",
    status: searchParams.get("status") ?? "",
    source: searchParams.get("source") ?? "",
  }), [searchParams]);

  const params = getParams();

  const { data: stats } = useSWR(isLawyer ? null : "admin-leads-stats", adminApi.leadsStats);
  const { data: daily } = useSWR(isLawyer ? null : "admin-leads-daily", adminApi.leadsDaily, { refreshInterval: 60_000 });

  const { data, isLoading, error, mutate } = useSWR<LeadsResponse>(
    ["admin-leads", JSON.stringify(params)],
    () => adminApi.leads({
      page: params.page,
      limit: 20,
      search: params.search || undefined,
      status: params.status || undefined,
      source: params.source || undefined,
    })
  );

  const updateParam = (key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (value) {
      p.set(key, value);
    } else {
      p.delete(key);
    }
    if (key !== "page") p.set("page", "1");
    router.push(`/admin/leads?${p.toString()}`);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const current = searchParams.get("search") ?? "";
      if (searchInput !== current) {
        updateParam("search", searchInput);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, searchParams]);

  const handleUpdate = (updated: Lead) => {
    setSelectedLead(updated);
    mutate((prev) => {
      if (!prev) return prev;
      return { ...prev, leads: prev.leads.map((l) => l.id === updated.id ? updated : l) };
    }, false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <p className="text-sm text-gray-500 mt-1">
            Homepage and city-page request submissions from the MVP flow.
          </p>
        </div>
      </div>

      {/* Stats bar (hidden for lawyers — internal business metrics, not case data) */}
      {!isLawyer && (
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: "Total Leads", value: stats?.total ?? "—", color: "text-gray-900" },
          { label: "Converted", value: stats?.converted ?? "—", color: "text-green-600" },
          { label: "Follow Up", value: stats?.followUp ?? "—", color: "text-yellow-600" },
          { label: "Dead", value: stats?.dead ?? "—", color: "text-red-500" },
          { label: "Payment Done", value: stats?.paymentDone ?? "—", color: "text-blue-600" },
          { label: "Revenue", value: stats ? `₹${(stats.totalRevenue).toLocaleString("en-IN")}` : "—", color: "text-green-600" },
          { label: "Profit", value: stats ? `₹${(stats.totalDiscount).toLocaleString("en-IN")}` : "—", color: "text-orange-500" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm px-4 py-3">
            <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>
      )}

      {/* Daily unique-vehicle leads + monthly graph (internal — hidden for lawyers) */}
      {!isLawyer && daily && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:max-w-md">
            <div className="bg-white rounded-xl shadow-sm px-4 py-3 border-l-4 border-indigo-500">
              <p className="text-2xl font-black text-indigo-600">{daily.todayCount}</p>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">Today&apos;s Leads (unique vehicles)</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm px-4 py-3">
              <p className="text-2xl font-black text-gray-900">{daily.monthUniqueTotal}</p>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">This Month (unique vehicles)</p>
            </div>
          </div>
          <LeadsMonthChart days={daily.days} />
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, mobile, or vehicle..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={params.status}
            onChange={(e) => updateParam("status", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Statuses</option>
            {CRM_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          <select
            value={params.source}
            onChange={(e) => updateParam("source", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Sources</option>
            <option value="homepage">Homepage</option>
            <option value="city_page">City Page</option>
            <option value="vehicle_recovery">Vehicle Recovery</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <SkeletonTable rows={8} cols={7} />
      ) : error ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-red-600">
          Failed to load leads.
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Mobile</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Vehicle</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Contact Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Challan Settled</th>
                  {!isLawyer && <th className="text-left px-4 py-3 font-medium text-gray-500">Source</th>}
                  {!isLawyer && <th className="text-left px-4 py-3 font-medium text-gray-500">CRM Status</th>}
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.leads?.length ? data.leads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => setSelectedLead(lead)}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                      {formatDate(lead.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {lead.fullName}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{lead.mobileNumber}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">
                        {lead.vehicleNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        label={LAWYER_STATUSES.find((s) => s.value === (lead.lawyerStatus ?? "not_connected"))?.label ?? "Not Connected"}
                        variant={LAWYER_STATUS_VARIANT[lead.lawyerStatus ?? "not_connected"] ?? "gray"}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        label={lead.challanSettled === "yes" ? "Yes" : lead.challanSettled === "initiated" ? "Initiated" : "No"}
                        variant={lead.challanSettled === "yes" ? "green" : lead.challanSettled === "initiated" ? "yellow" : "gray"}
                      />
                    </td>
                    {!isLawyer && (
                    <td className="px-4 py-3">
                      <Badge label={lead.source} variant="blue" className="capitalize" />
                    </td>
                    )}
                    {!isLawyer && (
                    <td className="px-4 py-3">
                      <Badge
                        label={CRM_STATUSES.find((s) => s.value === (lead.crmStatus ?? "new"))?.label ?? lead.crmStatus ?? "New"}
                        variant={CRM_STATUS_VARIANT[lead.crmStatus ?? "new"] ?? "gray"}
                      />
                    </td>
                    )}
                    <td className="px-4 py-3">
                      <Badge
                        label={lead.paymentStatus === "payment_done" ? "Done" : "Pending"}
                        variant={lead.paymentStatus === "payment_done" ? "green" : "gray"}
                      />
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={isLawyer ? 7 : 9} className="px-4 py-10 text-center text-gray-500">
                      No leads found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {data && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onPageChange={(page) => updateParam("page", String(page))}
            />
          )}
        </div>
      )}

      {selectedLead && (
        <LeadDrawer
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onUpdate={handleUpdate}
          readOnly={isLawyer}
        />
      )}
    </div>
  );
}
