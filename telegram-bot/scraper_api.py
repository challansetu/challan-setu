"""
FastAPI HTTP server exposing two scrapers:

  POST /search              — CarInfo scraper (existing, no OTP needed)
  POST /eparivahan/initiate — Step 1: submit VRN, solve CAPTCHA, trigger OTP
  POST /eparivahan/verify   — Step 2: verify OTP, return challans
  GET  /health              — health check
"""
from __future__ import annotations

import asyncio
import logging
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import uvicorn
from fastapi import FastAPI, HTTPException
import httpx
from pydantic import BaseModel

from scrapers.carinfo_scraper import CarInfoScraper, ScraperUnavailableError
from scrapers.eparivahan_scraper import EparivahanScraper

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(name)s %(levelname)s %(message)s",
)
log = logging.getLogger("scraper_api")

app = FastAPI(title="Challan Scraper API")
_eparivahan = EparivahanScraper()

# Cap concurrent outbound scrapes so a traffic spike can't hammer CarInfo (which
# would get our IP rate-limited/blocked). Excess requests wait for a slot.
_MAX_CONCURRENCY = int(os.environ.get("SCRAPER_MAX_CONCURRENCY", "8"))
_carinfo_sem = asyncio.Semaphore(_MAX_CONCURRENCY)


# ── Models ────────────────────────────────────────────────────────────────────

class SearchRequest(BaseModel):
    vehicleNumber: str


class OtpVerifyRequest(BaseModel):
    sessionId: str
    otp: str


# ── CarInfo endpoint (unchanged) ──────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/search")
async def search_challans(req: SearchRequest):
    """
    Returns 200 with a (possibly empty) challan list only when the scrape
    genuinely succeeded. Upstream breakage returns 503 — an empty list must
    always be trustworthy as "this vehicle has no challans".
    """
    vn = req.vehicleNumber.upper().replace(" ", "").replace("-", "")
    log.info("CarInfo: scraping %s", vn)
    try:
        async with _carinfo_sem:
            async with CarInfoScraper() as scraper:
                challans = await scraper.search_all_challans(vn)
                counts = scraper.counts
        return {"success": True, "vehicleNumber": vn, "challans": challans, "counts": counts, "source": "CarInfo"}
    except ScraperUnavailableError as exc:
        log.error("CarInfo unavailable for %s: %s", vn, exc)
        raise HTTPException(status_code=503, detail=str(exc) or "CarInfo upstream unavailable")
    except Exception as exc:
        log.error("CarInfo error for %s: %s", vn, exc, exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc) or f"{type(exc).__name__}")


# ── eparivahan two-step endpoints ─────────────────────────────────────────────

@app.post("/eparivahan/initiate")
async def eparivahan_initiate(req: SearchRequest):
    """
    Step 1: load page, solve CAPTCHA, submit VRN.

    Two possible responses:
      {"success": true, "otpRequired": false, "challans": [...]}  — no OTP, data returned immediately
      {"success": true, "otpRequired": true, "sessionId": "..."}  — OTP sent to mobile, call /verify next
    """
    vn = req.vehicleNumber.upper().replace(" ", "").replace("-", "")
    log.info("eparivahan: initiating search for %s", vn)
    try:
        result = await _eparivahan.initiate_search(vn)
        if result.get("otp_required"):
            return {
                "success": True,
                "otpRequired": True,
                "sessionId": result["session_id"],
                "otpMessage": result.get("otp_message", "OTP sent to your registered mobile number."),
                "vehicleNumber": vn,
            }
        else:
            return {
                "success": True,
                "otpRequired": False,
                "challans": result.get("challans", []),
                "confirmed": result.get("confirmed", False),
                "vehicleNumber": vn,
            }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e) or type(e).__name__)
    except (httpx.TimeoutException, httpx.NetworkError) as exc:
        log.error("eparivahan initiate network error for %s: %s", vn, exc, exc_info=True)
        raise HTTPException(status_code=503, detail=str(exc) or "eparivahan upstream unavailable")
    except Exception as exc:
        log.error("eparivahan initiate error for %s: %s", vn, exc, exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc) or f"{type(exc).__name__}: connection failed")


@app.post("/eparivahan/verify")
async def eparivahan_verify(req: OtpVerifyRequest):
    """
    Step 2: verify OTP entered by user, return challan list.
    Deletes the session after use.
    """
    log.info("eparivahan: verifying OTP for session %s", req.sessionId)
    try:
        challans = await _eparivahan.verify_otp(req.sessionId, req.otp)
        return {"success": True, "challans": challans}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except (httpx.TimeoutException, httpx.NetworkError) as exc:
        log.error("eparivahan verify network error: %s", exc, exc_info=True)
        raise HTTPException(status_code=503, detail=str(exc) or "eparivahan upstream unavailable")
    except Exception as exc:
        log.error("eparivahan verify error: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", os.environ.get("SCRAPER_API_PORT", "8001")))
    uvicorn.run(app, host="0.0.0.0", port=port, log_level="info")
