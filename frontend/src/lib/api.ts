import axios from 'axios';
import { trackEvent } from './analytics';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000, // 30-second timeout for all requests
});

// Attach the logged-in user's JWT to every request, when present.
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('challan_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Auth (passwordless, no-OTP) ─────────────────────
export const authApi = {
  login: (phone: string, name?: string) =>
    api.post<{
      accessToken: string;
      user: { id: string; phone: string; name: string | null };
      isNewUser: boolean;
    }>('/auth/login', { phone, name }),
};

// ─── User profile ────────────────────────────────────
export interface UserProfile {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
}

export const usersApi = {
  getMe: () => api.get<UserProfile>('/users/me'),
  updateMe: (data: { name?: string; email?: string; phone?: string }) =>
    api.put<UserProfile>('/users/me', data),
};

/**
 * A key stable across retries of the SAME submission attempt (generate once
 * before the first try, reuse it on the retry) so the backend can dedupe a
 * request that actually succeeded but timed out client-side before the
 * response arrived — the classic cause of duplicate lead submissions.
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

// ─── Analytics helpers (GA4) ─────────────────────────
function trackChallanResults(challans: ChallanEntry[] | undefined, extra: Record<string, unknown>) {
  const list = challans ?? [];
  trackEvent('challan_results_viewed', {
    challan_count: list.length,
    total_amount: list.reduce((sum, c) => sum + (c.amountChallan || 0), 0),
    ...extra,
  });
}

// ─── Challans (public) ───────────────────────────────
export const challansApi = {
  getPublic: (vehicleNumber: string) => {
    trackEvent('challan_search_started', { method: 'public' });
    const req = api.get<{ challans: ChallanEntry[]; paidCount?: number }>('/challans/public', {
      params: { vehicle: vehicleNumber },
      timeout: 35000,
    });
    req
      .then((res) => trackChallanResults(res.data?.challans, { method: 'public' }))
      .catch(() => trackEvent('challan_search_failed', { method: 'public' }));
    return req;
  },

  eparivahanInitiate: (vehicleNumber: string) => {
    trackEvent('challan_search_started', { method: 'eparivahan' });
    const req = api.post<
      | { otpRequired: false; challans: ChallanEntry[]; confirmed: boolean }
      | { otpRequired: true; sessionId: string; otpMessage: string }
    >('/challans/eparivahan/initiate', { vehicleNumber }, { timeout: 60000 });
    req
      .then((res) => {
        if (res.data && res.data.otpRequired === false) {
          trackChallanResults(res.data.challans, { method: 'eparivahan', step: 'initiate' });
        } else {
          trackEvent('challan_otp_required', { method: 'eparivahan' });
        }
      })
      .catch(() => trackEvent('challan_search_failed', { method: 'eparivahan', step: 'initiate' }));
    return req;
  },

  eparivahanVerify: (sessionId: string, otp: string) => {
    const req = api.post<{ challans: ChallanEntry[] }>('/challans/eparivahan/verify', { sessionId, otp }, { timeout: 30000 });
    req
      .then((res) => trackChallanResults(res.data?.challans, { method: 'eparivahan', step: 'verify' }))
      .catch(() => trackEvent('challan_search_failed', { method: 'eparivahan', step: 'verify' }));
    return req;
  },
};

export interface ChallanEntry {
  challanNo: string;
  dateChallan: string;
  amountChallan: number;
  status: string;
  locationChallan: string;
  detailsViolation: { offence: string; penalty: string | number | null }[];
  challan_search_source: string;
  /** 'Online' | 'Court' — the kind of challan, when the provider reports it. */
  challanType?: string;
  /** Provider status message, e.g. "Challan may go to court soon". */
  court_status_desc?: string;
  /** True when this challan was already paid through Challan Setu (server overlay —
   *  the govt feed lags, so it may still report the challan as pending). */
  paidViaChallanSetu?: boolean;
}

// ─── Leads ──────────────────────────────────────────
export const leadsApi = {
  create: (data: {
    fullName: string;
    mobileNumber: string;
    vehicleNumber: string;
    consentAccepted: boolean;
    source?: 'homepage' | 'city_page' | 'insurance';
    city?: string;
    idempotencyKey: string;
  }) => {
    const req = api.post('/leads', data, { timeout: 25000 });
    req
      .then(() => trackEvent('lead_submitted', { source: data.source ?? 'homepage', city: data.city ?? null }))
      .catch(() => {});
    return req;
  },
};

// ─── Recovery Leads ─────────────────────────────────
export const recoveryLeadsApi = {
  create: (data: {
    fullName: string;
    mobileNumber: string;
    vehicleNumber: string;
    consentAccepted: boolean;
    idempotencyKey: string;
  }) => {
    const req = api.post('/leads', {
      ...data,
      source: 'vehicle_recovery',
      notes: '[VEHICLE RECOVERY]',
    }, { timeout: 25000 });
    req
      .then(() => trackEvent('lead_submitted', { source: 'vehicle_recovery' }))
      .catch(() => {});
    return req;
  },
};

// ─── Payments (Razorpay) ────────────────────────────
export interface CreateOrderResponse {
  keyId: string;
  orderId: string;
  amount: number; // paise
  currency: string;
  name: string;
  phone: string;
  email: string | null;
}

export interface ChallanOrderBreakdown {
  count: number;
  challanAmount: number; // paise
  convenienceFee: number; // paise
  gst: number; // paise
  gatewayFee: number; // paise
  total: number; // paise
}

export const paymentsApi = {
  createOrder: (data: {
    amount: number; // rupees
    name: string;
    phone: string;
    email?: string;
    note?: string;
  }) => api.post<CreateOrderResponse>('/payments/order', data, { timeout: 25000 }),

  // Server computes & validates the amount from the selected challans.
  createChallanOrder: (data: {
    vehicleNumber: string;
    name: string;
    phone: string;
    email?: string;
    challans: Array<{ amount: number; challanNo?: string; challanType?: string; dateChallan?: string; offence?: string }>;
  }) =>
    api.post<CreateOrderResponse & { breakdown: ChallanOrderBreakdown }>(
      '/payments/challan-order',
      data,
      { timeout: 30000 },
    ),

  verify: (data: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) => api.post<{ success: boolean; status: PaymentStatusValue; orderId: string }>('/payments/verify', data, { timeout: 25000 }),

  getStatus: (orderId: string) =>
    api.get<{ orderId: string; status: PaymentStatusValue; amount: number }>(`/payments/status/${orderId}`, { timeout: 20000 }),

  getInvoice: (orderId: string) =>
    api.get<InvoiceData>(`/payments/invoice/${orderId}`, { timeout: 20000 }),
};

export interface InvoiceData {
  invoiceNo: string;
  date: string;
  orderId: string;
  paymentId: string | null;
  status: string;
  currency: string;
  customer: { name: string | null; phone: string | null; email: string | null };
  vehicleNumber: string | null;
  challans: Array<{ amount: number; challanType?: string; dateChallan?: string; offence?: string }>;
  breakdown: {
    count: number;
    challanAmount: number;
    convenienceFee: number;
    gst: number;
    gatewayFee: number;
    total: number;
  };
}

export type PaymentStatusValue =
  | 'CREATED'
  | 'AUTHORIZED'
  | 'PAID'
  | 'FAILED'
  | 'VERIFICATION_FAILED'
  | 'FLAGGED'
  | 'PENDING';

export default api;
