'use client';

import { useCallback, useRef, useState } from 'react';
import { paymentsApi, type ChallanEntry, type PaymentStatusValue } from './api';
import { getSessionUser } from './auth';
import { trackEvent } from './analytics';

const RAZORPAY_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

declare global {
  interface Window {
    Razorpay: any;
  }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const s = document.createElement('script');
    s.src = RAZORPAY_SCRIPT;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type CheckoutStatus =
  | 'idle'
  | 'starting'
  | 'processing'
  | 'confirming'
  | 'success'
  | 'pending'
  | 'failed';

export interface CheckoutResult {
  status: CheckoutStatus;
  orderId?: string;
  paymentId?: string;
  amountPaise?: number;
  error?: string;
}

export function useChallanCheckout() {
  const [status, setStatus] = useState<CheckoutStatus>('idle');
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const busyRef = useRef(false);

  const reset = useCallback(() => {
    busyRef.current = false;
    setStatus('idle');
    setResult(null);
  }, []);

  const pollStatus = useCallback(async (orderId: string): Promise<PaymentStatusValue> => {
    for (let i = 0; i < 5; i++) {
      await sleep(3000);
      try {
        const { data } = await paymentsApi.getStatus(orderId);
        if (['PAID', 'FAILED', 'FLAGGED', 'VERIFICATION_FAILED'].includes(data.status)) {
          return data.status;
        }
      } catch {
        /* keep polling */
      }
    }
    return 'PENDING';
  }, []);

  const finish = useCallback(
    (final: PaymentStatusValue, orderId: string, paymentId: string, amountPaise: number) => {
      busyRef.current = false;
      if (final === 'PAID') {
        setStatus('success');
        setResult({ status: 'success', orderId, paymentId, amountPaise });
        trackEvent('payment_succeeded', { order_id: orderId });
      } else if (final === 'FAILED' || final === 'VERIFICATION_FAILED') {
        setStatus('failed');
        setResult({ status: 'failed', orderId, error: 'Payment failed. Any amount debited is auto-refunded.' });
        trackEvent('payment_failed', { order_id: orderId });
      } else {
        // PENDING / FLAGGED — needs review, don't claim success.
        setStatus('pending');
        setResult({ status: 'pending', orderId, amountPaise });
      }
    },
    [],
  );

  const pay = useCallback(
    async (args: { vehicleNumber: string; challans: ChallanEntry[] }) => {
      if (busyRef.current) return; // prevent double-submit
      const user = getSessionUser();
      if (!user?.name || !user?.phone) {
        setStatus('failed');
        setResult({ status: 'failed', error: 'Please log in again to continue the payment.' });
        return;
      }
      if (args.challans.length === 0) return;

      busyRef.current = true;
      setStatus('starting');
      setResult(null);

      try {
        const ok = await loadRazorpay();
        if (!ok) {
          busyRef.current = false;
          setStatus('failed');
          setResult({ status: 'failed', error: 'Could not load the payment gateway. Disable any ad-blocker and retry.' });
          return;
        }

        const selected = args.challans.map((c) => ({
          amount: Number(c.amountChallan) || 0,
          challanNo: c.challanNo,
          challanType: c.challanType,
          dateChallan: c.dateChallan,
          offence: c.detailsViolation?.[0]?.offence,
        }));

        trackEvent('payment_initiated', { vehicle: args.vehicleNumber, count: selected.length });

        const { data: order } = await paymentsApi.createChallanOrder({
          vehicleNumber: args.vehicleNumber,
          name: user.name,
          phone: user.phone,
          challans: selected,
        });

        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          order_id: order.orderId,
          name: 'ChallanSetu',
          description: `Challan settlement · ${args.vehicleNumber}`,
          prefill: { name: user.name, contact: user.phone },
          theme: { color: '#1c1c24' },
          handler: async (resp: any) => {
            setStatus('confirming');
            try {
              const { data } = await paymentsApi.verify({
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              });
              const final =
                data.status === 'PAID' ? ('PAID' as PaymentStatusValue) : await pollStatus(order.orderId);
              finish(final, order.orderId, resp.razorpay_payment_id, order.amount);
            } catch (e: any) {
              const st = e?.response?.status;
              // 4xx from verify (e.g. signature/amount mismatch) → don't retry; surface as pending/review.
              const final = st && st >= 400 && st < 500 ? ('PENDING' as PaymentStatusValue) : await pollStatus(order.orderId);
              finish(final, order.orderId, resp.razorpay_payment_id, order.amount);
            }
          },
          modal: {
            ondismiss: () => {
              // User closed the sheet without paying — not a failure.
              busyRef.current = false;
              setStatus('idle');
              setResult(null);
            },
          },
        });

        rzp.on('payment.failed', (r: any) => {
          busyRef.current = false;
          setStatus('failed');
          setResult({
            status: 'failed',
            error: r?.error?.description || 'Payment failed. Any amount debited is auto-refunded within 5–7 days.',
          });
          trackEvent('payment_failed', { reason: r?.error?.reason });
        });

        rzp.open();
        setStatus('processing');
      } catch (e: any) {
        busyRef.current = false;
        setStatus('failed');
        const msg = e?.response?.data?.message;
        setResult({
          status: 'failed',
          error: Array.isArray(msg) ? msg[0] : msg || 'Could not start payment. Please try again.',
        });
      }
    },
    [finish, pollStatus],
  );

  return { status, result, pay, reset };
}
