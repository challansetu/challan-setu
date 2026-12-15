'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Check } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { usersApi } from '@/lib/api';
import { isLoggedIn, updateSessionUser } from '@/lib/auth';

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace('/');
      return;
    }
    usersApi
      .getMe()
      .then((res) => {
        setName(res.data.name ?? '');
        setPhone(res.data.phone ?? '');
        setEmail(res.data.email ?? '');
      })
      .catch(() => setError('Could not load your profile. Please refresh and try again.'))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess(false);

    const cleanPhone = phone.replace(/\D/g, '');
    if (!name.trim()) return setError('Please enter your name.');
    if (!PHONE_REGEX.test(cleanPhone)) return setError('Please enter a valid 10-digit mobile number.');
    if (email.trim() && !EMAIL_REGEX.test(email.trim())) return setError('Please enter a valid email address.');

    setSaving(true);
    try {
      const res = await usersApi.updateMe({
        name: name.trim(),
        phone: cleanPhone,
        email: email.trim() || undefined,
      });
      updateSessionUser({ name: res.data.name ?? name.trim(), phone: res.data.phone });
      setPhone(res.data.phone);
      setEmail(res.data.email ?? '');
      setSuccess(true);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Could not save your changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base font-medium text-gray-900 placeholder-gray-400 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition-colors';

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#F2F4F8]">
        <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
          <h1 className="text-2xl font-black tracking-tight text-gray-900">My Profile</h1>
          <p className="mt-1 text-sm text-gray-500">Update your name, mobile number and email.</p>

          {loading ? (
            <div className="mt-6 flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 py-6 text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading your profile…
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-6 space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-gray-700">Full name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  maxLength={100}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-gray-700">Mobile number</label>
                <div className="flex items-stretch overflow-hidden rounded-xl border border-gray-200 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-100">
                  <span className="flex items-center gap-1 bg-gray-900 px-3 text-xs font-bold tracking-wider text-white">🇮🇳 IND</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile number"
                    className="flex-1 bg-white px-4 py-3 text-base font-medium text-gray-900 placeholder-gray-400 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-gray-700">
                  Email <span className="font-medium text-gray-400">(optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>

              {error && <p className="text-sm font-medium text-red-600">{error}</p>}
              {success && (
                <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                  <Check className="h-4 w-4" /> Profile updated
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f5c842] py-3 text-base font-bold text-[#1c1c24] transition-colors hover:bg-amber-300 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                  </>
                ) : (
                  'Save changes'
                )}
              </button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
