"""
CarInfo scraper — direct call to the CarInfo guest challan API.

Background
----------
CarInfo originally served challan data through the Next.js *Pages* Router:
the page embedded a `buildId`, and challans were fetched from
`/_next/data/{buildId}/challan-details/{vn}.json` as an AES-encrypted
`xdataprops` blob. On/around 2026-12 CarInfo migrated the whole challan
experience to the *App* Router, which has no `/_next/data` endpoint and no
`buildId`/`xdataprops` at all — the old technique is permanently dead.

The App Router page now loads challans client-side from a BFF (backend-for-
frontend) JSON endpoint:

    GET https://api-ct.carinfo.app/gw/plt/bffctsvc/api/v1/pages/challan/guest/search?regNumber={VN}

This is a *guest* endpoint (pending challans need no login) and returns a
page-layout document: `data` is a list of UI sections; challan line-items live
in the sections of `type == "CHALLAN_LISTING"`, under
`.data.list[*].cardsData.items[*]`. `sectionKey` distinguishes pending
(unpaid) from settlement (paid). `meta.processingStatus == "processed"`
signals the lookup actually ran.

We call that API directly with Chrome TLS impersonation (curl_cffi) — no
headless browser needed at runtime. (A browser was only used once, offline, to
discover this endpoint.)

Contract (unchanged for callers)
--------------------------------
- Returns a (possibly empty) list. An empty list means "this vehicle genuinely
  has no challans" and is only returned when the response envelope is valid and
  `meta.processingStatus == "processed"`.
- Any upstream breakage (network failure, non-200 after retries, malformed
  envelope, lookup not processed) raises `ScraperUnavailableError`. Callers must
  never present a failure as a clean vehicle.
"""
from __future__ import annotations

import asyncio
import logging
import os
import re
from typing import Optional

log = logging.getLogger("scraper.carinfo")


class ScraperUnavailableError(Exception):
    """Upstream is broken or has changed shape — distinct from 'no challans found'."""


_API_URL = "https://api-ct.carinfo.app/gw/plt/bffctsvc/api/v1/pages/challan/guest/search"

_UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)

_MAX_RETRIES = 3
_RETRY_BACKOFF = [2.0, 5.0, 10.0]

# CarInfo runs the lookup asynchronously: the first call kicks off a scrape and
# returns meta.processingStatus == "processing" with no challans yet; follow-up
# calls return "processed" once it finishes. Poll until processed before trusting
# the result. ~6 polls x 2.5s keeps us well inside the caller's 30s timeout.
_MAX_POLLS = 6
_POLL_DELAY = 2.5

_DATE_IN_ID = re.compile(r"(\d{4}-\d{2}-\d{2})")

import random as _random


def _load_proxies() -> list[str]:
    """Proxy pool from SCRAPER_PROXIES (comma-separated), falling back to a single
    HTTPS_PROXY/HTTP_PROXY. Empty → direct connection."""
    raw = os.environ.get("SCRAPER_PROXIES", "")
    proxies = [p.strip() for p in raw.split(",") if p.strip()]
    if not proxies:
        single = os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY")
        if single:
            proxies = [single]
    return proxies


_PROXIES = _load_proxies()
if _PROXIES:
    log.info("CarInfo scraper: %d proxy(ies) configured — rotating per request", len(_PROXIES))
else:
    log.info("CarInfo scraper: no proxies configured — direct connection")


def _pick_proxy() -> Optional[str]:
    """Pick a proxy at random so CarInfo never sees all traffic from one IP.
    Rotates per attempt (a failed proxy is retried through a different one)."""
    if not _PROXIES:
        return None
    return _random.choice(_PROXIES)

# curl_cffi gives us a real Chrome TLS fingerprint (defeats WAF JA3/JA4
# fingerprinting); fall back to httpx if it isn't installed.
try:
    from curl_cffi.requests import AsyncSession as _CurlSession
    _USE_CURL = True
    log.info("CarInfo scraper: curl_cffi available — Chrome TLS impersonation active")
except ImportError:
    import httpx as _httpx
    _USE_CURL = False
    log.warning("CarInfo scraper: curl_cffi not found — falling back to httpx (weaker anti-bot)")


def _headers() -> dict:
    return {
        "user-agent": _UA,
        "accept": "application/json",
        "accept-language": "en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7",
        "origin": "https://www.carinfo.app",
        "referer": "https://www.carinfo.app/",
        "src": "car-info_web",
        "city": "Delhi",
        "cityid": "10084",
    }


def _safe_int(value) -> int:
    try:
        return int(str(value or 0).replace(",", "").replace("₹", "").strip())
    except (ValueError, TypeError):
        return 0


def _safe_str(value) -> str:
    if value is None:
        return ""
    return str(value).strip()


def _status_message(it: dict) -> str:
    """The provider's status note for a challan, e.g. "Challan may go to court soon"."""
    for k in ("infoStrip", "infoStrip1"):
        node = it.get(k)
        if isinstance(node, dict) and isinstance(node.get("content"), dict):
            txt = node["content"].get("text")
            if txt:
                return str(txt)
    return ""


def _group_challan_type(group: dict) -> str:
    """Classify a challan-listing group as 'Court' or 'Online'.

    CarInfo splits the pending challans into labelled groups:
      - id "pending_online_section" / title "Pending online challans"
      - id "pending_court_section"  / title "Pending physical court challans"
    The group is the authoritative signal for online vs court — far more reliable
    than per-item status text.
    """
    group_id = _safe_str(group.get("id")).lower()
    line_title = ""
    lt = group.get("lineTitle")
    if isinstance(lt, dict):
        line_title = _safe_str(lt.get("title")).lower()
    if "court" in group_id or "court" in line_title:
        return "Court"
    return "Online"


def _parse(payload: dict, vn: str) -> tuple[list[dict], dict]:
    """
    Turn the BFF page document into the provider challan shape the NestJS
    backend expects. Raises ScraperUnavailableError on an unexpected envelope so
    an outage is never mistaken for a clean vehicle.
    """
    state = vn[:2]

    if not isinstance(payload, dict):
        raise ScraperUnavailableError(f"CarInfo payload not an object for {vn}")

    meta = payload.get("meta") if isinstance(payload.get("meta"), dict) else {}
    processing = _safe_str(meta.get("processingStatus")).lower()

    data = payload.get("data")
    if not isinstance(data, list) or not data:
        raise ScraperUnavailableError(
            f"CarInfo payload shape changed for {vn}: 'data' missing or not a non-empty list"
        )

    # A valid page document is a list of typed UI sections. If nothing carries a
    # 'type', the envelope has changed and we must not trust an empty result.
    typed_sections = [s for s in data if isinstance(s, dict) and "type" in s]
    if not typed_sections:
        raise ScraperUnavailableError(
            f"CarInfo payload shape changed for {vn}: no typed sections in 'data'"
        )

    results: list[dict] = []
    for sec in data:
        if not isinstance(sec, dict) or sec.get("type") != "CHALLAN_LISTING":
            continue
        status = "Paid" if sec.get("sectionKey") == "settlement" else "Unpaid"
        inner = sec.get("data") if isinstance(sec.get("data"), dict) else {}
        for card in inner.get("list") or []:
            if not isinstance(card, dict):
                continue
            # Online vs Court is determined by the labelled group, not per item.
            challan_type = _group_challan_type(card)
            cards_data = card.get("cardsData") if isinstance(card.get("cardsData"), dict) else None
            items = (cards_data or {}).get("items") or [] if isinstance(cards_data, dict) else []
            for it in items:
                if not isinstance(it, dict):
                    continue
                try:
                    amount = _safe_int(it.get("amount"))
                    offence = _safe_str(it.get("title"))

                    m = _DATE_IN_ID.search(_safe_str(it.get("id")))
                    if m:
                        date = m.group(1)
                    else:
                        date = _safe_str(it.get("subTitle")).replace("Issued on", "").strip()

                    header = it.get("header") if isinstance(it.get("header"), dict) else {}
                    challan_no = _safe_str(header.get("value"))
                    # Guest responses mask the real challan number as "######".
                    if challan_no and set(challan_no) <= set("#"):
                        challan_no = ""

                    status_msg = _status_message(it)

                    results.append({
                        "challanNo": challan_no,
                        "dlRcNumber": vn,
                        "rcNo": vn,
                        "State": state,
                        "dateChallan": date,
                        "detailsViolation": (
                            [{"offence": offence, "penalty": str(amount)}] if offence else []
                        ),
                        "locationChallan": _safe_str(it.get("description")),
                        "amountChallan": amount,
                        "status": status,
                        "challanType": challan_type,
                        "noReceipt": None,
                        "challan_search_source": "CarInfo",
                        "court_status_desc": status_msg,
                        "nameCourt": "",
                    })
                except Exception as e:
                    log.warning("CarInfo parse error on item for %s: %s", vn, e)
                    continue

    # Empty is only trustworthy once the lookup genuinely ran. The envelope is
    # already validated above; require the processed signal before accepting
    # "no challans" (when meta omits the field entirely, fall back to the valid
    # envelope — some clean-vehicle responses don't set it).
    if not results and processing and processing != "processed":
        raise ScraperUnavailableError(
            f"CarInfo lookup not processed for {vn} (processingStatus={processing!r})"
        )

    # NOTE: CarInfo's "Paid" tab means "challans paid through Cars24's own
    # platform" (their transaction history), NOT "already settled on the
    # government record" — for guest lookups it is always the "No paid challans"
    # empty state, and the tab's numeric tag is not a reliable paid count. So we
    # only count paid line-items we actually parsed (effectively 0 for guests);
    # real paid/unpaid status comes from the eparivahan (parivahan.gov.in) path.
    paid_items = sum(1 for r in results if str(r.get("status", "")).upper() == "PAID")
    meta_counts = {
        "pending": len(results) - paid_items,
        "paid": paid_items,
    }
    return results, meta_counts


class CarInfoScraper:
    """Chrome-impersonating HTTP client for the CarInfo guest challan API."""

    def __init__(self) -> None:
        # Populated by search_all_challans: {"pending": int, "paid": int}.
        self.counts: dict = {}

    async def __aenter__(self) -> "CarInfoScraper":
        return self

    async def __aexit__(self, *_) -> None:
        pass

    async def search_all_challans(self, vehicle_number: str) -> list[dict]:
        vn = vehicle_number.upper().replace(" ", "").replace("-", "")

        payload: Optional[dict] = None
        try:
            for poll in range(_MAX_POLLS):
                payload = await self._fetch_with_retry(vn)
                meta = payload.get("meta") if isinstance(payload.get("meta"), dict) else {}
                processing = _safe_str(meta.get("processingStatus")).lower()
                if processing != "processing":
                    break  # processed (or field absent) — ready to parse
                log.info("CarInfo: %s still processing (poll %d/%d)", vn, poll + 1, _MAX_POLLS)
                if poll < _MAX_POLLS - 1:
                    await asyncio.sleep(_POLL_DELAY)
            else:
                raise ScraperUnavailableError(
                    f"CarInfo lookup still processing for {vn} after {_MAX_POLLS} polls"
                )
        except ScraperUnavailableError:
            raise
        except Exception as e:
            log.error("CarInfo unexpected error for %s: %s", vn, e, exc_info=True)
            raise ScraperUnavailableError(f"CarInfo scrape failed for {vn}: {e}") from e

        challans, counts = _parse(payload, vn)
        self.counts = counts
        if challans:
            log.info("CarInfo: %d challan(s) found for %s (paid count: %s)", len(challans), vn, counts.get("paid"))
        else:
            log.info("CarInfo: no pending challans found for %s (paid count: %s)", vn, counts.get("paid"))
        return challans

    async def _fetch_with_retry(self, vn: str) -> dict:
        last_error: Optional[Exception] = None
        for attempt in range(_MAX_RETRIES):
            try:
                return await self._fetch_once(vn)
            except ScraperUnavailableError:
                raise  # terminal — retrying a changed contract cannot help
            except Exception as e:
                last_error = e
                log.warning("CarInfo error for %s (attempt %d/%d): %s", vn, attempt + 1, _MAX_RETRIES, e)
            if attempt < _MAX_RETRIES - 1:
                await asyncio.sleep(_RETRY_BACKOFF[attempt])
        raise ScraperUnavailableError(
            f"CarInfo unreachable for {vn} after {_MAX_RETRIES} attempts: {last_error}"
        )

    async def _fetch_once(self, vn: str) -> dict:
        params = {"regNumber": vn}
        proxy = _pick_proxy()
        if _USE_CURL:
            proxy_kwargs = {"proxies": {"https": proxy, "http": proxy}} if proxy else {}
            async with _CurlSession(impersonate="chrome124", **proxy_kwargs) as session:
                resp = await session.get(_API_URL, params=params, headers=_headers(), timeout=30)
                return self._handle(resp, vn)
        else:
            client_kwargs: dict = {"timeout": 30.0, "follow_redirects": True}
            if proxy:
                client_kwargs["proxy"] = proxy
            async with _httpx.AsyncClient(**client_kwargs) as client:
                resp = await client.get(_API_URL, params=params, headers=_headers())
                return self._handle(resp, vn)

    def _handle(self, resp, vn: str) -> dict:
        status = resp.status_code

        # Retryable: rate limiting and upstream server errors.
        if status == 429:
            raise Exception("Rate limited (429)")
        if status >= 500:
            raise Exception(f"Upstream HTTP {status}")
        # Terminal: any other non-200 means the contract/endpoint changed.
        if status != 200:
            raise ScraperUnavailableError(f"CarInfo HTTP {status} for {vn}")

        try:
            return resp.json()
        except Exception as e:
            raise ScraperUnavailableError(f"CarInfo response was not JSON for {vn}") from e
