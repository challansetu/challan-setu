import { Injectable, Logger, NotFoundException, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { RedisService } from '../config/redis.service';
import { ChallanProviderService } from './provider/challan-provider.service';
import { ChallanNormalizer } from './provider/challan-normalizer';
import { VehiclesService } from '../vehicles/vehicles.service';
import { SearchChallanDto } from './dto/search-challan.dto';
import { Prisma, SupportedRegion, PaymentStatus } from '@prisma/client';
import {
  CHALLAN_CACHE_TTL_FOUND_SECONDS,
  CHALLAN_CACHE_TTL_NOT_FOUND_SECONDS,
  SupportedRegionName,
} from '../common/constants';
import { classifyRegion } from './challan-region.util';

// ─── Daily search quota (distinct vehicles per user/IP in a rolling window) ──
// Two separate caps (set either to 0 to disable that dimension):
//  • ACCOUNT — the precise per-user cap (one logged-in phone). This is the real
//    anti-abuse limit.
//  • IP — a *loose* backstop only. In India many unrelated users share one public
//    IP (mobile CGNAT, office/college Wi-Fi), so this must be high or it blocks
//    genuine new users from seeing/paying their own challan. Rapid scraping is
//    already stopped by the per-minute burst throttle, so this is secondary.
const SEARCH_DAILY_ACCOUNT_LIMIT = parseInt(process.env.SEARCH_DAILY_VEHICLE_LIMIT || '8', 10);
const SEARCH_DAILY_IP_LIMIT = parseInt(process.env.SEARCH_DAILY_IP_VEHICLE_LIMIT || '50', 10);
const SEARCH_QUOTA_WINDOW_SECONDS =
  parseInt(process.env.SEARCH_QUOTA_WINDOW_HOURS || '24', 10) * 3600;

// Shape stored in Redis and returned to the client
export interface ChallanCacheEntry {
  challans: any[];
  searchId: string;
  vehicleNumber: string;
  totalFound: number;
  /** false on a live fetch; true when returned from Redis */
  cached: boolean;
  /** ISO timestamp of when the provider was last called */
  lastFetchedAt: string;
  /** ISO timestamp of when this cache entry will expire */
  cacheExpiresAt: string;
}

@Injectable()
export class ChallansService {
  private readonly logger = new Logger(ChallansService.name);

  /**
   * In-flight request deduplication.
   * Key: normalized vehicle number.
   * Value: the Promise that is already fetching from the provider.
   *
   * If a second request arrives while one is still in-flight for the same
   * vehicle, it waits on the same Promise instead of making a second paid
   * API call.
   */
  private readonly inFlight = new Map<string, Promise<ChallanCacheEntry>>();

  // Cost tracking (in-memory, resets on restart — use Redis counters for prod)
  private stats = { hits: 0, misses: 0, apiCalls: 0, deduplicated: 0 };

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly provider: ChallanProviderService,
    private readonly normalizer: ChallanNormalizer,
    private readonly vehiclesService: VehiclesService,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────

  /**
   * Canonical vehicle number:
   *  - uppercase
   *  - strip spaces, hyphens, and any other non-alphanumeric characters
   * "hr 55-ax 3280" → "HR55AX3280"
   */
  private normalize(vehicleNumber: string): string {
    return vehicleNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  private cacheKey(normalized: string): string {
    return `challan:${normalized}`;
  }

  private toRegionEnum(r: SupportedRegionName | null): SupportedRegion | null {
    if (!r) return null;
    const map: Record<SupportedRegionName, SupportedRegion> = {
      Delhi: SupportedRegion.DELHI,
      Gurgaon: SupportedRegion.GURGAON,
      Noida: SupportedRegion.NOIDA,
      Ghaziabad: SupportedRegion.GHAZIABAD,
    };
    return map[r] ?? null;
  }

  // ─── Main search ──────────────────────────────────────────────────────────

  async searchChallans(userId: string, dto: SearchChallanDto) {
    const vehicleNumber = this.normalize(dto.vehicleNumber);
    const forceRefresh = dto.forceRefresh ?? false;
    const key = this.cacheKey(vehicleNumber);

    // 1. Cache check (skipped when forceRefresh=true)
    if (!forceRefresh) {
      const cached = await this.redis.get(key);
      if (cached) {
        const entry: ChallanCacheEntry = JSON.parse(cached);

        // Validate cache: ensure at least one challan ID still exists in the DB.
        // If not, the DB was reset while the cache was still live — bust it and
        // fall through to a fresh provider fetch so callers never get dead IDs.
        const firstId = (entry.challans || [])[0]?.id;
        if (firstId) {
          const exists = await this.prisma.challan.count({ where: { id: firstId } });
          if (exists === 0) {
            this.logger.warn(
              `[STALE CACHE] ${vehicleNumber} — cached IDs no longer in DB, busting cache`,
            );
            await this.redis.del(key);
            // Fall through to fresh fetch below
          } else {
            this.stats.hits++;
            this.logger.log(
              `[CACHE HIT] ${vehicleNumber} | saved=₹4 | totalHits=${this.stats.hits}`,
            );
            // Track the search even on cache hit
            try {
              const vehicle = await this.vehiclesService.findOrCreate(userId, vehicleNumber);
              await this.prisma.challanSearch.create({
                data: {
                  userId,
                  vehicleId: vehicle.id,
                  vehicleNumber,
                  normalizedVehicleNumber: vehicleNumber,
                  status: 'SUCCESS',
                  cachedResponseUsed: true,
                  apiCost: 0,
                  resultCount: entry.totalFound,
                  supportableFound: (entry.challans || []).filter((c: any) => c.isSupported !== false).length,
                  serviceable: (entry.challans || []).some((c: any) => c.isSupported !== false) || null,
                },
              });
            } catch { /* non-blocking */ }
            return { ...entry, cached: true };
          }
        } else {
          // Cache entry has no challans (no-data case) — always valid
          this.stats.hits++;
          this.logger.log(
            `[CACHE HIT] ${vehicleNumber} | saved=₹4 | totalHits=${this.stats.hits}`,
          );
          try {
            const vehicle = await this.vehiclesService.findOrCreate(userId, vehicleNumber);
            await this.prisma.challanSearch.create({
              data: {
                userId,
                vehicleId: vehicle.id,
                vehicleNumber,
                normalizedVehicleNumber: vehicleNumber,
                status: 'SUCCESS',
                cachedResponseUsed: true,
                apiCost: 0,
                resultCount: entry.totalFound,
                supportableFound: 0,
                serviceable: null,
              },
            });
          } catch { /* non-blocking */ }
          return { ...entry, cached: true };
        }
      }
    } else {
      this.logger.log(`[FORCE REFRESH] ${vehicleNumber} — bypassing cache`);
    }

    // 2. Request deduplication — if another request is already fetching this
    //    vehicle, wait on its Promise instead of making a second paid API call
    if (this.inFlight.has(vehicleNumber)) {
      this.stats.deduplicated++;
      this.logger.log(
        `[DEDUPLICATED] ${vehicleNumber} — waiting for in-flight request (saved ₹4)`,
      );
      const result = await this.inFlight.get(vehicleNumber)!;
      return result;
    }

    // 3. Cache miss — call the paid provider API
    this.stats.misses++;
    this.stats.apiCalls++;
    this.logger.log(
      `[CACHE MISS] ${vehicleNumber} | apiCalls=${this.stats.apiCalls} | approxCost=₹${this.stats.apiCalls * 4}`,
    );

    const fetchPromise = this.fetchAndStore(userId, vehicleNumber, key, forceRefresh);
    this.inFlight.set(vehicleNumber, fetchPromise);

    try {
      return await fetchPromise;
    } finally {
      this.inFlight.delete(vehicleNumber);
    }
  }

  // ─── Provider fetch + DB store + Redis cache ──────────────────────────────

  private async fetchAndStore(
    userId: string,
    vehicleNumber: string,
    cacheKey: string,
    forceRefresh: boolean,
  ): Promise<ChallanCacheEntry> {
    // Ensure vehicle record exists for this user
    const vehicle = await this.vehiclesService.findOrCreate(userId, vehicleNumber);

    // Create a search audit record
    const search = await this.prisma.challanSearch.create({
      data: {
        userId,
        vehicleId: vehicle.id,
        vehicleNumber,
        normalizedVehicleNumber: vehicleNumber,
        status: 'PENDING',
        apiProvider: 'scraper',
        apiCost: 0,
        cachedResponseUsed: false,
      },
    });

    try {
      const providerResponse = await this.provider.fetchChallans(vehicleNumber);

      // Provider returned no data
      if (
        providerResponse.code !== 200 ||
        !providerResponse.result ||
        providerResponse.result.length === 0
      ) {
        await this.prisma.challanSearch.update({
          where: { id: search.id },
          data: {
            status: 'NO_DATA',
            resultCount: 0,
            rawResponse: providerResponse as unknown as Prisma.InputJsonValue,
          },
        });

        const now = new Date();
        const expiresAt = new Date(now.getTime() + CHALLAN_CACHE_TTL_NOT_FOUND_SECONDS * 1000);
        const entry: ChallanCacheEntry = {
          challans: [],
          searchId: search.id,
          vehicleNumber,
          totalFound: 0,
          cached: false,
          lastFetchedAt: now.toISOString(),
          cacheExpiresAt: expiresAt.toISOString(),
        };

        // Cache "no data" for shorter TTL — new challan could be issued soon
        await this.redis.set(cacheKey, JSON.stringify(entry), CHALLAN_CACHE_TTL_NOT_FOUND_SECONDS);
        this.logger.log(
          `[NO DATA] ${vehicleNumber} — cached for ${CHALLAN_CACHE_TTL_NOT_FOUND_SECONDS / 3600}h`,
        );
        return entry;
      }

      // Normalize provider response
      const normalized = this.normalizer.normalizeAll(providerResponse.result);
      this.logger.log(
        `Normalized ${normalized.length} challans: ${normalized.map((c) => `${c.challanNo}:₹${c.amount}`).join(', ')}`,
      );

      // Deduplicate by challanNo (provider sometimes returns same challan twice)
      const seen = new Set<string>();
      const deduped = normalized.filter((c) => {
        if (seen.has(c.challanNo)) return false;
        seen.add(c.challanNo);
        return true;
      });

      // Upsert challans sequentially — avoids concurrent-insert race on unique(searchId, challanNo)
      const savedChallans: { id: string }[] = [];
      const regionResults: Array<{ isSupported: boolean; supportedRegion: SupportedRegionName | null }> = [];
      for (const challan of deduped) {
        const rawData = (challan.rawData as Record<string, unknown>) ?? {};
        const region = classifyRegion({
          challanNo: challan.challanNo,
          state: challan.state,
          location: challan.location,
          courtName: challan.courtName,
          rawData,
        });
        regionResults.push({ isSupported: region.isSupported, supportedRegion: region.supportedRegion });

        const saved = await this.prisma.challan.upsert({
          where: { searchId_challanNo: { searchId: search.id, challanNo: challan.challanNo } },
          update: {
            amount: challan.amount,
            status: challan.status,
            receiptNo: challan.receiptNo,
            rawData: challan.rawData as unknown as Prisma.InputJsonValue,
            normalizedVehicleNumber: challan.vehicleNumber.toUpperCase().replace(/[^A-Z0-9]/g, ''),
            isSupported: region.isSupported,
            supportedRegion: this.toRegionEnum(region.supportedRegion),
            unsupportedReason: region.unsupportedReason,
            matchedBy: region.matchedBy,
            lastSyncedAt: new Date(),
          },
          create: {
            searchId: search.id,
            challanNo: challan.challanNo,
            vehicleNumber: challan.vehicleNumber,
            rcNo: challan.rcNo,
            state: challan.state,
            challanDate: challan.challanDate,
            location: challan.location,
            amount: challan.amount,
            status: challan.status,
            receiptNo: challan.receiptNo,
            challanSource: challan.challanSource,
            courtStatusDesc: challan.courtStatusDesc,
            courtName: challan.courtName,
            rawData: challan.rawData as unknown as Prisma.InputJsonValue,
            normalizedVehicleNumber: challan.vehicleNumber.toUpperCase().replace(/[^A-Z0-9]/g, ''),
            isSupported: region.isSupported,
            supportedRegion: this.toRegionEnum(region.supportedRegion),
            unsupportedReason: region.unsupportedReason,
            matchedBy: region.matchedBy,
            lastSyncedAt: new Date(),
          },
        });

        if (challan.offences.length > 0) {
          await this.prisma.challanOffence.deleteMany({ where: { challanId: saved.id } });
          await this.prisma.challanOffence.createMany({
            data: challan.offences.map((o) => ({
              challanId: saved.id,
              offence: o.offence,
              penalty: o.penalty,
            })),
          });
        }

        savedChallans.push(saved);
      }

      const supportableFound = regionResults.filter((r) => r.isSupported).length;
      const serviceable = regionResults.some((r) => r.isSupported);
      const serviceableRegionsFound = [...new Set(
        regionResults.map((r) => r.supportedRegion).filter(Boolean),
      )] as string[];

      await this.prisma.challanSearch.update({
        where: { id: search.id },
        data: {
          status: 'SUCCESS',
          resultCount: savedChallans.length,
          rawResponse: providerResponse as unknown as Prisma.InputJsonValue,
          supportableFound,
          serviceable,
          serviceableRegionsFound,
        },
      });

      // Fetch full challan records (with offences) to return
      const result = await this.prisma.challan.findMany({
        where: { searchId: search.id },
        include: { offences: true },
        orderBy: { challanDate: 'desc' },
      });

      const challansOut = result.map((c) => ({
        ...c,
        amount: Number(c.amount) || 0,
        offences: c.offences.map((o) => ({
          ...o,
          penalty: o.penalty != null ? Number(o.penalty) : null,
        })),
      }));

      const now = new Date();
      const expiresAt = new Date(now.getTime() + CHALLAN_CACHE_TTL_FOUND_SECONDS * 1000);
      const entry: ChallanCacheEntry = {
        challans: challansOut,
        searchId: search.id,
        vehicleNumber,
        totalFound: challansOut.length,
        cached: false,
        lastFetchedAt: now.toISOString(),
        cacheExpiresAt: expiresAt.toISOString(),
      };

      // Cache for 12 hours — challans rarely change mid-day
      await this.redis.set(cacheKey, JSON.stringify(entry), CHALLAN_CACHE_TTL_FOUND_SECONDS);
      this.logger.log(
        `[CACHED] ${vehicleNumber} — ${challansOut.length} challan(s) for ${CHALLAN_CACHE_TTL_FOUND_SECONDS / 3600}h`,
      );

      return entry;
    } catch (error) {
      // Do NOT cache errors — transient failures should always retry
      await this.prisma.challanSearch.update({
        where: { id: search.id },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });
      throw error;
    }
  }

  // ─── Cache stats (for admin/monitoring) ───────────────────────────────────

  getCacheStats() {
    const saved = this.stats.hits + this.stats.deduplicated;
    return {
      ...this.stats,
      estimatedMoneySaved: `₹${saved * 4}`,
      cacheHitRate:
        this.stats.hits + this.stats.apiCalls > 0
          ? `${Math.round((this.stats.hits / (this.stats.hits + this.stats.apiCalls)) * 100)}%`
          : '0%',
    };
  }

  // ─── Other methods ────────────────────────────────────────────────────────

  async getChallansByIds(ids: string[]) {
    return this.prisma.challan.findMany({
      where: { id: { in: ids } },
      include: { offences: true },
    });
  }

  async getUserSearchHistory(userId: string, page: number | string = 1, limit: number | string = 10) {
    page = Math.max(1, Number(page) || 1);
    limit = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (page - 1) * limit;
    const [searches, total] = await Promise.all([
      this.prisma.challanSearch.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          challans: { include: { offences: true } },
          vehicle: true,
        },
      }),
      this.prisma.challanSearch.count({ where: { userId } }),
    ]);
    return { searches, total, page, limit };
  }

  // ─── Public (anonymous) cached lookup ──────────────────────────────────────
  //
  // Used by the thank-you page. Caches successful results in Redis and
  // deduplicates concurrent identical lookups so repeat/parallel traffic never
  // re-hits the provider. Failures are never cached — they propagate so the
  // caller surfaces an outage (and feed the scraper-health alerter below).

  private readonly publicInFlight = new Map<string, Promise<{ challans: any[]; paidCount: number }>>();

  /**
   * Daily search quota. Limits how many *distinct* vehicle numbers a single
   * account (phone) OR a single IP may look up within a rolling window
   * (default: 8 vehicles / 24h). Re-checking a vehicle that's already in the
   * window is always allowed (it's one of their already-checked vehicles, and
   * it comes from cache) — only a brand-new vehicle beyond the cap is blocked.
   *
   * Keyed per identifier via a Redis set of normalized vehicle numbers. The
   * window is fixed from the first search (TTL set when the set is created).
   * Fails OPEN: if Redis is unavailable the search is allowed, never blocked.
   *
   * @throws HttpException 429 with { code: 'SEARCH_QUOTA_EXCEEDED', retryAfterSeconds, resetAt }
   */
  async enforceSearchQuota(
    vehicleNumber: string,
    ids: { userId?: string | null; ip?: string | null },
  ): Promise<void> {
    const vn = this.normalize(vehicleNumber);
    if (!vn) return;

    // Each dimension carries its OWN limit: a tight per-account cap and a loose
    // per-IP backstop (IP is shared by many users via CGNAT, so it must be high).
    const dims: { key: string; limit: number }[] = [];
    if (ids.userId && SEARCH_DAILY_ACCOUNT_LIMIT > 0) {
      dims.push({ key: `search:quota:u:${ids.userId}`, limit: SEARCH_DAILY_ACCOUNT_LIMIT });
    }
    if (ids.ip && SEARCH_DAILY_IP_LIMIT > 0) {
      dims.push({ key: `search:quota:ip:${ids.ip}`, limit: SEARCH_DAILY_IP_LIMIT });
    }
    if (dims.length === 0) return; // nothing to enforce

    const client = this.redis.client;
    try {
      // Pass 1 — block BEFORE consuming any key, so a rejected attempt never
      // half-fills one dimension's quota. Blocked if a *new* vehicle would
      // exceed the cap on EITHER the account or the IP.
      for (const { key, limit } of dims) {
        const isMember = await client.sismember(key, vn);
        if (isMember) continue; // already counted → always allowed (cached view)
        const count = await client.scard(key);
        if (count >= limit) {
          const ttlMs = await client.pttl(key);
          const retryAfterSeconds =
            ttlMs > 0 ? Math.ceil(ttlMs / 1000) : SEARCH_QUOTA_WINDOW_SECONDS;
          const hours = Math.max(1, Math.ceil(retryAfterSeconds / 3600));
          throw new HttpException(
            {
              statusCode: HttpStatus.TOO_MANY_REQUESTS,
              code: 'SEARCH_QUOTA_EXCEEDED',
              message: `You've reached the limit of ${limit} vehicle checks. You can still view the vehicles you've already checked — try a new one in about ${hours} hour${hours > 1 ? 's' : ''}.`,
              limit,
              retryAfterSeconds,
              resetAt: new Date(Date.now() + retryAfterSeconds * 1000).toISOString(),
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
      }

      // Pass 2 — count this new vehicle against each dimension. Set the TTL
      // only when the set is first created, so the window is fixed from the
      // user's first search rather than sliding on every check.
      for (const { key } of dims) {
        const added = await client.sadd(key, vn);
        if (added === 1) {
          const ttl = await client.pttl(key);
          if (ttl < 0) await client.expire(key, SEARCH_QUOTA_WINDOW_SECONDS);
        }
      }
    } catch (e) {
      if (e instanceof HttpException) throw e; // the 429 — propagate
      // Any Redis/transport error: fail open, never block a legitimate user.
      this.logger.error(`enforceSearchQuota failed (allowing search): ${(e as Error)?.message}`);
    }
  }

  /**
   * Stable identity for a challan built from fields present in BOTH the public
   * provider feed and our stored payment snapshot. The public feed returns an EMPTY
   * challanNo, so (amount + date + offence) is the only reliable key we have.
   */
  challanFingerprint(amount: unknown, dateChallan?: string | null, offence?: string | null): string {
    const amt = Math.round(Number(amount) || 0);
    return `${amt}|${(dateChallan || '').trim()}|${(offence || '').trim().toUpperCase()}`;
  }

  /** Fingerprint for a public-feed challan entry. */
  fingerprintPublic(c: any): string {
    return this.challanFingerprint(c?.amountChallan, c?.dateChallan, c?.detailsViolation?.[0]?.offence);
  }

  /** Fingerprint for a stored/selected challan snapshot ({ amount, dateChallan, offence }). */
  fingerprintSnapshot(c: any): string {
    return this.challanFingerprint(c?.amount, c?.dateChallan, c?.offence);
  }

  /**
   * Multiset (fingerprint -> count) of challans already PAID via Challan Setu for a
   * vehicle. The govt feed lags for days after a payment, so we overlay our own truth.
   * Counts matter: a vehicle can have two identical challans — only hide as many as paid.
   */
  async getPaidChallanFingerprints(vehicleNumber: string): Promise<Map<string, number>> {
    const vn = this.normalize(vehicleNumber);
    const paid = await this.prisma.payment.findMany({
      where: { vehicleNumber: vn, status: PaymentStatus.PAID },
      select: { challansJson: true },
    });
    const counts = new Map<string, number>();
    for (const p of paid) {
      const arr = Array.isArray(p.challansJson) ? (p.challansJson as any[]) : [];
      for (const c of arr) {
        if (!c) continue;
        const fp = this.fingerprintSnapshot(c);
        counts.set(fp, (counts.get(fp) ?? 0) + 1);
      }
    }
    return counts;
  }

  /**
   * Overlay our own paid status onto a provider challan list: each challan already
   * paid via Challan Setu (matched by fingerprint, count-limited) is forced to status
   * "PAID" (so the existing UI drops it from selection) and flagged paidViaChallanSetu.
   */
  async markPaidViaChallanSetu(vehicleNumber: string, challans: any[]): Promise<any[]> {
    if (!challans?.length) return challans ?? [];
    const paid = await this.getPaidChallanFingerprints(vehicleNumber);
    if (!paid.size) return challans;
    const remaining = new Map(paid);
    return challans.map((c) => {
      if ((c?.status ?? '').toUpperCase() === 'PAID') return c; // already paid per govt
      const left = remaining.get(this.fingerprintPublic(c)) ?? 0;
      if (left > 0) {
        remaining.set(this.fingerprintPublic(c), left - 1);
        return { ...c, status: 'PAID', paidViaChallanSetu: true };
      }
      return c;
    });
  }

  async getPublicCached(
    vehicleNumber: string,
  ): Promise<{ challans: any[]; paidCount: number; cached: boolean }> {
    const vn = this.normalize(vehicleNumber);
    const key = `challan:public:${vn}`;

    // 1) Redis cache
    try {
      const cached = await this.redis.get(key);
      if (cached) {
        const entry = JSON.parse(cached) as { challans: any[]; paidCount: number };
        return { ...entry, cached: true };
      }
    } catch (e) {
      this.logger.warn(`public cache read failed for ${vn}: ${(e as Error)?.message}`);
    }

    // 2) In-flight dedup — concurrent identical lookups share one provider call
    const inflight = this.publicInFlight.get(vn);
    if (inflight) return { ...(await inflight), cached: false };

    // 3) Fetch from provider; cache on success only
    const fetchPromise = (async () => {
      let result;
      try {
        result = await this.provider.fetchChallans(vn);
      } catch (e) {
        this.recordScraperFailure((e as Error)?.message || String(e));
        throw e;
      }
      const payload = { challans: result.result ?? [], paidCount: result.paidCount ?? 0 };
      const ttl = payload.challans.length
        ? CHALLAN_CACHE_TTL_FOUND_SECONDS
        : CHALLAN_CACHE_TTL_NOT_FOUND_SECONDS;
      try {
        await this.redis.set(key, JSON.stringify(payload), ttl);
      } catch (e) {
        this.logger.warn(`public cache write failed for ${vn}: ${(e as Error)?.message}`);
      }
      return payload;
    })();

    this.publicInFlight.set(vn, fetchPromise);
    try {
      const payload = await fetchPromise;
      return { ...payload, cached: false };
    } finally {
      this.publicInFlight.delete(vn);
    }
  }

  /** Clear the public-lookup cache — one vehicle, or all when no vehicle given. */
  async clearPublicCache(vehicleNumber?: string): Promise<{ cleared: number }> {
    if (vehicleNumber) {
      const key = `challan:public:${this.normalize(vehicleNumber)}`;
      await this.redis.del(key);
      this.logger.log(`[CACHE CLEAR] ${key}`);
      return { cleared: 1 };
    }
    const keys = await this.redis.client.keys('challan:public:*');
    if (keys.length) await this.redis.client.del(...keys);
    this.logger.log(`[CACHE CLEAR] all public keys (${keys.length})`);
    return { cleared: keys.length };
  }

  // ─── Scraper-health monitoring + Telegram alert ────────────────────────────
  //
  // Fires a Telegram alert when the provider throws repeated *contract* errors
  // (shape/endpoint changes) in a short window — i.e. CarInfo likely changed
  // their API and the scraper needs a fix. Transient outages (network/429/5xx,
  // "still processing") are ignored so we only alert on real breakage.

  private scraperFailures: number[] = [];
  private lastScraperAlertAt = 0;

  private isContractError(message: string): boolean {
    const m = (message || '').toLowerCase();
    return [
      'shape changed',
      'no typed sections',
      'not json',
      'decrypt',
      'buildid',
      'http 4',
      'http 3',
    ].some((s) => m.includes(s));
  }

  private recordScraperFailure(message: string): void {
    if (!this.isContractError(message)) return;
    const now = Date.now();
    const WINDOW_MS = 5 * 60 * 1000;
    const THRESHOLD = 5;
    const COOLDOWN_MS = 30 * 60 * 1000;

    this.scraperFailures = this.scraperFailures.filter((t) => now - t < WINDOW_MS);
    this.scraperFailures.push(now);

    if (this.scraperFailures.length >= THRESHOLD && now - this.lastScraperAlertAt > COOLDOWN_MS) {
      this.lastScraperAlertAt = now;
      this.scraperFailures = [];
      void this.sendScraperAlert(message);
    }
  }

  private async sendScraperAlert(sample: string): Promise<void> {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    this.logger.error(`[SCRAPER ALERT] Repeated challan-scraper contract errors. Sample: ${sample}`);
    if (!token || !chatId) return;
    const text =
      `🚨 <b>Challan scraper failing</b>\n` +
      `Repeated contract/shape errors in the last 5 min — CarInfo may have changed their API. ` +
      `Challan lookups are degraded.\n\n<code>${sample.slice(0, 300)}</code>`;
    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
      });
    } catch (e) {
      this.logger.error(`Failed to send scraper alert: ${(e as Error)?.message}`);
    }
  }
}
