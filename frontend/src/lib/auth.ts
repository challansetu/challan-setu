'use client';

import { authApi } from './api';

// Passwordless, OTP-less session kept in localStorage.
// The user is "logged in" for 7 days after submitting their phone on Check
// Challan. Phone ownership is verified later, at the payment step.

const TOKEN_KEY = 'challan_token';
// Reuses the existing prefill key so the "skip name/phone on next search"
// behaviour keeps working: { fullName, mobileNumber }.
const USER_KEY = 'challan_user_info';
const EXP_KEY = 'challan_session_exp';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days — matches JWT_EXPIRY

export interface SessionUser {
  name: string;
  phone: string;
}

export function setSession(token: string, user: SessionUser): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify({ fullName: user.name, mobileNumber: user.phone }));
    localStorage.setItem(EXP_KEY, String(Date.now() + SESSION_MS));
    window.dispatchEvent(new Event('challan-auth-change'));
  } catch {
    /* localStorage unavailable — ignore */
  }
}

export function logout(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXP_KEY);
    window.dispatchEvent(new Event('challan-auth-change'));
  } catch {
    /* ignore */
  }
}

export function isLoggedIn(): boolean {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    const exp = Number(localStorage.getItem(EXP_KEY) || 0);
    if (exp && Date.now() > exp) {
      logout();
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Update the stored session user (e.g. after a profile edit) without re-login. */
export function updateSessionUser(partial: Partial<SessionUser>): void {
  try {
    if (!isLoggedIn()) return;
    const current = getSessionUser();
    const next = { name: partial.name ?? current?.name ?? '', phone: partial.phone ?? current?.phone ?? '' };
    localStorage.setItem(USER_KEY, JSON.stringify({ fullName: next.name, mobileNumber: next.phone }));
    window.dispatchEvent(new Event('challan-auth-change'));
  } catch {
    /* ignore */
  }
}

export function getSessionUser(): SessionUser | null {
  try {
    if (!isLoggedIn()) return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw);
    return { name: u.fullName ?? '', phone: u.mobileNumber ?? '' };
  } catch {
    return null;
  }
}

/**
 * Fire-and-forget login after a successful lead submission. Failure here must
 * never break the lead / thank-you flow, so errors are swallowed.
 */
export async function loginAfterLead(phone: string, name?: string): Promise<void> {
  try {
    const res = await authApi.login(phone, name);
    setSession(res.data.accessToken, {
      name: res.data.user.name ?? name ?? '',
      phone: res.data.user.phone,
    });
  } catch {
    /* non-blocking */
  }
}
