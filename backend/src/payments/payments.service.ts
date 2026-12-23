import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PaymentStatus, Prisma } from '@prisma/client';
import { createHmac, createHash, timingSafeEqual } from 'crypto';
import Razorpay = require('razorpay');
import { PrismaService } from '../config/prisma.service';
import { ChallansService } from '../challans/challans.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateChallanOrderDto } from './dto/create-challan-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { ChallanPricing, computeChallanPricing } from './challan-pricing';

// A CREATED/AUTHORIZED payment is "stuck" if it's older than this and still not
// final — the reconciliation job re-queries Razorpay for it.
const RECONCILE_MIN_AGE_MS = 2 * 60 * 1000; // 2 min (give the callback/webhook a chance first)
const RECONCILE_MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000; // stop chasing after 2 days

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private client: Razorpay | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly challansService: ChallansService,
  ) {}

  // ─── Config ────────────────────────────────────────────────────────────────────
  private get keyId(): string { return process.env.RAZORPAY_KEY_ID ?? ''; }
  private get keySecret(): string { return process.env.RAZORPAY_KEY_SECRET ?? ''; }
  private get webhookSecret(): string { return process.env.RAZORPAY_WEBHOOK_SECRET ?? ''; }

  private isConfigured(value: string): boolean {
    if (!value) return false;
    const lower = value.toLowerCase();
    return (
      !lower.includes('xxxxxxxx') &&
      !lower.startsWith('replace_with') &&
      !lower.startsWith('placehol')
    );
  }

  private get configured(): boolean {
    return this.isConfigured(this.keyId) && this.isConfigured(this.keySecret);
  }

  private getClient(): Razorpay {
    if (!this.configured) {
      this.logger.error('Razorpay keys not configured (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).');
      throw new InternalServerErrorException('Payment gateway is not configured. Please try again later.');
    }
    if (!this.client) {
      this.client = new Razorpay({ key_id: this.keyId, key_secret: this.keySecret });
    }
    return this.client;
  }

  // ─── State machine ───────────────────────────────────────────────────────────────
  // Only valid forward transitions are allowed. PAID is final (never downgraded).
  // FAILED → AUTHORIZED/PAID is permitted to handle late authorization (#10).
  private canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
    if (from === to) return false;
    const allowed: Record<PaymentStatus, PaymentStatus[]> = {
      CREATED: ['AUTHORIZED', 'PAID', 'FAILED', 'VERIFICATION_FAILED', 'FLAGGED'],
      AUTHORIZED: ['PAID', 'FAILED', 'FLAGGED'],
      VERIFICATION_FAILED: ['PAID', 'FLAGGED'], // can resolve once the API confirms
      FAILED: ['AUTHORIZED', 'PAID'], // late authorization
      FLAGGED: [], // manual review only
      PAID: [], // final success — never downgrade
    };
    return allowed[from]?.includes(to) ?? false;
  }

  // Razorpay's captured payment/order entity carries the real commission:
  // `fee` is the all-in cut (already includes Razorpay's GST) and `method` the rail.
  // We persist these on the PAID transition so admin net profit = convenienceFee − fee
  // is exact rather than estimated. Only set when present (null on authorize/order.paid).
  private capturedFeeFields(entity: any): Prisma.PaymentUpdateInput {
    const out: Prisma.PaymentUpdateInput = {};
    if (typeof entity?.fee === 'number') out.razorpayFee = entity.fee;
    if (typeof entity?.method === 'string') out.paymentMethod = entity.method;
    return out;
  }

  private async applyStatus(
    orderId: string,
    current: PaymentStatus,
    to: PaymentStatus,
    extra: Prisma.PaymentUpdateInput = {},
  ): Promise<boolean> {
    if (!this.canTransition(current, to)) {
      this.logger.log(`Skip transition ${current} → ${to} for order ${orderId} (not allowed / no-op)`);
      return false;
    }
    await this.prisma.payment.update({
      where: { razorpayOrderId: orderId },
      // Stamp the real paid time on the PAID transition so stats bucket by when the
      // money actually came in (handles late/delayed Razorpay captures correctly).
      data: { status: to, ...extra, ...(to === 'PAID' ? { paidAt: new Date() } : {}) },
    });
    this.logger.log(`Order ${orderId}: ${current} → ${to}`);
    // When a payment succeeds, reflect it on the matching CRM lead so the admin
    // Leads panel shows "Payment Done" automatically. Best-effort — a failure
    // here must never break the payment transition.
    if (to === 'PAID') {
      this.markLeadPaid(orderId).catch((e) =>
        this.logger.error(`markLeadPaid failed for ${orderId}: ${e?.message}`),
      );
    }
    return true;
  }

  /**
   * Link a successful payment back to its CRM lead (matched by phone or vehicle)
   * and mark it "payment_done" with the paid amount, so the admin Leads view
   * reflects real Razorpay payments without manual data entry.
   */
  private async markLeadPaid(orderId: string): Promise<void> {
    const payment = await this.prisma.payment.findUnique({
      where: { razorpayOrderId: orderId },
      select: { customerPhone: true, vehicleNumber: true, amount: true },
    });
    if (!payment) return;

    const phone = (payment.customerPhone || '').replace(/\D/g, '').slice(-10);
    const vehicle = (payment.vehicleNumber || '').toUpperCase().replace(/[\s-]/g, '');
    const or: Prisma.LeadWhereInput[] = [];
    if (phone.length === 10) or.push({ mobileNumber: { contains: phone } });
    if (vehicle) or.push({ vehicleNumber: vehicle });
    if (or.length === 0) return;

    const lead = await this.prisma.lead.findFirst({
      where: { OR: or, NOT: { paymentStatus: 'payment_done' } },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    if (!lead) return;

    await this.prisma.lead.update({
      where: { id: lead.id },
      data: {
        paymentStatus: 'payment_done',
        paidAmount: Math.round(payment.amount / 100), // store rupees
      },
    });
    this.logger.log(`Lead ${lead.id} auto-marked payment_done from order ${orderId}`);
  }

  // ─── Create order ──────────────────────────────────────────────────────────────
  async createOrder(dto: CreateOrderDto) {
    const client = this.getClient();
    const amountPaise = Math.round(dto.amount * 100);

    let order: { id: string; amount: number | string; currency: string };
    try {
      order = (await client.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
        notes: { name: dto.name, phone: dto.phone, ...(dto.note ? { note: dto.note } : {}) },
      })) as any;
    } catch (err: any) {
      this.logger.error(`Razorpay order create failed: ${err?.message ?? err}`);
      throw new InternalServerErrorException('Could not start payment. Please try again.');
    }

    await this.prisma.payment.create({
      data: {
        razorpayOrderId: order.id,
        amount: amountPaise,
        currency: 'INR',
        status: 'CREATED',
        customerName: dto.name,
        customerPhone: dto.phone,
        customerEmail: dto.email ?? null,
        note: dto.note ?? null,
      },
    });

    this.logger.log(`Created Razorpay order ${order.id} for ₹${dto.amount}`);

    return {
      keyId: this.keyId,
      orderId: order.id,
      amount: amountPaise,
      currency: 'INR',
      name: dto.name,
      phone: dto.phone,
      email: dto.email ?? null,
    };
  }

  // ─── Challan settlement order (server-computed, validated, idempotent) ───────────
  // The amount is NEVER taken from the client: we re-fetch the authoritative
  // (cached) challans for the vehicle, verify each selected challan is a real
  // ONLINE pending one, then compute the convenience fee (₹39 + 2.9%/challan, no GST,
  // + optional gateway fee) server-side. Court challans are rejected. The same
  // selection reuses its order.
  async createChallanOrder(dto: CreateChallanOrderDto) {
    const client = this.getClient();
    const vehicle = dto.vehicleNumber.toUpperCase().replace(/[\s-]/g, '');

    // 1. Authoritative challans for this vehicle (Redis-cached scraper result).
    let fetched: Array<Record<string, any>>;
    try {
      const res = await this.challansService.getPublicCached(vehicle);
      fetched = res.challans ?? [];
    } catch {
      throw new BadRequestException('Could not verify challans right now. Please try again.');
    }

    // 2. Multiset of matchable ONLINE pending challans (amount|date).
    const makeKey = (amount: any, date?: any) =>
      `${Math.round(Number(amount) || 0)}|${String(date ?? '').trim()}`;
    const available = new Map<string, number>();
    for (const c of fetched) {
      const isPaid = String(c.status ?? '').toUpperCase() === 'PAID';
      const isCourt = String(c.challanType ?? '').toLowerCase() === 'court';
      if (isPaid || isCourt) continue;
      const k = makeKey(c.amountChallan, c.dateChallan);
      available.set(k, (available.get(k) ?? 0) + 1);
    }

    // 3. Validate each selected challan — online only, must exist in the live set.
    for (const sel of dto.challans) {
      if (String(sel.challanType ?? '').toLowerCase() === 'court') {
        throw new BadRequestException('Court challans cannot be paid online yet.');
      }
      const k = makeKey(sel.amount, sel.dateChallan);
      if ((available.get(k) ?? 0) > 0) {
        available.set(k, (available.get(k) ?? 0) - 1);
        continue;
      }
      // Fallback: match by amount alone (date formatting can differ).
      const amtMatch = [...available.entries()].find(
        ([kk, n]) => n > 0 && kk.startsWith(`${Math.round(sel.amount)}|`),
      );
      if (!amtMatch) {
        throw new BadRequestException('Your challan list has changed. Please refresh and try again.');
      }
      available.set(amtMatch[0], amtMatch[1] - 1);
    }

    // 3b. Never let a challan already PAID via Challan Setu be paid again — the govt
    // feed lags, so a just-paid challan can still show as pending on a stale client.
    // Count-aware: only reject when the selection asks for more of a given challan
    // (by amount+date+offence fingerprint) than are actually still unpaid.
    const paidFp = await this.challansService.getPaidChallanFingerprints(vehicle);
    if (paidFp.size) {
      const listedFp = new Map<string, number>();
      for (const c of fetched) {
        const fp = this.challansService.fingerprintPublic(c);
        listedFp.set(fp, (listedFp.get(fp) ?? 0) + 1);
      }
      const selFp = new Map<string, number>();
      for (const c of dto.challans) {
        const fp = this.challansService.fingerprintSnapshot(c);
        selFp.set(fp, (selFp.get(fp) ?? 0) + 1);
      }
      for (const [fp, sel] of selFp) {
        const unpaid = Math.max(0, (listedFp.get(fp) ?? 0) - (paidFp.get(fp) ?? 0));
        if (sel > unpaid) {
          throw new BadRequestException(
            'One or more of these challans was already paid via Challan Setu. Please refresh to see the latest status.',
          );
        }
      }
    }

    // 4. Server-authoritative total.
    const amountsPaise = dto.challans.map((c) => Math.round(c.amount * 100));
    const pricing = computeChallanPricing(amountsPaise);

    // 5. Idempotency — same vehicle + selection + total reuses an in-flight order.
    const dedupeKey = createHash('sha256')
      .update(`${vehicle}|${[...amountsPaise].sort((a, b) => a - b).join(',')}|${pricing.total}`)
      .digest('hex');

    const existing = await this.prisma.payment.findUnique({ where: { dedupeKey } });
    if (
      existing &&
      (existing.status === 'CREATED' || existing.status === 'AUTHORIZED') &&
      existing.amount === pricing.total &&
      Date.now() - existing.createdAt.getTime() < 20 * 60 * 1000
    ) {
      this.logger.log(`Reusing in-flight challan order ${existing.razorpayOrderId} for ${vehicle}`);
      return this.challanOrderResponse(existing.razorpayOrderId, pricing, dto);
    }

    // 6. Create the Razorpay order + persist the full breakdown.
    let order: { id: string };
    try {
      order = (await client.orders.create({
        amount: pricing.total,
        currency: 'INR',
        receipt: `chln_${Date.now()}`,
        notes: { vehicle, name: dto.name, phone: dto.phone, challans: String(pricing.count) },
      })) as any;
    } catch (err: any) {
      this.logger.error(`Razorpay challan order create failed: ${err?.message ?? err}`);
      throw new InternalServerErrorException('Could not start payment. Please try again.');
    }

    try {
      await this.prisma.payment.create({
        data: {
          razorpayOrderId: order.id,
          amount: pricing.total,
          currency: 'INR',
          status: 'CREATED',
          customerName: dto.name,
          customerPhone: dto.phone,
          customerEmail: dto.email ?? null,
          vehicleNumber: vehicle,
          challanCount: pricing.count,
          challanAmount: pricing.challanAmount,
          convenienceFee: pricing.convenienceFee,
          gstAmount: pricing.gst,
          gatewayFee: pricing.gatewayFee,
          challansJson: dto.challans as unknown as Prisma.InputJsonValue,
          dedupeKey,
          note: `Challan settlement · ${vehicle} · ${pricing.count} challan(s)`,
        },
      });
    } catch (err: any) {
      // Concurrent request created the same dedupeKey — reuse it.
      if (err?.code === 'P2002') {
        const dup = await this.prisma.payment.findUnique({ where: { dedupeKey } });
        if (dup) return this.challanOrderResponse(dup.razorpayOrderId, pricing, dto);
      }
      throw err;
    }

    this.logger.log(
      `Created challan order ${order.id} for ${vehicle} — ₹${pricing.total / 100} (${pricing.count} challans)`,
    );
    return this.challanOrderResponse(order.id, pricing, dto);
  }

  private challanOrderResponse(orderId: string, pricing: ChallanPricing, dto: CreateChallanOrderDto) {
    return {
      keyId: this.keyId,
      orderId,
      amount: pricing.total,
      currency: 'INR',
      name: dto.name,
      phone: dto.phone,
      email: dto.email ?? null,
      breakdown: {
        count: pricing.count,
        challanAmount: pricing.challanAmount,
        convenienceFee: pricing.convenienceFee,
        gst: pricing.gst,
        gatewayFee: pricing.gatewayFee,
        total: pricing.total,
      },
    };
  }

  // ─── Invoice (available once PAID) ───────────────────────────────────────────────
  async getInvoice(orderId: string) {
    const payment = await this.prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
    if (!payment) throw new NotFoundException('Invoice not found.');
    if (payment.status !== 'PAID') {
      throw new BadRequestException('Invoice is available once your payment is confirmed.');
    }
    return {
      invoiceNo: `CS-${payment.id.slice(-8).toUpperCase()}`,
      date: payment.createdAt,
      orderId: payment.razorpayOrderId,
      paymentId: payment.razorpayPaymentId,
      status: payment.status,
      currency: payment.currency,
      customer: {
        name: payment.customerName,
        phone: payment.customerPhone,
        email: payment.customerEmail,
      },
      vehicleNumber: payment.vehicleNumber,
      challans: payment.challansJson ?? [],
      breakdown: {
        count: payment.challanCount ?? 0,
        challanAmount: payment.challanAmount ?? 0,
        convenienceFee: payment.convenienceFee ?? 0,
        gst: payment.gstAmount ?? 0,
        gatewayFee: payment.gatewayFee ?? 0,
        total: payment.amount,
      },
    };
  }

  // ─── Verify checkout callback ───────────────────────────────────────────────────
  // Signature is verified first (cryptographic proof the callback came from our
  // checkout). We then fetch the payment from Razorpay's API and only mark PAID if
  // it is actually captured AND amount/currency/order match (#7, #13).
  async verifyPayment(dto: VerifyPaymentDto) {
    const payment = await this.prisma.payment.findUnique({ where: { razorpayOrderId: dto.razorpayOrderId } });
    if (!payment) {
      this.logger.warn(`Verify: no record for order ${dto.razorpayOrderId}`);
      throw new NotFoundException('Unknown payment order.');
    }

    // Already resolved by a webhook/reconciliation — return current truth.
    if (payment.status === 'PAID') return { success: true, status: 'PAID' as const, orderId: payment.razorpayOrderId };

    const expected = createHmac('sha256', this.keySecret)
      .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
      .digest('hex');

    if (!this.safeEqual(expected, dto.razorpaySignature)) {
      // #6 — signature mismatch: never mark paid; flag + log for review.
      this.logger.error(
        `SIGNATURE MISMATCH order=${dto.razorpayOrderId} payment=${dto.razorpayPaymentId} sig=${dto.razorpaySignature}`,
      );
      await this.applyStatus(dto.razorpayOrderId, payment.status, 'VERIFICATION_FAILED', {
        razorpayPaymentId: dto.razorpayPaymentId,
        failureReason: 'signature_mismatch',
      });
      throw new BadRequestException('Payment verification failed. Please contact support with your order ID.');
    }

    // Signature OK — confirm against the Razorpay API.
    let rp: any;
    try {
      rp = await this.getClient().payments.fetch(dto.razorpayPaymentId);
    } catch (err: any) {
      // API unreachable — do NOT claim paid. Leave pending; webhook/reconciliation will finalize.
      this.logger.warn(`Verify: Razorpay API fetch failed for ${dto.razorpayPaymentId}: ${err?.message ?? err}`);
      return { success: false, status: 'PENDING' as const, orderId: payment.razorpayOrderId };
    }

    const mismatch = this.matchReason(payment, rp);
    if (mismatch) {
      this.logger.error(`Verify: MISMATCH order=${dto.razorpayOrderId} — ${mismatch}`);
      await this.applyStatus(dto.razorpayOrderId, payment.status, 'FLAGGED', {
        razorpayPaymentId: dto.razorpayPaymentId,
        flagReason: mismatch,
      });
      throw new BadRequestException('Payment could not be confirmed. Our team will review it — please contact support with your order ID.');
    }

    return this.resolveFromRazorpayStatus(payment.razorpayOrderId, payment.status, rp, 'callback');
  }

  // ─── Webhook ─────────────────────────────────────────────────────────────────────
  async handleWebhook(rawBody: Buffer | undefined, signature: string | undefined, eventId: string | undefined) {
    if (!this.isConfigured(this.webhookSecret)) {
      this.logger.error('Webhook received but RAZORPAY_WEBHOOK_SECRET is not configured.');
      throw new InternalServerErrorException('Webhook not configured.');
    }
    if (!rawBody || !signature) throw new BadRequestException('Missing webhook body or signature.');

    // #19 — verify against the RAW body.
    const expected = createHmac('sha256', this.webhookSecret).update(rawBody).digest('hex');
    if (!this.safeEqual(expected, signature)) {
      this.logger.warn('Webhook signature mismatch — ignoring.');
      throw new BadRequestException('Invalid webhook signature.');
    }

    let event: any;
    try {
      event = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new BadRequestException('Invalid webhook payload.');
    }

    const eventType: string = event?.event ?? 'unknown';

    // #11 — idempotency via x-razorpay-event-id. First writer wins; duplicates short-circuit.
    if (eventId) {
      try {
        await this.prisma.webhookEvent.create({ data: { eventId, eventType, payload: event } });
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          this.logger.log(`Duplicate webhook ${eventId} (${eventType}) — already processed.`);
          return { status: 'duplicate' };
        }
        throw err;
      }
    } else {
      this.logger.warn(`Webhook ${eventType} missing x-razorpay-event-id — processing without dedupe.`);
    }

    this.logger.log(`Webhook: ${eventType}`);

    try {
      if (eventType.startsWith('refund.')) {
        await this.handleRefundEvent(eventType, event);
      } else {
        await this.handlePaymentEvent(eventType, event);
      }
    } catch (err: any) {
      // Don't 500 the webhook on a processing error — Razorpay would just retry.
      // The raw payload is stored, and reconciliation will recover.
      this.logger.error(`Webhook ${eventType} processing error: ${err?.message ?? err}`);
    }

    return { status: 'ok' };
  }

  private async handlePaymentEvent(eventType: string, event: any) {
    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;
    const orderId: string | undefined = paymentEntity?.order_id ?? orderEntity?.id;
    if (!orderId) return;

    const payment = await this.prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
    if (!payment) {
      this.logger.warn(`Webhook for unknown order ${orderId}`);
      return;
    }

    // #13 — verify amounts before any "paid" transition.
    const entityForMatch = paymentEntity ?? orderEntity;
    if (entityForMatch && (eventType === 'payment.captured' || eventType === 'payment.authorized' || eventType === 'order.paid')) {
      const mismatch = this.matchReason(payment, entityForMatch, !paymentEntity);
      if (mismatch) {
        this.logger.error(`Webhook MISMATCH order=${orderId} — ${mismatch}`);
        await this.applyStatus(orderId, payment.status, 'FLAGGED', { flagReason: mismatch, razorpayPaymentId: paymentEntity?.id ?? payment.razorpayPaymentId });
        return;
      }
    }

    switch (eventType) {
      case 'payment.captured':
      case 'order.paid':
        await this.applyStatus(orderId, payment.status, 'PAID', {
          razorpayPaymentId: paymentEntity?.id ?? payment.razorpayPaymentId,
          verifiedVia: payment.verifiedVia ?? 'webhook',
          lastSyncedAt: new Date(),
          ...this.capturedFeeFields(paymentEntity),
        });
        break;
      case 'payment.authorized':
        await this.applyStatus(orderId, payment.status, 'AUTHORIZED', {
          razorpayPaymentId: paymentEntity?.id ?? payment.razorpayPaymentId,
          lastSyncedAt: new Date(),
        });
        break;
      case 'payment.failed':
        await this.applyStatus(orderId, payment.status, 'FAILED', {
          razorpayPaymentId: paymentEntity?.id ?? payment.razorpayPaymentId,
          failureReason: paymentEntity?.error_description ?? 'payment_failed',
        });
        break;
      default:
        this.logger.log(`Unhandled payment webhook: ${eventType}`);
    }
  }

  private async handleRefundEvent(eventType: string, event: any) {
    const refundEntity = event?.payload?.refund?.entity;
    const paymentId: string | undefined = refundEntity?.payment_id;
    if (!paymentId) return;

    const payment = await this.prisma.payment.findFirst({ where: { razorpayPaymentId: paymentId } });
    if (!payment) {
      this.logger.warn(`Refund webhook for unknown payment ${paymentId}`);
      return;
    }

    const refundedAmount: number | undefined = refundEntity?.amount;
    const isPartial = typeof refundedAmount === 'number' && refundedAmount < payment.amount;
    const refundStatus =
      eventType === 'refund.failed' ? 'failed' : isPartial ? 'partial' : 'processed';

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        refundStatus,
        refundId: refundEntity?.id ?? payment.refundId,
        refundedAmount: refundedAmount ?? payment.refundedAmount,
      },
    });
    this.logger.log(`Refund ${refundStatus} for payment ${paymentId} (order ${payment.razorpayOrderId})`);
  }

  // ─── Status (frontend polling + self-heal) ───────────────────────────────────────
  async getStatus(orderId: string) {
    const payment = await this.prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
    if (!payment) throw new NotFoundException('Unknown payment order.');

    // Self-heal: if still unresolved, try a live sync (best-effort).
    if ((payment.status === 'CREATED' || payment.status === 'AUTHORIZED') && this.configured) {
      try {
        const synced = await this.syncFromRazorpay(payment.razorpayOrderId, payment.status);
        return { orderId, status: synced ?? payment.status, amount: payment.amount / 100 };
      } catch {
        /* fall through to stored status */
      }
    }
    return { orderId, status: payment.status, amount: payment.amount / 100 };
  }

  // ─── Reconciliation cron (#5, #17) ────────────────────────────────────────────────
  @Cron(CronExpression.EVERY_5_MINUTES)
  async reconcilePending() {
    if (!this.configured) return;
    const now = Date.now();
    const stuck = await this.prisma.payment.findMany({
      where: {
        status: { in: ['CREATED', 'AUTHORIZED'] },
        createdAt: { lt: new Date(now - RECONCILE_MIN_AGE_MS), gt: new Date(now - RECONCILE_MAX_AGE_MS) },
      },
      take: 50,
      orderBy: { createdAt: 'asc' },
    });
    if (stuck.length === 0) return;
    this.logger.log(`Reconciling ${stuck.length} pending payment(s)…`);
    for (const p of stuck) {
      try {
        await this.syncFromRazorpay(p.razorpayOrderId, p.status);
      } catch (err: any) {
        this.logger.warn(`Reconcile failed for ${p.razorpayOrderId}: ${err?.message ?? err}`);
      }
    }
  }

  // Queries Razorpay for the true state of an order and applies it. Returns the
  // resulting status (or null if no change).
  private async syncFromRazorpay(orderId: string, current: PaymentStatus): Promise<PaymentStatus | null> {
    const client = this.getClient();
    const order: any = await client.orders.fetch(orderId);
    const payments: any = await client.orders.fetchPayments(orderId);
    const items: any[] = payments?.items ?? [];

    const captured = items.find((i) => i.status === 'captured');
    const authorized = items.find((i) => i.status === 'authorized');

    if (order?.status === 'paid' || captured) {
      const entity = captured ?? order;
      const mismatch = this.matchReason({ amount: order?.amount ?? entity?.amount, currency: 'INR', razorpayOrderId: orderId } as any, entity, !captured);
      if (mismatch) {
        await this.applyStatus(orderId, current, 'FLAGGED', { flagReason: mismatch, lastSyncedAt: new Date() });
        return 'FLAGGED';
      }
      await this.applyStatus(orderId, current, 'PAID', {
        razorpayPaymentId: captured?.id,
        verifiedVia: 'reconciliation',
        lastSyncedAt: new Date(),
        ...this.capturedFeeFields(captured),
      });
      return 'PAID';
    }

    if (authorized) {
      await this.applyStatus(orderId, current, 'AUTHORIZED', { razorpayPaymentId: authorized.id, lastSyncedAt: new Date() });
      return 'AUTHORIZED';
    }

    if (items.length > 0 && items.every((i) => i.status === 'failed')) {
      await this.applyStatus(orderId, current, 'FAILED', { failureReason: 'all_attempts_failed', lastSyncedAt: new Date() });
      return 'FAILED';
    }

    // No conclusive state yet — just record that we checked.
    await this.prisma.payment.update({ where: { razorpayOrderId: orderId }, data: { lastSyncedAt: new Date() } });
    return null;
  }

  // ─── Shared resolution from a Razorpay payment entity ─────────────────────────────
  private async resolveFromRazorpayStatus(orderId: string, current: PaymentStatus, rp: any, via: string) {
    switch (rp?.status) {
      case 'captured':
        await this.applyStatus(orderId, current, 'PAID', { razorpayPaymentId: rp.id, verifiedVia: via, lastSyncedAt: new Date(), ...this.capturedFeeFields(rp) });
        return { success: true, status: 'PAID' as const, orderId };
      case 'authorized':
        await this.applyStatus(orderId, current, 'AUTHORIZED', { razorpayPaymentId: rp.id, lastSyncedAt: new Date() });
        return { success: false, status: 'AUTHORIZED' as const, orderId };
      case 'failed':
        await this.applyStatus(orderId, current, 'FAILED', { razorpayPaymentId: rp.id, failureReason: rp?.error_description ?? 'payment_failed' });
        return { success: false, status: 'FAILED' as const, orderId };
      default:
        return { success: false, status: 'PENDING' as const, orderId };
    }
  }

  // Returns a human-readable mismatch reason, or null if everything matches.
  // `isOrderEntity` true when comparing against an order entity (no order_id field).
  private matchReason(
    payment: { amount: number; currency: string; razorpayOrderId: string },
    entity: any,
    isOrderEntity = false,
  ): string | null {
    if (typeof entity?.amount === 'number' && entity.amount !== payment.amount) {
      return `amount_mismatch: expected ${payment.amount}, got ${entity.amount}`;
    }
    if (entity?.currency && entity.currency !== payment.currency) {
      return `currency_mismatch: expected ${payment.currency}, got ${entity.currency}`;
    }
    if (!isOrderEntity && entity?.order_id && entity.order_id !== payment.razorpayOrderId) {
      return `order_mismatch: expected ${payment.razorpayOrderId}, got ${entity.order_id}`;
    }
    return null;
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }
}
