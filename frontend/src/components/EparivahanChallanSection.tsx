'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Loader2, Calendar, MapPin, ShieldCheck, ArrowRight, X, Hash, ChevronRight, Clock, Lock, AlertTriangle } from 'lucide-react';
import { challansApi, type ChallanEntry } from '@/lib/api';

interface Props {
  vehicleNumber: string;
}

function friendlyError(raw: string): string {
  const r = raw.toLowerCase();
  if (r.includes('challan_not_found') || r.includes('no_challan') || r.includes('record_not_found'))
    return 'No pending challans found for this vehicle.';
  if (r.includes('maximum search exceeded') || r.includes('max search'))
    return 'Too many requests to eparivahan. Please wait 2–3 minutes and try again.';
  if (r.includes('invalid') && (r.includes('mobile') || r.includes('vahan')))
    return raw; // already user-friendly from eparivahan
  if (r.includes('captcha'))
    return 'CAPTCHA verification failed. Please try again.';
  if (r.includes('session') && r.includes('expir'))
    return 'Session expired. Please start again.';
  if (r.includes('network') || r.includes('econnrefused') || r.includes('timeout'))
    return 'Could not connect to eparivahan. Please try again in a moment.';
  if (r.includes('otp') && (r.includes('invalid') || r.includes('wrong') || r.includes('incorrect')))
    return 'Incorrect OTP. Please check and try again.';
  if (r.includes('non-json') || r.includes('expecting value') || r.includes('json'))
    return 'eparivahan returned an unexpected response. Please try again.';
  return raw;
}

type Stage =
  | { name: 'idle' }
  | { name: 'sending' }
  | { name: 'otp_entry'; sessionId: string; otpMessage: string }
  | { name: 'verifying' }
  | { name: 'done'; challans: ChallanEntry[]; confirmed: boolean }
  | { name: 'error'; message: string; isInvalidMobile?: boolean; canRetry: boolean };

function formatDate(raw: string) {
  if (!raw) return '—';
  const d = new Date(raw.split(' ')[0]);
  if (isNaN(d.getTime())) return raw.split(' ')[0];
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

function ChallanDetailSheet({ challan, onClose }: { challan: ChallanEntry; onClose: () => void }) {
  const isPaid = challan.status?.toUpperCase() === 'PAID';
  const amount = Number(challan.amountChallan) || 0;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center sm:justify-center sm:p-6" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      {/* Sheet — flex-col so header is always outside the scroll area */}
      <div
        className="relative w-full flex flex-col max-h-[90vh] rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px] sm:max-w-lg sm:max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — always visible, never scrolls away */}
        <div className="flex-shrink-0 bg-white pt-3 pb-3 px-5 rounded-t-[28px] sm:rounded-t-[28px] border-b-2" style={{ borderColor: '#f5c842' }}>
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-gray-200 sm:hidden" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-black tracking-[0.18em] text-gray-900 uppercase">Challan Details</p>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition-colors">
              <X className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-10">
          {/* Amount hero */}
          <div className={`rounded-2xl px-5 py-5 mb-5 flex items-center justify-between ${isPaid ? 'bg-emerald-50' : 'bg-red-50'}`}>
            <div>
              <p className={`text-3xl font-black leading-none ${isPaid ? 'text-emerald-600' : 'text-red-500'}`}>
                ₹{amount.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-400 mt-1.5">Fine Amount</p>
            </div>
            <span className={`text-sm font-semibold ${isPaid ? "text-emerald-600" : "text-red-500"}`}>
              {isPaid ? 'Paid' : 'Pending'}
            </span>
          </div>

          {/* Details rows */}
          <div className="rounded-2xl bg-gray-50 divide-y divide-gray-100 overflow-hidden mb-5">
            {challan.challanNo && (
              <div className="flex items-center gap-3 px-4 py-3.5">
                <Hash className="h-4 w-4 text-gray-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Challan No</p>
                  <p className="text-sm font-semibold text-gray-800 truncate">{challan.challanNo}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <Calendar className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Issued On</p>
                <p className="text-sm font-semibold text-gray-800">{formatDate(challan.dateChallan)}</p>
              </div>
            </div>
            {challan.locationChallan && (
              <div className="flex items-center gap-3 px-4 py-3.5">
                <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Location</p>
                  <p className="text-sm font-semibold text-gray-800">{challan.locationChallan}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3 px-4 py-3.5">
              <ShieldCheck className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Source</p>
                <p className="text-sm font-semibold text-gray-800">Challan Setu</p>
              </div>
            </div>
          </div>

          {/* Violations */}
          {challan.detailsViolation?.length > 0 && (
            <div>
              <p className="text-[10px] font-black tracking-[0.2em] text-gray-400 uppercase mb-2 px-0.5">Violations</p>
              <div className="space-y-2">
                {challan.detailsViolation.map((v, i) => (
                  <div key={i} className="rounded-xl bg-gray-50 px-4 py-3.5 flex items-start gap-3">
                    <div className="mt-0.5 h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(245,200,66,0.2)" }}>
                      <span className="text-[10px] font-black" style={{ color: "#b8941c" }}>{i + 1}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-800 leading-snug">{v.offence}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FOMO warning — only for unpaid */}
          {!isPaid && (
            <div className="mt-5 rounded-2xl bg-red-50 border border-red-100 px-4 py-4">
              <p className="text-xs font-black text-red-600 uppercase tracking-wider mb-2">⚠️ Don't ignore this</p>
              <ul className="space-y-1.5">
                {[
                  'Unpaid challans can lead to driving licence suspension',
                  'Vehicle registration renewal may be blocked',
                  'Penalties increase over time with court notices',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-red-400 flex-shrink-0" />
                    <p className="text-xs text-red-700 leading-snug">{item}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>{/* end scrollable content */}
      </div>{/* end sheet */}
    </div>,
    document.body
  );
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** Scraped offence text is ALL-CAPS and sometimes doubled ("ABC ABC"); tidy it. */
function cleanOffence(raw?: string) {
  let s = (raw || 'Traffic Violation').replace(/\s+/g, ' ').trim();
  const words = s.split(' ');
  if (words.length >= 2 && words.length % 2 === 0) {
    const h = words.length / 2;
    if (words.slice(0, h).join(' ').toLowerCase() === words.slice(h).join(' ').toLowerCase()) {
      s = words.slice(0, h).join(' ');
    }
  }
  return titleCase(s);
}

function ViolationCard({ challan, onClick }: { challan: ChallanEntry; onClick: () => void }) {
  const offence = cleanOffence(challan.detailsViolation?.[0]?.offence);
  const amount = Number(challan.amountChallan) || 0;
  const location = challan.locationChallan;
  const isPaid = challan.status?.toUpperCase() === 'PAID';

  return (
    <button
      onClick={onClick}
      className="group block w-full overflow-hidden rounded-2xl border border-gray-300/70 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md"
    >
      <div className="px-5 pt-5 pb-5">
        <div className="flex items-start justify-between gap-4">
          <p className="min-w-0 text-[15px] font-semibold leading-snug text-gray-900">{offence}</p>
          <span className="whitespace-nowrap text-[18px] font-extrabold tracking-tight text-gray-900">
            ₹{amount.toLocaleString('en-IN')}
          </span>
        </div>
        {location && (
          <p className="mt-3 flex items-start gap-2 text-[13px] leading-relaxed text-gray-500">
            <MapPin className="mt-[3px] h-3.5 w-3.5 shrink-0 text-gray-400" />
            <span className="line-clamp-2">{location}</span>
          </p>
        )}
      </div>

      {/* Footer: status/date on the left, CTA on the right */}
      <div className="flex items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/60 px-5 py-3 transition-colors group-hover:bg-amber-50/70">
        <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
          <Clock className="h-3.5 w-3.5" />
          {isPaid ? (
            'Paid'
          ) : (
            <>Pending since <span className="font-semibold text-gray-600">{formatDate(challan.dateChallan)}</span></>
          )}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
          Challan details
          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>

      {/* Warning strip */}
      {!isPaid && challan.court_status_desc && (
        <div className="flex items-center gap-1.5 border-t border-red-100 bg-red-50/70 px-5 py-2.5 text-[11px] font-semibold text-red-600">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{challan.court_status_desc}</span>
        </div>
      )}
    </button>
  );
}

function ChallanGroup({
  title,
  challans,
  onSelect,
}: {
  title: string;
  challans: ChallanEntry[];
  onSelect: (c: ChallanEntry) => void;
}) {
  if (challans.length === 0) return null;
  return (
    <div>
      <div className="mb-3 flex items-center gap-2 px-0.5">
        <h3 className="text-[17px] font-bold tracking-tight text-gray-900">{title}</h3>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[15px] font-bold text-gray-500">
          {challans.length}
        </span>
      </div>
      <div className="space-y-3">
        {challans.map((c, i) => (
          <ViolationCard key={`${title}-${i}`} challan={c} onClick={() => onSelect(c)} />
        ))}
      </div>
    </div>
  );
}

function ChallanResults({ challans, confirmed, paidCount = 0 }: { challans: ChallanEntry[]; confirmed: boolean; paidCount?: number }) {
  const [selected, setSelected] = useState<ChallanEntry | null>(null);
  const [tab, setTab] = useState<'pending' | 'paid'>('pending');

  if (challans.length === 0 && paidCount === 0) {
    if (!confirmed) {
      // Scraper returned empty but didn't get explicit confirmation from eparivahan
      return (
        <div className="rounded-2xl bg-white shadow-sm px-5 py-4 flex items-center gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-amber-100">
            <span className="text-sm">⚠️</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800">Could not verify challan status</p>
            <p className="text-xs text-gray-400 mt-0.5">Our team will check manually for your vehicle.</p>
          </div>
        </div>
      );
    }
    return (
      <div className="rounded-2xl bg-white shadow-sm px-5 py-4 flex items-center gap-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-800">No pending challans found</p>
          <p className="text-xs text-gray-400 mt-0.5">Your vehicle has a clean record.</p>
        </div>
      </div>
    );
  }

  const pending = challans.filter((c) => c.status?.toUpperCase() !== 'PAID');
  const paid = challans.filter((c) => c.status?.toUpperCase() === 'PAID');
  const dueAmount = pending.reduce((s, c) => s + (Number(c.amountChallan) || 0), 0);
  const active = tab === 'pending' ? pending : paid;
  // Paid details are often login-gated by the provider, so the reported count
  // can exceed the number of paid line-items we actually have.
  const paidTabCount = Math.max(paid.length, paidCount);
  const paidGated = tab === 'paid' && paid.length === 0 && paidTabCount > 0;

  const tabs = [
    { key: 'pending' as const, label: 'Pending', count: pending.length },
    { key: 'paid' as const, label: 'Paid', count: paidTabCount },
  ];

  return (
    <div className="space-y-4">
      {/* Summary header */}
      <div
        className="relative overflow-hidden rounded-2xl px-6 py-5 shadow-lg"
        style={{ background: 'linear-gradient(135deg, #1c1c24 0%, #2a2733 55%, #1a1a22 100%)' }}
      >
        {/* Warm glow accents */}
        <div className="pointer-events-none absolute -top-10 -right-8 h-40 w-40 rounded-full bg-yellow-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-6 h-32 w-32 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300/80">Total outstanding</p>
          <p className="mt-1.5 text-[34px] font-black leading-none tracking-tight" style={{ color: '#f5c842' }}>
            ₹{dueAmount.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Pending / Paid tabs */}
      <div className="flex items-center justify-center gap-48 border-b border-gray-200">
        {tabs.map((t) => {
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`relative -mb-px px-1 pb-3 text-[15px] font-semibold transition-colors ${isActive ? 'text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
            >
              {t.label}
              <span className={`ml-1.5 text-[13px] font-semibold ${isActive ? 'text-gray-500' : 'text-gray-300'}`}>{t.count}</span>
              {isActive && <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full" style={{ background: '#f5c842' }} />}
            </button>
          );
        })}
      </div>

      {/* Active list */}
      {paidGated ? (
        <div className="rounded-2xl border border-gray-200/70 bg-white px-5 py-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-50">
            <Lock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="text-sm font-semibold text-gray-800">
            {paidTabCount} paid challan{paidTabCount > 1 ? 's' : ''} found
          </p>
          <p className="mt-1 text-[13px] text-gray-400">
            Details of paid challans are available after verification.
          </p>
        </div>
      ) : active.length > 0 ? (
        <div className="space-y-6">
          <ChallanGroup
            title="Online Challans"
            challans={active.filter((c) => c.challanType?.toLowerCase() !== 'court')}
            onSelect={setSelected}
          />
          <ChallanGroup
            title="Court Challans"
            challans={active.filter((c) => c.challanType?.toLowerCase() === 'court')}
            onSelect={setSelected}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-gray-200/70 bg-white px-5 py-10 text-center">
          <p className="text-sm font-semibold text-gray-700">
            {tab === 'pending' ? 'No pending challans' : 'No paid challans to show'}
          </p>
          <p className="mt-1 text-[13px] text-gray-400">
            {tab === 'pending'
              ? 'This vehicle has no pending challans right now.'
              : 'Paid challan history will appear here once available.'}
          </p>
        </div>
      )}

      {selected && <ChallanDetailSheet challan={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export function PublicChallanSection({ vehicleNumber }: Props) {
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [challans, setChallans] = useState<ChallanEntry[]>([]);
  const [paidCount, setPaidCount] = useState(0);

  useEffect(() => {
    challansApi.getPublic(vehicleNumber)
      .then(res => { setChallans(res.data.challans ?? []); setPaidCount(res.data.paidCount ?? 0); setStatus('done'); })
      .catch(() => setStatus('error'));
  }, [vehicleNumber]);

  if (status === 'loading') {
    return (
      <div className="rounded-2xl bg-white shadow-sm px-5 py-4 flex items-center gap-3">
        <Loader2 className="h-4 w-4 animate-spin text-blue-400 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-gray-700">Checking challan records…</p>
          <p className="text-xs text-gray-400 mt-0.5">Fetching from our database</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="rounded-2xl bg-white shadow-sm px-5 py-4 flex items-center gap-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-amber-100">
          <span className="text-sm">⚠️</span>
        </div>
        <div>
          <p className="text-sm font-bold text-gray-800">Could not fetch challan data</p>
          <p className="text-xs text-gray-400 mt-0.5">Use the live check below for real-time results.</p>
        </div>
      </div>
    );
  }

  return <ChallanResults challans={challans} confirmed={true} paidCount={paidCount} />;
}

export function EparivahanChallanSection({ vehicleNumber }: Props) {
  const [stage, setStage] = useState<Stage>({ name: 'idle' });
  const [otp, setOtp] = useState('');
  const otpRef = useRef<HTMLInputElement>(null);

  async function handleSendOtp() {
    setStage({ name: 'sending' });
    try {
      const res = await challansApi.eparivahanInitiate(vehicleNumber);
      const data = res.data;
      if (!data.otpRequired) {
        setStage({ name: 'done', challans: data.challans, confirmed: data.confirmed });
      } else {
        setStage({ name: 'otp_entry', sessionId: data.sessionId, otpMessage: data.otpMessage });
        setTimeout(() => otpRef.current?.focus(), 100);
      }
    } catch (err: any) {
      const raw = err?.response?.data?.message || err?.message || 'Something went wrong.';
      const msg = friendlyError(raw);
      const isInvalidMobile = raw.toLowerCase().includes('invalid') || raw.toLowerCase().includes('not available');
      setStage({ name: 'error', message: msg, isInvalidMobile, canRetry: true });
    }
  }

  async function handleVerifyOtp() {
    if (stage.name !== 'otp_entry') return;
    if (!otp.trim()) { otpRef.current?.focus(); return; }
    const sessionId = stage.sessionId;
    setStage({ name: 'verifying' });
    try {
      const res = await challansApi.eparivahanVerify(sessionId, otp.trim());
      setStage({ name: 'done', challans: res.data.challans ?? [], confirmed: true });
    } catch (err: any) {
      const raw = err?.response?.data?.message || err?.message || 'OTP verification failed.';
      setStage({ name: 'error', message: friendlyError(raw), canRetry: true });
    }
  }

  if (stage.name === 'idle') {
    return (
      <div className="rounded-2xl bg-white shadow-sm overflow-hidden">
        <div className="flex">
          <div className="w-1 flex-shrink-0 bg-blue-400" />
          <div className="flex-1 px-5 py-5">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="h-4 w-4 text-blue-500" />
              <p className="text-[10px] font-black tracking-[0.2em] text-blue-600 uppercase">Live Challan Check</p>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Get real-time challan data directly from eparivahan via OTP on your registered mobile.
            </p>
            <button
              onClick={handleSendOtp}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all"
            >
              Send OTP on eparivahan
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage.name === 'sending') {
    return (
      <div className="rounded-2xl bg-white shadow-sm px-5 py-4 flex items-center gap-3">
        <Loader2 className="h-4 w-4 animate-spin text-blue-400 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-gray-700">Sending OTP to registered mobile…</p>
          <p className="text-xs text-gray-400 mt-0.5">please wait</p>
        </div>
      </div>
    );
  }

  if (stage.name === 'otp_entry') {
    const sessionId = stage.sessionId;
    return (
      <div className="w-full min-w-0 rounded-2xl bg-white shadow-sm overflow-hidden">
        <div className="flex min-w-0">
          <div className="w-1 flex-shrink-0 bg-emerald-400" />
          <div className="flex-1 min-w-0 px-5 py-5">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <p className="text-[10px] font-black tracking-[0.2em] text-emerald-600 uppercase">OTP Sent</p>
            </div>
            <p className="text-sm font-semibold text-gray-800 mb-1 font-mono break-words">{stage.otpMessage}</p>
            <p className="text-xs text-gray-400 mb-4">Enter the OTP below to fetch your challan details.</p>
            <div className="flex gap-2">
              <input
                ref={otpRef}
                type="number"
                inputMode="numeric"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.slice(0, 8))}
                onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtp()}
                className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-900 placeholder-gray-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                onClick={handleVerifyOtp}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all whitespace-nowrap"
              >
                Verify OTP
              </button>
            </div>
            <p className="mt-3 text-xs text-gray-400">
              Didn&apos;t receive?{' '}
              <button
                onClick={handleSendOtp}
                className="font-semibold text-blue-600 hover:underline"
              >
                Resend OTP
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (stage.name === 'verifying') {
    return (
      <div className="rounded-2xl bg-white shadow-sm px-5 py-4 flex items-center gap-3">
        <Loader2 className="h-4 w-4 animate-spin text-blue-400 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-gray-700">Fetching your challan data…</p>
          <p className="text-xs text-gray-400 mt-0.5">This takes a few seconds</p>
        </div>
      </div>
    );
  }

  if (stage.name === 'error') {
    return (
      <div className="rounded-2xl bg-white shadow-sm overflow-hidden">
        <div className="flex">
          <div className={`w-1 flex-shrink-0 ${stage.isInvalidMobile ? 'bg-red-400' : 'bg-amber-400'}`} />
          <div className="flex-1 px-5 py-5">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">{stage.isInvalidMobile ? '📵' : '⚠️'}</span>
              <p className={`text-[10px] font-black tracking-[0.2em] uppercase ${stage.isInvalidMobile ? 'text-red-600' : 'text-amber-600'}`}>
                {stage.isInvalidMobile ? 'Mobile Not Registered' : 'Could Not Fetch Data'}
              </p>
            </div>
            <p className="text-sm font-semibold text-gray-800 mb-1">
              {stage.isInvalidMobile ? 'Mobile number not found in VAHAN' : 'Could not fetch challan data'}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">{stage.message}</p>
            {stage.isInvalidMobile && (
              <p className="text-xs text-gray-400 mt-2">
                Update your mobile at{' '}
                <a href="https://parivahan.gov.in/parivahan" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:underline">
                  parivahan.gov.in
                </a>
              </p>
            )}
            {stage.canRetry && (
              <button
                onClick={() => { setOtp(''); setStage({ name: 'idle' }); }}
                className="mt-3 text-xs font-semibold text-blue-600 hover:underline"
              >
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // done
  return <ChallanResults challans={stage.challans} confirmed={stage.confirmed} />;
}
