"use client";

import React, { useState } from "react";
import useSWR from "swr";
import { Search, Phone, Car, Mail, IndianRupee, RefreshCw, ChevronDown, Copy, Check, MessageCircle } from "lucide-react";
import { adminApi, type AdminPayment } from "@/lib/admin-api";
import { Badge } from "@/components/admin/ui/Badge";
import { Pagination } from "@/components/admin/ui/Pagination";
import { SkeletonTable } from "@/components/admin/ui/Skeleton";
import { formatDateTime } from "@/lib/utils";

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "PAID", label: "Paid" },
  { value: "CREATED", label: "Created" },
  { value: "FAILED", label: "Failed" },
  { value: "VERIFICATION_FAILED", label: "Verify failed" },
  { value: "FLAGGED", label: "Flagged" },
];

const STATUS_VARIANT: Record<string, "gray" | "blue" | "green" | "red" | "yellow"> = {
  PAID: "green",
  CREATED: "gray",
  AUTHORIZED: "yellow",
  PENDING: "yellow",
  FAILED: "red",
  VERIFICATION_FAILED: "red",
  FLAGGED: "yellow",
};

function rupees(paise: number | null | undefined): string {
  const v = (paise ?? 0) / 100;
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// WhatsApp follow-up for an incomplete (created/failed) payment, personalised
// with the payer's first name (falls back to a neutral greeting).
function followUpMessage(name?: string | null): string {
  const who = (name || "").trim().split(/\s+/)[0] || "there";
  return (
    `Hello ${who}! 😊\n\n` +
    `Greetings from Challan Setu!\n\n` +
    `We noticed that your payment was not completed. Did you face any issues while making the payment?\n\n` +
    `Please let us know. We're here to help you and ensure a smooth experience! 😊`
  );
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${accent ? "border-emerald-200 bg-emerald-50/60" : "border-gray-200 bg-white"}`}>
      <p className={`text-xs font-medium uppercase tracking-wide ${accent ? "text-emerald-600" : "text-gray-400"}`}>{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent ? "text-emerald-700" : "text-gray-900"}`}>{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${accent ? "text-emerald-600/80" : "text-gray-400"}`}>{sub}</p>}
    </div>
  );
}

export default function PaymentsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState<string | null>(null);

  function copyText(text: string, key: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    });
  }

  function toggleRow(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const { data, isLoading, mutate } = useSWR(
    ["admin-payments", page, status, search],
    () => adminApi.payments({ page, limit: 25, status, search: search || undefined }),
    { keepPreviousData: true },
  );

  async function setSettled(leadId: string, value: string) {
    // Writes to the linked lead — the same record the Leads page edits, so both
    // views stay in sync.
    await adminApi.updateLead(leadId, { challanSettled: value });
    mutate();
  }
  const { data: stats } = useSWR("admin-payments-stats", () => adminApi.paymentsStats(), {
    refreshInterval: 30_000,
  });
  const [showSettlements, setShowSettlements] = useState(false);
  const { data: settlements } = useSWR(
    showSettlements ? "admin-settlements" : null,
    () => adminApi.settlements(),
  );

  const items = data?.items ?? [];

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
          <p className="text-sm text-gray-500">Everyone who paid through Razorpay.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Collected today" value={rupees(stats?.todayCollectedPaise)} sub={`in bank ${rupees(stats?.todaySettledToBankPaise)}`} />
        <StatCard label="Net profit today" value={rupees(stats?.todayNetProfitPaise)} sub={`after Razorpay · gross ${rupees(stats?.todayProfitPaise)}`} accent />
        <StatCard label="This month" value={rupees(stats?.monthCollectedPaise)} sub={`net profit ${rupees(stats?.monthNetProfitPaise)}`} />
        <StatCard label="Total settled to bank" value={rupees(stats?.totalSettledToBankPaise)} sub={`after ${rupees(stats?.totalGatewayFeePaise)} Razorpay fees`} />
        <StatCard label="Total net profit" value={rupees(stats?.totalNetProfitPaise)} sub={`${rupees(stats?.totalCollectedPaise)} collected`} accent />
        <StatCard label="Refunded" value={rupees(stats?.totalRefundedPaise)} sub={`${stats?.failedCount ?? 0} failed`} />
      </div>

      {stats?.estimatedFeeCount ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <b>{stats.estimatedFeeCount}</b> older payment{stats.estimatedFeeCount === 1 ? '' : 's'} use an <b>estimated</b> Razorpay fee (≈ 2.36%). Run the fee backfill to replace these with the exact fee Razorpay charged, so profit and settled-to-bank are 100% accurate.
        </div>
      ) : null}

      {/* Bank settlements — actual money Razorpay deposited (live from Razorpay) */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <button
          onClick={() => setShowSettlements((s) => !s)}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
        >
          <div>
            <p className="text-sm font-semibold text-gray-900">Bank settlements</p>
            <p className="text-xs text-gray-400">Actual money Razorpay deposited to your bank account, with UTR</p>
          </div>
          <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${showSettlements ? "rotate-180" : ""}`} />
        </button>
        {showSettlements && (
          <div className="border-t border-gray-100 px-4 py-3">
            {!settlements ? (
              <p className="text-sm text-gray-400">Loading settlements…</p>
            ) : settlements.configured === false ? (
              <p className="text-sm text-gray-400">Razorpay keys not configured on the server.</p>
            ) : settlements.error ? (
              <p className="text-sm text-red-500">Could not load settlements from Razorpay. Try again shortly.</p>
            ) : settlements.items.length === 0 ? (
              <p className="text-sm text-gray-400">No settlements yet.</p>
            ) : (
              <>
                <p className="mb-3 text-xs text-gray-500">
                  Total deposited to bank: <b className="text-gray-800">{rupees(settlements.totalNetPaise)}</b> · after{" "}
                  <b className="text-gray-800">{rupees(settlements.totalDeductionPaise)}</b> Razorpay fees
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wide text-gray-400">
                        <th className="py-1 pr-4 font-medium">Deposited to bank</th>
                        <th className="py-1 pr-4 font-medium">UTR</th>
                        <th className="py-1 pr-4 font-medium">Date</th>
                        <th className="py-1 pr-4 font-medium">Status</th>
                        <th className="py-1 pr-4 font-medium">Gross / fees</th>
                      </tr>
                    </thead>
                    <tbody>
                      {settlements.items.map((s) => (
                        <tr key={s.id} className="border-t border-gray-50">
                          <td className="py-2 pr-4 font-bold text-gray-900">{rupees(s.netPaise)}</td>
                          <td className="py-2 pr-4">
                            {s.utr ? (
                              <button
                                onClick={() => copyText(s.utr!, s.id)}
                                className="inline-flex items-center gap-1 font-mono text-xs text-gray-600 hover:text-gray-900"
                              >
                                {s.utr} {copied === s.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                              </button>
                            ) : (
                              <span className="text-gray-300">-</span>
                            )}
                          </td>
                          <td className="py-2 pr-4 text-gray-500">{s.createdAt ? formatDateTime(s.createdAt) : "-"}</td>
                          <td className="py-2 pr-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                s.status === "processed"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : s.status === "failed"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {s.status === "processed" ? "Deposited" : s.status === "created" ? "On the way" : s.status}
                            </span>
                          </td>
                          <td className="py-2 pr-4 text-xs text-gray-400">
                            {rupees(s.grossPaise)} / -{rupees(s.deductionPaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={submitSearch} className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search phone, name, vehicle, payment ID…"
            className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm focus:border-gray-400 focus:outline-none"
          />
        </form>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.value}
              onClick={() => { setStatus(s.value); setPage(1); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                status === s.value ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {isLoading && !data ? (
        <SkeletonTable />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-white py-16 text-center">
          <IndianRupee className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-2 text-sm font-medium text-gray-500">No payments found</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3 font-medium">Payer</th>
                <th className="px-4 py-3 font-medium">Vehicle</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Challan settled</th>
                <th className="px-4 py-3 font-medium">Payment ID</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((p: AdminPayment) => {
                const challans = p.challansJson ?? [];
                const isOpen = expanded.has(p.id);
                return (
                <React.Fragment key={p.id}>
                <tr className="cursor-pointer hover:bg-gray-50/60" onClick={() => toggleRow(p.id)}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-900">{p.customerName || "—"}</p>
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                      <Phone className="h-3 w-3" /> {p.customerPhone || "—"}
                      {p.customerPhone && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); copyText(p.customerPhone!, `${p.id}-phone`); }}
                          className="ml-0.5 text-gray-300 hover:text-gray-600"
                          title="Copy mobile number"
                        >
                          {copied === `${p.id}-phone` ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        </button>
                      )}
                    </span>
                    {p.customerEmail && (
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
                        <Mail className="h-3 w-3" /> {p.customerEmail}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 font-medium text-gray-700">
                      <Car className="h-3.5 w-3.5 text-gray-400" /> {p.vehicleNumber || "—"}
                      {p.vehicleNumber && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); copyText(p.vehicleNumber!, `${p.id}-veh`); }}
                          className="ml-0.5 text-gray-300 hover:text-gray-600"
                          title="Copy vehicle number"
                        >
                          {copied === `${p.id}-veh` ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        </button>
                      )}
                    </span>
                    {p.challanCount ? (
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
                        {p.challanCount} challan(s)
                        {challans.length > 0 && (
                          <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                        )}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-gray-900">{rupees(p.amount)}</p>
                    {p.refundedAmount ? (
                      <span className="text-xs text-blue-600">Refunded {rupees(p.refundedAmount)}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <Badge label={p.status} variant={STATUS_VARIANT[p.status] ?? "gray"} />
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {p.status === "PAID" && p.leadId ? (
                      <select
                        value={p.challanSettled ?? "no"}
                        onChange={(e) => setSettled(p.leadId!, e.target.value)}
                        className={`rounded-lg border px-2 py-1 text-xs font-semibold focus:outline-none ${
                          p.challanSettled === "yes"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : p.challanSettled === "initiated"
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-gray-200 bg-white text-gray-600"
                        }`}
                      >
                        <option value="no">No</option>
                        <option value="initiated">Initiated</option>
                        <option value="yes">Yes</option>
                      </select>
                    ) : p.status === "CREATED" || p.status === "FAILED" ? (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); copyText(followUpMessage(p.customerName), `${p.id}-msg`); }}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-600 hover:border-amber-300 hover:text-amber-700"
                        title="Copy follow-up message for this customer"
                      >
                        {copied === `${p.id}-msg` ? (
                          <><Check className="h-3 w-3 text-emerald-500" /> Copied</>
                        ) : (
                          <><MessageCircle className="h-3 w-3" /> Follow-up</>
                        )}
                      </button>
                    ) : (
                      <span className="text-xs text-gray-300" title="No matching lead found">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-gray-500">{p.razorpayPaymentId || p.razorpayOrderId}</span>
                    {p.verifiedVia && <span className="block text-[11px] text-gray-300">via {p.verifiedVia}</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500">{formatDateTime(p.createdAt)}</td>
                </tr>
                {isOpen && (
                  <tr className="bg-gray-50/70">
                    <td colSpan={7} className="px-6 py-4">
                      {challans.length === 0 ? (
                        <p className="text-xs text-gray-400">No challan breakdown was recorded for this payment.</p>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400">
                            Challans in this payment ({challans.length})
                          </p>
                          <div className="divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 bg-white">
                            {challans.map((c, i) => (
                              <div key={i} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-gray-800">
                                    {c.offence || "Traffic violation"}
                                  </p>
                                  <p className="text-xs text-gray-400">
                                    {c.challanType || "Online"}{c.dateChallan ? ` · ${c.dateChallan}` : ""}
                                  </p>
                                </div>
                                <span className="shrink-0 font-semibold text-gray-900">
                                  ₹{Number(c.amount || 0).toLocaleString("en-IN")}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-xs text-gray-500">
                            {p.challanAmount != null && <span>Challan total: <b className="text-gray-700">{rupees(p.challanAmount)}</b></span>}
                            {p.convenienceFee != null && <span>Convenience fee: <b className="text-gray-700">{rupees(p.convenienceFee)}</b></span>}
                            {p.gstAmount ? <span>GST: <b className="text-gray-700">{rupees(p.gstAmount)}</b></span> : null}
                            {p.razorpayFee != null && <span>Razorpay{p.paymentMethod ? ` (${p.paymentMethod})` : ''}: <b className="text-gray-700">−{p.feeEstimated ? '≈' : ''}{rupees(p.razorpayFee)}</b></span>}
                            {p.settledToBankPaise != null && <span>In bank: <b className="text-gray-700">{p.feeEstimated ? '≈' : ''}{rupees(p.settledToBankPaise)}</b></span>}
                            {p.netProfitPaise != null && <span>Net profit: <b className="text-emerald-700">{p.feeEstimated ? '≈' : ''}{rupees(p.netProfitPaise)}</b></span>}
                            <span>Total paid: <b className="text-gray-900">{rupees(p.amount)}</b></span>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                )}
                </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
      )}

      <p className="flex items-center gap-1.5 text-xs text-gray-400">
        <RefreshCw className="h-3 w-3" /> Payment details come straight from Razorpay transactions. Refunds are issued from the Razorpay dashboard.
      </p>
    </div>
  );
}
