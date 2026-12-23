import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { UserLifecycleStatus, AdminRole, Prisma, PaymentStatus } from '@prisma/client';
import { estimateGatewayFeePaise } from '../payments/challan-pricing';
import Razorpay = require('razorpay');

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  private readonly cache = new Map<string, { value: any; expiresAt: number }>();
  // Lawyers handle challan settlement / vehicle recovery cases, not insurance leads.
  private static readonly LAWYER_EXCLUDED_SOURCES = ['insurance'];

  constructor(private readonly prisma: PrismaService) {}

  private getCached<T>(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (entry && entry.expiresAt > Date.now()) return entry.value as T;
    this.cache.delete(key);
    return undefined;
  }

  private setCached(key: string, value: any, ttlMs: number) {
    this.cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  // ─── Dashboard ────────────────────────────────────────────────────────────

  async getDashboardStats() {
    const cached = this.getCached<any>('dashboard');
    if (cached) return cached;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      newUsersToday,
      totalLeads,
      leadsToday,
      totalSearches,
      statusBreakdown,
      recentActivity,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.lead.count(),
      this.prisma.lead.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.challanSearch.count(),
      this.prisma.user.groupBy({ by: ['lifecycleStatus'], _count: { _all: true } }),
      this.prisma.auditLog.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, phone: true, name: true } } },
      }),
    ]);

    const result = {
      summary: {
        totalUsers,
        newUsersToday,
        totalLeads,
        leadsToday,
        totalSearches,
      },
      statusBreakdown: statusBreakdown.map((s) => ({
        status: s.lifecycleStatus,
        count: s._count._all,
      })),
      activityFeed: recentActivity,
    };
    this.setCached('dashboard', result, 60_000);
    return result;
  }

  // `undefined` = caller isn't a lawyer, so no restriction applies at all.
  //
  // A lead round-robin ASSIGNED to a lawyer (see LawyerAssignmentService)
  // belongs exclusively to that lawyer, full stop — that's what "assignment"
  // means. A lead with no assignment yet (created before this feature
  // existed, or no eligible lawyer existed at creation time) falls back to
  // the older prefix-membership check, so pre-existing data everyone could
  // already see doesn't just vanish.
  private lawyerVisibilityFilter(lawyerCtx?: { id: string; vehiclePrefixes: string[] }) {
    if (lawyerCtx === undefined) return null;
    if (lawyerCtx.vehiclePrefixes.length === 0) return { assignedLawyerId: lawyerCtx.id };
    const prefixMatch = {
      OR: lawyerCtx.vehiclePrefixes.map((prefix) => ({ vehicleNumber: { startsWith: prefix, mode: 'insensitive' as const } })),
    };
    return {
      OR: [
        { assignedLawyerId: lawyerCtx.id },
        { AND: [{ assignedLawyerId: null }, prefixMatch] },
      ],
    };
  }

  private assertLeadVisible(
    lead: { vehicleNumber: string; assignedLawyerId: string | null },
    lawyerCtx?: { id: string; vehiclePrefixes: string[] },
  ) {
    if (lawyerCtx === undefined) return;
    if (lead.assignedLawyerId !== null) {
      if (lead.assignedLawyerId !== lawyerCtx.id) throw new NotFoundException('Lead not found');
      return;
    }
    if (lawyerCtx.vehiclePrefixes.length === 0) throw new NotFoundException('Lead not found');
    const normalized = lead.vehicleNumber.trim().toUpperCase();
    const allowed = lawyerCtx.vehiclePrefixes.some((prefix) => normalized.startsWith(prefix.trim().toUpperCase()));
    if (!allowed) throw new NotFoundException('Lead not found');
  }

  // A lawyer never sees insurance leads, regardless of assignment/prefix —
  // enforced independently of ownership as defense in depth (leads are never
  // actually assigned to a lawyer for this source in the first place).
  private lawyerSourceFilter(lawyerCtx?: { id: string; vehiclePrefixes: string[] }) {
    if (lawyerCtx === undefined) return null;
    return { source: { notIn: AdminService.LAWYER_EXCLUDED_SOURCES } };
  }

  private assertSourceAllowed(source: string, lawyerCtx?: { id: string; vehiclePrefixes: string[] }) {
    if (lawyerCtx === undefined) return;
    if (AdminService.LAWYER_EXCLUDED_SOURCES.includes(source)) throw new NotFoundException('Lead not found');
  }

  async getLeads(params: {
    page?: number | string;
    limit?: number | string;
    search?: string;
    status?: string;
    source?: string;
    lawyerCtx?: { id: string; vehiclePrefixes: string[] };
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 25));
    const skip = (page - 1) * limit;

    const and: any[] = [];

    if (params.search) {
      const search = params.search.trim();
      and.push({
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { mobileNumber: { contains: search, mode: 'insensitive' } },
          { vehicleNumber: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    const visibilityFilter = this.lawyerVisibilityFilter(params.lawyerCtx);
    if (visibilityFilter) and.push(visibilityFilter);

    const sourceFilter = this.lawyerSourceFilter(params.lawyerCtx);
    if (sourceFilter) and.push(sourceFilter);

    const where: any = and.length > 0 ? { AND: and } : {};

    if (params.status) {
      where.crmStatus = params.status;
    }

    if (params.source) {
      where.source = params.source;
    }

    const [leads, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      leads,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // No longer takes a lawyer scope — lawyers are blocked from this endpoint
  // entirely (internal business metrics), so it's always the global stats.
  async getLeadsStats() {
    const cached = this.getCached<any>('leads-stats');
    if (cached) return cached;

    const [total, converted, dead, followUp, paymentDone, agg] = await Promise.all([
      this.prisma.lead.count(),
      this.prisma.lead.count({ where: { crmStatus: 'converted' } }),
      this.prisma.lead.count({ where: { crmStatus: 'dead' } }),
      this.prisma.lead.count({ where: { crmStatus: 'follow_up' } }),
      this.prisma.lead.count({ where: { paymentStatus: 'payment_done' } }),
      this.prisma.lead.aggregate({
        _sum: { paidAmount: true, settledAmount: true, discountGiven: true, totalChallan: true },
      }),
    ]);
    const result = {
      total,
      converted,
      dead,
      followUp,
      paymentDone,
      totalRevenue: agg._sum.paidAmount ?? 0,
      totalSettled: agg._sum.settledAmount ?? 0,
      totalDiscount: agg._sum.discountGiven ?? 0,
      totalChallanValue: agg._sum.totalChallan ?? 0,
    };
    this.setCached('leads-stats', result, 30_000);
    return result;
  }

  /**
   * Per-day unique-vehicle lead counts for the current month, bucketed by IST
   * calendar day (midnight to midnight, Asia/Kolkata). Duplicate vehicle numbers
   * within the same day are counted once (normalised: uppercase, non-alphanumerics
   * stripped), so each day shows the exact count of distinct vehicles. Drives the
   * Leads page daily counter + monthly graph.
   */
  async getLeadsDaily() {
    const cached = this.getCached<any>('leads-daily');
    if (cached) return cached;

    // createdAt is stored as UTC (timestamp without tz); interpret as UTC then
    // convert to IST so the day boundary is local midnight, not 05:30 IST.
    const IST = `("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata')`;
    const UNIQ = `COUNT(DISTINCT UPPER(REGEXP_REPLACE("vehicleNumber", '[^A-Za-z0-9]', '', 'g')))::int`;
    const monthFilter = `"vehicleNumber" IS NOT NULL AND "vehicleNumber" <> '' AND ${IST} >= date_trunc('month', (now() AT TIME ZONE 'Asia/Kolkata'))`;

    const [dailyRaw, monthTotalRows] = await Promise.all([
      this.prisma.$queryRawUnsafe<Array<{ day: string; count: number }>>(
        `SELECT (${IST}::date)::text AS day, ${UNIQ} AS count FROM leads WHERE ${monthFilter} GROUP BY day ORDER BY day`,
      ),
      this.prisma.$queryRawUnsafe<Array<{ count: number }>>(
        `SELECT ${UNIQ} AS count FROM leads WHERE ${monthFilter}`,
      ),
    ]);

    // Fill every day from the 1st of the IST month to IST today (gaps = 0) so the
    // graph is continuous. India is always UTC+5:30 (no DST), so a +5.5h shift
    // read in UTC gives the IST wall-clock date exactly.
    const countByDay = new Map(dailyRaw.map((r) => [r.day, Number(r.count)]));
    const istNow = new Date(Date.now() + 5.5 * 3600 * 1000);
    const y = istNow.getUTCFullYear();
    const m = istNow.getUTCMonth();
    const today = istNow.getUTCDate();
    const days: Array<{ date: string; count: number }> = [];
    for (let d = 1; d <= today; d++) {
      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ date: key, count: countByDay.get(key) ?? 0 });
    }

    const result = {
      todayCount: days.length ? days[days.length - 1].count : 0,
      monthUniqueTotal: Number(monthTotalRows[0]?.count ?? 0),
      days,
    };
    this.setCached('leads-daily', result, 60_000);
    return result;
  }

  // ─── Payments (actual Razorpay transactions) ────────────────────────────────

  async getPayments(params: {
    page?: number | string;
    limit?: number | string;
    search?: string;
    status?: string;
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 25));

    const where: Prisma.PaymentWhereInput = {};
    if (params.status && params.status !== 'all') {
      where.status = params.status as PaymentStatus;
    }
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { customerPhone: { contains: q } },
        { customerName: { contains: q, mode: 'insensitive' } },
        { customerEmail: { contains: q, mode: 'insensitive' } },
        { vehicleNumber: { contains: q.toUpperCase() } },
        { razorpayPaymentId: { contains: q } },
        { razorpayOrderId: { contains: q } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        // Sort by last activity (updatedAt), not order-creation time, so a payment
        // that was pending and gets PAID later (Razorpay delayed capture) jumps to
        // the top and is not missed — instead of staying buried on its old date.
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          razorpayOrderId: true,
          razorpayPaymentId: true,
          status: true,
          amount: true,
          currency: true,
          customerName: true,
          customerPhone: true,
          customerEmail: true,
          vehicleNumber: true,
          challanCount: true,
          challanAmount: true,
          convenienceFee: true,
          gstAmount: true,
          gatewayFee: true,
          razorpayFee: true,
          paymentMethod: true,
          challansJson: true,
          refundStatus: true,
          refundedAmount: true,
          verifiedVia: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    // Link each payment to its CRM lead (by phone, else vehicle) so the
    // "challan settled" status stays in sync with the Leads page — the lead is
    // the single source of truth. Batched into one query to avoid N+1.
    const norm10 = (s?: string | null) => (s || '').replace(/\D/g, '').slice(-10);
    const normVeh = (s?: string | null) => (s || '').toUpperCase().replace(/[\s-]/g, '');
    const phones = Array.from(new Set(items.map((p) => norm10(p.customerPhone)).filter((x) => x.length === 10)));
    const vehicles = Array.from(new Set(items.map((p) => normVeh(p.vehicleNumber)).filter(Boolean)));

    const or: Prisma.LeadWhereInput[] = [];
    if (phones.length) or.push({ mobileNumber: { in: phones } });
    if (vehicles.length) or.push({ vehicleNumber: { in: vehicles } });
    const leads = or.length
      ? await this.prisma.lead.findMany({
          where: { OR: or },
          orderBy: { createdAt: 'desc' },
          select: { id: true, mobileNumber: true, vehicleNumber: true, challanSettled: true },
        })
      : [];

    const byPhone = new Map<string, (typeof leads)[number]>();
    const byVehicle = new Map<string, (typeof leads)[number]>();
    for (const l of leads) {
      const ph = norm10(l.mobileNumber);
      if (ph && !byPhone.has(ph)) byPhone.set(ph, l); // most recent wins (ordered desc)
      const v = normVeh(l.vehicleNumber);
      if (v && !byVehicle.has(v)) byVehicle.set(v, l);
    }

    const itemsWithLead = items.map((p) => {
      const lead = byPhone.get(norm10(p.customerPhone)) || byVehicle.get(normVeh(p.vehicleNumber));
      // Net profit = our convenience fee − Razorpay's actual commission (all-in). Only
      // meaningful once PAID. Older paid rows have no stored fee → estimate at 2.36%.
      const isPaid = p.status === PaymentStatus.PAID;
      const feeEstimated = isPaid && p.razorpayFee == null;
      const gatewayPaise = p.razorpayFee ?? (isPaid ? estimateGatewayFeePaise(p.amount) : 0);
      // Settled to bank = what Razorpay actually credits us = amount − their fee.
      const settledToBankPaise = isPaid ? p.amount - gatewayPaise : null;
      // Net profit = settled − challan amount remitted to govt = convenience fee − fee.
      const netProfitPaise = isPaid ? (p.convenienceFee ?? 0) - gatewayPaise : null;
      return { ...p, leadId: lead?.id ?? null, challanSettled: lead?.challanSettled ?? null, settledToBankPaise, netProfitPaise, feeEstimated };
    });

    return {
      items: itemsWithLead, // all money amounts are in paise — divide by 100 for rupees
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async getPaymentsStats() {
    const cached = this.getCached<any>('payments-stats');
    if (cached) return cached;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const paid: Prisma.PaymentWhereInput = { status: PaymentStatus.PAID };
    // Gross revenue per payment is the convenience fee (challan amount is remitted to
    // govt). NET profit subtracts Razorpay's actual commission (razorpayFee, all-in).
    // Legacy paid rows have no stored fee → estimate those at 2.36% of their amount.
    const sum = { amount: true, convenienceFee: true, razorpayFee: true } as const;
    const legacyFeeSum = { amount: true } as const;
    const legacy = { ...paid, razorpayFee: null }; // paid rows missing a stored fee
    // Bucket a PAID payment by when it was actually paid (paidAt), falling back to
    // createdAt for older rows that predate the paidAt column. So money that arrives
    // today is counted today, even if the order was created on an earlier date.
    const paidWindow = (start: Date): Prisma.PaymentWhereInput => ({
      OR: [{ paidAt: { gte: start } }, { AND: [{ paidAt: null }, { createdAt: { gte: start } }] }],
    });
    const [paidCount, failedCount, allAgg, todayAgg, monthAgg, refundAgg, legacyAll, legacyToday, legacyMonth] = await Promise.all([
      this.prisma.payment.count({ where: paid }),
      this.prisma.payment.count({ where: { status: { in: [PaymentStatus.FAILED, PaymentStatus.VERIFICATION_FAILED] } } }),
      this.prisma.payment.aggregate({ _sum: sum, where: paid }),
      this.prisma.payment.aggregate({ _sum: sum, where: { ...paid, ...paidWindow(startOfToday) } }),
      this.prisma.payment.aggregate({ _sum: sum, where: { ...paid, ...paidWindow(startOfMonth) } }),
      this.prisma.payment.aggregate({ _sum: { refundedAmount: true }, where: paid }),
      this.prisma.payment.aggregate({ _sum: legacyFeeSum, _count: true, where: legacy }),
      this.prisma.payment.aggregate({ _sum: legacyFeeSum, _count: true, where: { ...legacy, ...paidWindow(startOfToday) } }),
      this.prisma.payment.aggregate({ _sum: legacyFeeSum, _count: true, where: { ...legacy, ...paidWindow(startOfMonth) } }),
    ]);

    // Total gateway cost for a window = stored real fees + estimated fee for legacy rows.
    const gateway = (agg: typeof allAgg, legacyAgg: typeof legacyAll) =>
      (agg._sum.razorpayFee ?? 0) + estimateGatewayFeePaise(legacyAgg._sum.amount ?? 0);
    const allGateway = gateway(allAgg, legacyAll);
    const todayGateway = gateway(todayAgg, legacyToday);
    const monthGateway = gateway(monthAgg, legacyMonth);

    // Amounts in paise.
    const result = {
      paidCount,
      failedCount,
      totalCollectedPaise: allAgg._sum.amount ?? 0,
      todayCollectedPaise: todayAgg._sum.amount ?? 0,
      monthCollectedPaise: monthAgg._sum.amount ?? 0,
      totalRefundedPaise: refundAgg._sum.refundedAmount ?? 0,
      // Gross profit = convenience fee kept by us (before Razorpay's cut).
      totalProfitPaise: allAgg._sum.convenienceFee ?? 0,
      todayProfitPaise: todayAgg._sum.convenienceFee ?? 0,
      monthProfitPaise: monthAgg._sum.convenienceFee ?? 0,
      // Razorpay commission (real + estimated for legacy rows).
      totalGatewayFeePaise: allGateway,
      todayGatewayFeePaise: todayGateway,
      monthGatewayFeePaise: monthGateway,
      // Settled to bank = collected − Razorpay commission (what actually lands in the bank).
      totalSettledToBankPaise: (allAgg._sum.amount ?? 0) - allGateway,
      todaySettledToBankPaise: (todayAgg._sum.amount ?? 0) - todayGateway,
      monthSettledToBankPaise: (monthAgg._sum.amount ?? 0) - monthGateway,
      // NET profit = gross − Razorpay commission (settled − challan paid to govt).
      totalNetProfitPaise: (allAgg._sum.convenienceFee ?? 0) - allGateway,
      todayNetProfitPaise: (todayAgg._sum.convenienceFee ?? 0) - todayGateway,
      monthNetProfitPaise: (monthAgg._sum.convenienceFee ?? 0) - monthGateway,
      // How many paid rows still use an estimated (not real Razorpay) fee → prompt a backfill.
      estimatedFeeCount: legacyAll._count ?? undefined,
    };
    this.setCached('payments-stats', result, 15_000);
    return result;
  }

  private rzpClient: any = null;
  private getRazorpay(): any {
    if (this.rzpClient) return this.rzpClient;
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_id || !key_secret) return null;
    this.rzpClient = new Razorpay({ key_id, key_secret });
    return this.rzpClient;
  }

  /**
   * Actual bank settlements from Razorpay — the real money credited to the bank
   * (net), with UTR and date, so admins can reconcile against the bank statement.
   * Live from the Razorpay Settlements API (cached 60s), not computed from payments.
   */
  async getSettlements() {
    const cached = this.getCached<any>('settlements');
    if (cached) return cached;

    const rzp = this.getRazorpay();
    if (!rzp) return { configured: false, items: [], totalNetPaise: 0, totalDeductionPaise: 0 };

    let res: any;
    try {
      res = await rzp.settlements.all({ count: 50 });
    } catch (e: any) {
      this.logger.error(`Razorpay settlements fetch failed: ${e?.message ?? e}`);
      return { configured: true, error: true, items: [], totalNetPaise: 0, totalDeductionPaise: 0 };
    }

    const items = (res?.items ?? []).map((s: any) => {
      const net = s.amount ?? 0; // net amount credited to bank (paise)
      const fees = s.fees ?? 0; // platform fee (paise)
      const tax = s.tax ?? 0; // GST on fee (paise)
      return {
        id: s.id,
        netPaise: net,
        feesPaise: fees,
        taxPaise: tax,
        deductionPaise: fees + tax,
        grossPaise: net + fees + tax,
        utr: s.utr ?? null,
        status: s.status, // created | processed | failed
        createdAt: s.created_at ? new Date(s.created_at * 1000).toISOString() : null,
      };
    });

    const result = {
      configured: true,
      items,
      totalNetPaise: items.reduce((a: number, b: any) => a + b.netPaise, 0),
      totalDeductionPaise: items.reduce((a: number, b: any) => a + b.deductionPaise, 0),
    };
    this.setCached('settlements', result, 60_000);
    return result;
  }

  async getLead(id: string, lawyerCtx?: { id: string; vehiclePrefixes: string[] }) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');
    this.assertLeadVisible(lead, lawyerCtx);
    this.assertSourceAllowed(lead.source, lawyerCtx);
    return lead;
  }

  async updateLead(id: string, dto: {
    crmStatus?: string;
    paymentStatus?: string;
    challanSettled?: string;
    totalChallan?: number | null;
    paidAmount?: number | null;
    settledAmount?: number | null;
    discountGiven?: number | null;
  }) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');
    return this.prisma.lead.update({ where: { id }, data: dto });
  }

  async updateLeadLawyerStatus(
    id: string,
    lawyerStatus: string,
    adminId: string,
    lawyerCtx?: { id: string; vehiclePrefixes: string[] },
  ) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');
    this.assertLeadVisible(lead, lawyerCtx);
    this.assertSourceAllowed(lead.source, lawyerCtx);

    if (lead.lawyerStatus === lawyerStatus) return lead;

    const [updated] = await Promise.all([
      this.prisma.lead.update({ where: { id }, data: { lawyerStatus } }),
      this.prisma.leadStatusHistory.create({
        data: { leadId: id, oldStatus: lead.lawyerStatus, newStatus: lawyerStatus, changedBy: adminId },
      }),
    ]);

    await this.prisma.auditLog.create({
      data: {
        adminId,
        action: 'LEAD_LAWYER_STATUS_CHANGED',
        entity: 'Lead',
        entityId: id,
        oldValue: { lawyerStatus: lead.lawyerStatus },
        newValue: { lawyerStatus },
      },
    });

    return updated;
  }

  // Super Admin / admin-facing only — who changed a lead's contact status, and when.
  async getLeadStatusHistory(leadId: string) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId }, select: { id: true } });
    if (!lead) throw new NotFoundException('Lead not found');
    return this.prisma.leadStatusHistory.findMany({
      where: { leadId },
      orderBy: { createdAt: 'desc' },
      include: { admin: { select: { id: true, name: true, role: true } } },
    });
  }

  // ─── Users (filtered) ─────────────────────────────────────────────────────

  async getUsers(params: {
    page?: number | string;
    limit?: number | string;
    search?: string;
    status?: string | string[];
    dateFrom?: string;
    dateTo?: string;
    sortBy?: string;
    sortOrder?: string;
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 25));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (params.search) {
      const s = params.search.trim();
      where.OR = [
        { name: { contains: s, mode: 'insensitive' } },
        { phone: { contains: s, mode: 'insensitive' } },
        { email: { contains: s, mode: 'insensitive' } },
      ];
    }

    if (params.status) {
      const statuses = Array.isArray(params.status) ? params.status : [params.status];
      if (statuses.length > 0) where.lifecycleStatus = { in: statuses };
    }

    if (params.dateFrom || params.dateTo) {
      where.createdAt = {};
      if (params.dateFrom) where.createdAt.gte = new Date(params.dateFrom);
      if (params.dateTo) where.createdAt.lte = new Date(params.dateTo);
    }

    const sortMap: Record<string, any> = {
      createdAt: { createdAt: params.sortOrder === 'asc' ? 'asc' : 'desc' },
      lastActiveAt: { lastActiveAt: params.sortOrder === 'asc' ? 'asc' : 'desc' },
      name: { name: params.sortOrder === 'asc' ? 'asc' : 'desc' },
      phone: { phone: params.sortOrder === 'asc' ? 'asc' : 'desc' },
    };
    const orderBy = sortMap[params.sortBy ?? ''] ?? { createdAt: 'desc' };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          phone: true,
          name: true,
          email: true,
          isActive: true,
          lifecycleStatus: true,
          lastActiveAt: true,
          createdAt: true,
          _count: { select: { challanSearches: true, vehicles: true } },
          vehicles: { select: { vehicleNumber: true }, orderBy: { createdAt: 'desc' }, take: 3 },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ─── User Detail ──────────────────────────────────────────────────────────

  async getUserDetail(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        vehicles: { orderBy: { createdAt: 'desc' } },
        adminNotes: {
          include: { admin: { select: { id: true, name: true, email: true, role: true } } },
          orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        },
        statusHistory: {
          include: { admin: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        _count: { select: { challanSearches: true, vehicles: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const searches = await this.prisma.challanSearch.findMany({
      where: { userId },
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: { id: true, vehicleNumber: true, status: true, resultCount: true, cachedResponseUsed: true, createdAt: true },
    });

    return {
      ...user,
      searches,
    };
  }

  async getUserSearches(userId: string, page = 1, limit = 10) {
    const skip = (Math.max(1, page) - 1) * Math.min(50, limit);
    const [searches, total] = await Promise.all([
      this.prisma.challanSearch.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, vehicleNumber: true, status: true, resultCount: true,
          supportableFound: true, cachedResponseUsed: true, apiCost: true, createdAt: true,
        },
      }),
      this.prisma.challanSearch.count({ where: { userId } }),
    ]);
    return { searches, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  // ─── Admin Notes ──────────────────────────────────────────────────────────

  async getNotes(userId: string) {
    return this.prisma.adminNote.findMany({
      where: { userId },
      include: { admin: { select: { id: true, name: true, role: true } } },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async addNote(userId: string, adminId: string, content: string, isPinned = false) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.adminNote.create({
      data: { userId, adminId, content, isPinned },
      include: { admin: { select: { id: true, name: true, role: true } } },
    });
  }

  async deleteNote(noteId: string, adminId: string, adminRole: AdminRole) {
    const note = await this.prisma.adminNote.findUnique({ where: { id: noteId } });
    if (!note) throw new NotFoundException('Note not found');

    // SUPPORT_AGENT can only delete their own notes
    if (adminRole === 'SUPPORT_AGENT' && note.adminId !== adminId) {
      throw new NotFoundException('Note not found');
    }

    await this.prisma.adminNote.delete({ where: { id: noteId } });
    return { deleted: true };
  }

  async updateNote(noteId: string, adminId: string, data: { content?: string; isPinned?: boolean }) {
    const note = await this.prisma.adminNote.findUnique({ where: { id: noteId } });
    if (!note || note.adminId !== adminId) throw new NotFoundException('Note not found');
    return this.prisma.adminNote.update({ where: { id: noteId }, data });
  }

  // ─── User Status Management ───────────────────────────────────────────────

  async changeUserStatus(
    userId: string,
    newStatus: UserLifecycleStatus,
    adminId: string,
    reason?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const [updated, history] = await Promise.all([
      this.prisma.user.update({ where: { id: userId }, data: { lifecycleStatus: newStatus } }),
      this.prisma.userStatusHistory.create({
        data: { userId, oldStatus: user.lifecycleStatus, newStatus, changedBy: adminId, reason },
      }),
    ]);

    await this.prisma.auditLog.create({
      data: {
        adminId,
        action: 'STATUS_CHANGED',
        entity: 'User',
        entityId: userId,
        oldValue: { lifecycleStatus: user.lifecycleStatus },
        newValue: { lifecycleStatus: newStatus },
        metadata: { reason },
      },
    });

    return { user: updated, history };
  }

  async toggleUserActive(userId: string, isActive: boolean, adminId: string, reason?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        isActive,
        lifecycleStatus: !isActive ? 'BLOCKED' : user.lifecycleStatus === 'BLOCKED' ? 'ACTIVE' : user.lifecycleStatus,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        adminId,
        action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
        entity: 'User',
        entityId: userId,
        oldValue: { isActive: user.isActive },
        newValue: { isActive },
        metadata: { reason },
      },
    });

    return updated;
  }

  // ─── Audit Logs (filtered) ────────────────────────────────────────────────

  async getAuditLogs(params: {
    page?: number | string;
    limit?: number | string;
    entity?: string;
    action?: string;
    userId?: string;
    adminId?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(params.limit) || 50));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.entity) where.entity = params.entity;
    if (params.action) where.action = { contains: params.action, mode: 'insensitive' };
    if (params.userId) where.userId = params.userId;
    if (params.adminId) where.adminId = params.adminId;
    if (params.dateFrom || params.dateTo) {
      where.createdAt = {};
      if (params.dateFrom) where.createdAt.gte = new Date(params.dateFrom);
      if (params.dateTo) where.createdAt.lte = new Date(params.dateTo);
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, phone: true, name: true } },
          admin: { select: { id: true, name: true, role: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { logs, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  // ─── CSV Export ───────────────────────────────────────────────────────────

  async exportUsers(params: { dateFrom?: string; dateTo?: string; status?: string }): Promise<string> {
    const where: any = {};
    if (params.status) where.lifecycleStatus = params.status;
    if (params.dateFrom || params.dateTo) {
      where.createdAt = {};
      if (params.dateFrom) where.createdAt.gte = new Date(params.dateFrom);
      if (params.dateTo) where.createdAt.lte = new Date(params.dateTo);
    }

    const users = await this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, phone: true, name: true, email: true, lifecycleStatus: true,
        isActive: true, createdAt: true, lastActiveAt: true,
        _count: { select: { challanSearches: true } },
      },
      take: 10000,
    });

    const headers = ['ID', 'Phone', 'Name', 'Email', 'Status', 'Active', 'Searches', 'Created At', 'Last Active'];
    const rows = users.map((u) => [
      u.id, u.phone, u.name ?? '', u.email ?? '', u.lifecycleStatus,
      u.isActive ? 'Yes' : 'No', u._count.challanSearches,
      u.createdAt.toISOString(), u.lastActiveAt?.toISOString() ?? '',
    ]);

    return [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  }

  // ─── Lifecycle utility (called by other services) ─────────────────────────

  async updateLifecycleStatus(userId: string, newStatus: UserLifecycleStatus) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.lifecycleStatus === newStatus) return;

    await Promise.all([
      this.prisma.user.update({
        where: { id: userId },
        data: { lifecycleStatus: newStatus, lastActiveAt: new Date() },
      }),
      this.prisma.userStatusHistory.create({
        data: { userId, oldStatus: user.lifecycleStatus, newStatus, changedBy: null },
      }),
    ]);
  }

  // ─── Lead Challans (per-challan CRM tracking) ────────────────────────────

  async getLeadChallans(leadId: string, lawyerCtx?: { id: string; vehiclePrefixes: string[] }) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');
    this.assertLeadVisible(lead, lawyerCtx);
    this.assertSourceAllowed(lead.source, lawyerCtx);
    return this.prisma.leadChallan.findMany({ where: { leadId }, orderBy: { createdAt: 'desc' } });
  }

  async createLeadChallan(leadId: string, data: {
    challanNumber: string;
    realAmount?: number | null;
    amount: number;
    location: string;
    settledAmount?: number | null;
  }) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');
    return this.prisma.leadChallan.create({ data: { leadId, ...data } });
  }

  async updateLeadChallan(challanId: string, data: {
    challanNumber?: string;
    realAmount?: number | null;
    amount?: number;
    location?: string;
    settledAmount?: number | null;
  }) {
    const challan = await this.prisma.leadChallan.findUnique({ where: { id: challanId } });
    if (!challan) throw new NotFoundException('Challan not found');
    return this.prisma.leadChallan.update({ where: { id: challanId }, data });
  }

  async deleteLeadChallan(challanId: string) {
    const challan = await this.prisma.leadChallan.findUnique({ where: { id: challanId } });
    if (!challan) throw new NotFoundException('Challan not found');
    await this.prisma.leadChallan.delete({ where: { id: challanId } });
    return { deleted: true };
  }

  // ─── User Challans (CRM tracking) ────────────────────────────────────────

  async getUserChallans(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.userChallan.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createUserChallan(userId: string, data: {
    challanNumber: string;
    amount: number;
    location: string;
    settledAmount?: number | null;
  }) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.userChallan.create({ data: { userId, ...data } });
  }

  async updateUserChallan(challanId: string, data: {
    challanNumber?: string;
    amount?: number;
    location?: string;
    settledAmount?: number | null;
  }) {
    const challan = await this.prisma.userChallan.findUnique({ where: { id: challanId } });
    if (!challan) throw new NotFoundException('Challan not found');

    return this.prisma.userChallan.update({ where: { id: challanId }, data });
  }

  async deleteUserChallan(challanId: string) {
    const challan = await this.prisma.userChallan.findUnique({ where: { id: challanId } });
    if (!challan) throw new NotFoundException('Challan not found');

    await this.prisma.userChallan.delete({ where: { id: challanId } });
    return { deleted: true };
  }

  // ─── Legacy (keep existing callers working) ───────────────────────────────

  async createAuditLog(data: {
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    oldValue?: any;
    newValue?: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.prisma.auditLog.create({ data });
  }
}
