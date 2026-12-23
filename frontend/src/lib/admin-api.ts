import axios from "axios";
import type {
  DashboardData,
  UsersResponse,
  UserDetail,
  AuditLogsResponse,
  AdminUser,
  AdminAccount,
  AdminRole,
  AdminNote,
  LeadsResponse,
  ListLeadsParams,
  ListUsersParams,
  ListAuditLogsParams,
  ChallanSearch,
  QrScanSummary,
  QrScansResponse,
} from "@/types/admin";

const axiosInstance = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL}/api`,
});

axiosInstance.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("admin_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      !window.location.pathname.includes("/admin/login")
    ) {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");
      window.location.href = "/admin/login";
    }
    return Promise.reject(error);
  }
);

export interface AdminPayment {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  status: string;
  amount: number; // paise
  currency: string;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  vehicleNumber: string | null;
  challanCount: number | null;
  challanAmount: number | null; // paise
  convenienceFee: number | null; // paise — our gross fee
  gstAmount: number | null; // paise
  gatewayFee: number | null; // paise
  razorpayFee: number | null; // paise — Razorpay's actual commission (all-in)
  paymentMethod: string | null; // upi | card | netbanking | wallet
  settledToBankPaise: number | null; // paise — amount − Razorpay fee (lands in bank)
  netProfitPaise: number | null; // paise — convenienceFee − Razorpay fee (null until PAID)
  feeEstimated: boolean; // true when the Razorpay fee was estimated (legacy row)
  // Snapshot of the exact challans paid for (amounts in rupees).
  challansJson: Array<{ amount?: number; challanType?: string; dateChallan?: string; offence?: string }> | null;
  refundStatus: string | null;
  refundedAmount: number | null; // paise
  verifiedVia: string | null;
  createdAt: string;
  updatedAt: string;
  // Linked CRM lead (matched by phone/vehicle) — source of truth for settlement.
  leadId: string | null;
  challanSettled: string | null; // "yes" | "no" | "initiated"
}

export interface PaymentsResponse {
  items: AdminPayment[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface PaymentsStats {
  paidCount: number;
  failedCount: number;
  totalCollectedPaise: number;
  todayCollectedPaise: number;
  monthCollectedPaise: number;
  totalRefundedPaise: number;
  totalProfitPaise: number; // gross (convenience fee, before Razorpay cut)
  todayProfitPaise: number;
  monthProfitPaise: number;
  totalGatewayFeePaise: number; // Razorpay commission (real + estimated for legacy)
  todayGatewayFeePaise: number;
  monthGatewayFeePaise: number;
  totalSettledToBankPaise: number; // collected − Razorpay commission (lands in bank)
  todaySettledToBankPaise: number;
  monthSettledToBankPaise: number;
  totalNetProfitPaise: number; // gross − Razorpay commission
  todayNetProfitPaise: number;
  monthNetProfitPaise: number;
  estimatedFeeCount?: number; // paid rows still using an estimated (not real Razorpay) fee
}

export interface BankSettlement {
  id: string;
  netPaise: number; // actually credited to bank
  feesPaise: number;
  taxPaise: number;
  deductionPaise: number;
  grossPaise: number;
  utr: string | null;
  status: string; // created | processed | failed
  createdAt: string | null;
}

export interface SettlementsResponse {
  configured: boolean;
  error?: boolean;
  items: BankSettlement[];
  totalNetPaise: number;
  totalDeductionPaise: number;
}

export const adminApi = {
  login: async (email: string, password: string) => {
    const res = await axiosInstance.post<{
      accessToken: string;
      admin: AdminUser;
    }>("/admin/auth/login", { email, password });
    return res.data;
  },

  me: async () => {
    const res = await axiosInstance.get<AdminUser>("/admin/auth/me");
    return res.data;
  },

  dashboard: async () => {
    const res = await axiosInstance.get<DashboardData>("/admin/dashboard");
    return res.data;
  },

  leads: async (params: ListLeadsParams = {}) => {
    const res = await axiosInstance.get<LeadsResponse>("/admin/leads", {
      params,
    });
    return res.data;
  },

  leadsStats: async () => {
    const res = await axiosInstance.get<{
      total: number; converted: number; dead: number; followUp: number;
      paymentDone: number; totalRevenue: number; totalSettled: number;
      totalDiscount: number; totalChallanValue: number;
    }>('/admin/leads/stats');
    return res.data;
  },

  leadsDaily: async () => {
    const res = await axiosInstance.get<{
      todayCount: number;
      monthUniqueTotal: number;
      days: { date: string; count: number }[];
    }>('/admin/leads/daily');
    return res.data;
  },

  leadDetail: async (id: string) => {
    const res = await axiosInstance.get<import("@/types/admin").Lead>(`/admin/leads/${id}`);
    return res.data;
  },

  payments: async (params: { page?: number; limit?: number; search?: string; status?: string } = {}) => {
    const res = await axiosInstance.get<PaymentsResponse>("/admin/payments", { params });
    return res.data;
  },

  paymentsStats: async () => {
    const res = await axiosInstance.get<PaymentsStats>("/admin/payments/stats");
    return res.data;
  },

  settlements: async () => {
    const res = await axiosInstance.get<SettlementsResponse>("/admin/payments/settlements");
    return res.data;
  },

  updateLead: async (id: string, data: {
    crmStatus?: string;
    paymentStatus?: string;
    challanSettled?: string;
    totalChallan?: number | null;
    paidAmount?: number | null;
    settledAmount?: number | null;
    discountGiven?: number | null;
  }) => {
    const res = await axiosInstance.patch<import("@/types/admin").Lead>(`/admin/leads/${id}`, data);
    return res.data;
  },

  updateLeadLawyerStatus: async (id: string, lawyerStatus: string) => {
    const res = await axiosInstance.patch<import("@/types/admin").Lead>(`/admin/leads/${id}/lawyer-status`, { lawyerStatus });
    return res.data;
  },

  getLeadStatusHistory: async (leadId: string) => {
    const res = await axiosInstance.get<import("@/types/admin").LeadStatusHistoryEntry[]>(
      `/admin/leads/${leadId}/status-history`
    );
    return res.data;
  },

  users: async (params: ListUsersParams = {}) => {
    const res = await axiosInstance.get<UsersResponse>("/admin/users", {
      params,
    });
    return res.data;
  },

  userDetail: async (id: string) => {
    const res = await axiosInstance.get<UserDetail>(`/admin/users/${id}`);
    return res.data;
  },

  userSearches: async (id: string, page = 1, limit = 10) => {
    const res = await axiosInstance.get<{
      searches: ChallanSearch[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/users/${id}/searches`, { params: { page, limit } });
    return res.data;
  },

  userNotes: async (id: string) => {
    const res = await axiosInstance.get<AdminNote[]>(
      `/admin/users/${id}/notes`
    );
    return res.data;
  },

  addNote: async (userId: string, content: string, isPinned = false) => {
    const res = await axiosInstance.post<AdminNote>(
      `/admin/users/${userId}/notes`,
      { content, isPinned }
    );
    return res.data;
  },

  deleteNote: async (userId: string, noteId: string) => {
    await axiosInstance.delete(`/admin/users/${userId}/notes/${noteId}`);
  },

  changeUserStatus: async (
    userId: string,
    status: string,
    reason?: string
  ) => {
    const res = await axiosInstance.post(`/admin/users/${userId}/status`, {
      status,
      reason,
    });
    return res.data;
  },

  toggleUserActive: async (
    userId: string,
    isActive: boolean,
    reason?: string
  ) => {
    const res = await axiosInstance.put(
      `/admin/users/${userId}/toggle-active`,
      { isActive, reason }
    );
    return res.data;
  },

  getLeadChallans: async (leadId: string) => {
    const res = await axiosInstance.get<import("@/types/admin").LeadChallan[]>(
      `/admin/leads/${leadId}/challans`
    );
    return res.data;
  },

  createLeadChallan: async (
    leadId: string,
    data: { challanNumber: string; realAmount?: number | null; amount: number; location: string; settledAmount?: number | null }
  ) => {
    const res = await axiosInstance.post<import("@/types/admin").LeadChallan>(
      `/admin/leads/${leadId}/challans`,
      data
    );
    return res.data;
  },

  updateLeadChallan: async (
    leadId: string,
    challanId: string,
    data: { challanNumber?: string; realAmount?: number | null; amount?: number; location?: string; settledAmount?: number | null }
  ) => {
    const res = await axiosInstance.patch<import("@/types/admin").LeadChallan>(
      `/admin/leads/${leadId}/challans/${challanId}`,
      data
    );
    return res.data;
  },

  deleteLeadChallan: async (leadId: string, challanId: string) => {
    await axiosInstance.delete(`/admin/leads/${leadId}/challans/${challanId}`);
  },

  getUserChallans: async (userId: string) => {
    const res = await axiosInstance.get<import("@/types/admin").UserChallan[]>(
      `/admin/users/${userId}/challans`
    );
    return res.data;
  },

  createUserChallan: async (
    userId: string,
    data: { challanNumber: string; amount: number; location: string; settledAmount?: number | null }
  ) => {
    const res = await axiosInstance.post<import("@/types/admin").UserChallan>(
      `/admin/users/${userId}/challans`,
      data
    );
    return res.data;
  },

  updateUserChallan: async (
    userId: string,
    challanId: string,
    data: { challanNumber?: string; amount?: number; location?: string; settledAmount?: number | null }
  ) => {
    const res = await axiosInstance.patch<import("@/types/admin").UserChallan>(
      `/admin/users/${userId}/challans/${challanId}`,
      data
    );
    return res.data;
  },

  deleteUserChallan: async (userId: string, challanId: string) => {
    await axiosInstance.delete(`/admin/users/${userId}/challans/${challanId}`);
  },

  auditLogs: async (params: ListAuditLogsParams = {}) => {
    const res = await axiosInstance.get<AuditLogsResponse>(
      "/admin/audit-logs",
      { params }
    );
    return res.data;
  },

  exportUsers: async (params: {
    dateFrom?: string;
    dateTo?: string;
    status?: string;
  }) => {
    const res = await axiosInstance.get("/admin/export/users", {
      params,
      responseType: "blob",
    });
    return res.data as Blob;
  },

  qrScansSummary: async () => {
    const res = await axiosInstance.get<QrScanSummary>("/admin/qr-scans/summary");
    return res.data;
  },

  qrScans: async (params: { source?: string; page?: number; limit?: number } = {}) => {
    const res = await axiosInstance.get<QrScansResponse>("/admin/qr-scans", { params });
    return res.data;
  },

  listAdmins: async () => {
    const res = await axiosInstance.get<AdminAccount[]>("/admin/auth/admins");
    return res.data;
  },

  createAdmin: async (data: {
    email: string;
    name: string;
    password: string;
    role?: AdminRole;
    vehiclePrefixes?: string[];
  }) => {
    const res = await axiosInstance.post<AdminAccount>("/admin/auth/admins", data);
    return res.data;
  },

  updateAdmin: async (
    id: string,
    data: { name?: string; role?: AdminRole; isActive?: boolean; vehiclePrefixes?: string[] }
  ) => {
    const res = await axiosInstance.put<AdminAccount>(`/admin/auth/admins/${id}`, data);
    return res.data;
  },

  resetAdminPassword: async (id: string, newPassword: string) => {
    const res = await axiosInstance.put(`/admin/auth/admins/${id}/reset-password`, { newPassword });
    return res.data;
  },

  deleteAdmin: async (id: string) => {
    await axiosInstance.delete(`/admin/auth/admins/${id}`);
  },

  heartbeat: async () => {
    await axiosInstance.post("/admin/auth/heartbeat");
  },

};

export default axiosInstance;
