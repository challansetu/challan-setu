import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/Button';
import { PublicChallanSection } from '@/components/EparivahanChallanSection';
import { ConfettiEffect } from '@/components/ConfettiEffect';
import { RenewalBanner } from '@/app/motor-insurance/components/RenewalBanner';

const WA_NUMBER = '918796323876';

function formatRequestId(leadId?: string) {
  if (!leadId) return 'CS-PENDING';
  const compact = leadId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `CS-${compact.slice(-8)}`;
}

function formatLeadStatus(status?: string) {
  if (!status) return 'Verification Pending';
  const normalized = status.trim().toLowerCase();
  if (normalized === 'new') return 'Verification Pending';
  return normalized
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function buildWhatsAppUrl(message: string) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16 0C7.163 0 0 7.163 0 16c0 2.833.742 5.49 2.041 7.8L0 32l8.419-2.203A15.934 15.934 0 0 0 16 32c8.837 0 16-7.163 16-16S24.837 0 16 0zm0 29.333a13.27 13.27 0 0 1-6.771-1.853l-.485-.287-5.03 1.315 1.34-4.894-.317-.502A13.267 13.267 0 0 1 2.667 16C2.667 8.636 8.636 2.667 16 2.667S29.333 8.636 29.333 16 23.364 29.333 16 29.333z" />
      <path d="M23.18 19.385c-.388-.194-2.301-1.134-2.656-1.264-.356-.13-.615-.194-.874.194-.26.388-1.003 1.264-1.23 1.523-.226.26-.452.292-.84.097-.388-.194-1.638-.603-3.12-1.92-1.153-1.026-1.933-2.292-2.16-2.68-.226-.388-.024-.598.17-.791.174-.174.388-.453.582-.68.194-.226.26-.388.388-.647.13-.26.065-.485-.033-.68-.097-.194-.874-2.107-1.197-2.884-.315-.756-.636-.653-.874-.665-.226-.01-.485-.013-.743-.013-.26 0-.68.097-1.036.485-.355.388-1.357 1.328-1.357 3.238s1.39 3.756 1.584 4.015c.194.26 2.737 4.18 6.63 5.862.927.4 1.65.639 2.213.817.93.296 1.778.255 2.447.155.747-.11 2.301-.94 2.627-1.848.325-.907.325-1.684.227-1.848-.097-.163-.355-.26-.743-.453z" />
    </svg>
  );
}

export default function ThankYouPage({
  searchParams,
}: {
  searchParams?: { vehicle?: string; lead?: string; status?: string; createdAt?: string };
}) {
  const vehicleNumber = searchParams?.vehicle?.toUpperCase() ?? '';
  const requestId = formatRequestId(searchParams?.lead);
  const statusLabel = formatLeadStatus(searchParams?.status);

  const whatsappMessage = buildWhatsAppUrl(
    `Hi ChallanSetu, I submitted a request for vehicle ${vehicleNumber || 'my vehicle'}. My request ID is ${requestId}.`,
  );
  const screenshotMessage = buildWhatsAppUrl(
    `Hi ChallanSetu, I want to share a challan screenshot for vehicle ${vehicleNumber || 'my vehicle'}. My request ID is ${requestId}.`,
  );

  return (
    <>
      <ConfettiEffect />
      <Navbar vehicleNumber={vehicleNumber || undefined} />

      <main className="relative min-h-screen bg-[#F2F4F8]">

        {/* ── Content area ── */}
        <div className="relative z-10 bg-[#F2F4F8]">
          <div className="px-4 pt-6 pb-28 max-w-lg mx-auto sm:max-w-6xl sm:px-10 sm:pt-10 sm:pb-20">

            {/* ── Desktop two-column grid ── */}
            <div className="sm:grid sm:grid-cols-[3fr_2fr] sm:gap-8 sm:items-start space-y-4 sm:space-y-0">

              {/* Left column */}
              <div className="space-y-4">

                {/* Challan sections */}
                {vehicleNumber && (
                  <PublicChallanSection vehicleNumber={vehicleNumber} />
                )}

                {/* Insurance FOMO */}
                <div className="rounded-2xl bg-white shadow-sm overflow-hidden">
                  <div className="px-4 pt-4 pb-2">
                    <h2 className="text-sm font-black text-gray-900">
                      🚨 Expired insurance can get you <span className="text-red-600">another challan</span>
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      No valid insurance = ₹2,000 fine. Renew in 2 minutes.
                    </p>
                  </div>
                  <RenewalBanner className="bg-white pb-4" />
                </div>

              </div>

              {/* Right column — sticky on desktop */}
              <div className="space-y-4 sm:sticky sm:top-24 sm:self-start">

                {/* Action buttons — desktop only, in right col */}
                <div className="hidden sm:flex flex-col gap-3">
                  <a href={whatsappMessage} target="_blank" rel="noopener noreferrer">
                    <Button variant="success" size="md" className="w-full rounded-xl whitespace-nowrap text-sm font-bold py-3">
                      WhatsApp Us
                      <WhatsAppIcon className="w-4 h-4 flex-shrink-0" />
                    </Button>
                  </a>
                  <a href={screenshotMessage} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="md" className="w-full rounded-xl whitespace-nowrap text-sm font-bold py-3">
                      Share Challan Screenshot
                      <ArrowRight className="w-4 h-4 flex-shrink-0" />
                    </Button>
                  </a>
                </div>

                {/* Trust note — desktop only */}
                <div className="hidden sm:flex items-center gap-2 px-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                  <p className="text-xs text-gray-400">We never ask for OTP, UPI PIN, or bank details.</p>
                </div>
                <div className="hidden sm:block px-1">
                  <Link href="/" className="text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors">
                    ← Back to homepage
                  </Link>
                </div>

              </div>
            </div>

            {/* Trust + back link — mobile only */}
            <div className="sm:hidden mt-4 space-y-2">
              <div className="flex items-center gap-2 px-1">
                <ShieldCheck className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <p className="text-xs text-gray-400">We never ask for OTP, UPI PIN, or bank details.</p>
              </div>
              <div className="px-1">
                <Link href="/" className="text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors">
                  ← Back to homepage
                </Link>
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Fixed bottom action bar — mobile only */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-100 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] px-4 py-3">
        <div className="flex gap-3">
          <a href={whatsappMessage} target="_blank" rel="noopener noreferrer" className="flex-1">
            <Button variant="success" size="md" className="w-full rounded-xl whitespace-nowrap text-sm font-bold py-3">
              WhatsApp Us
              <WhatsAppIcon className="w-4 h-4 flex-shrink-0" />
            </Button>
          </a>
          <a href={screenshotMessage} target="_blank" rel="noopener noreferrer" className="flex-1">
            <Button variant="outline" size="md" className="w-full rounded-xl whitespace-nowrap text-sm font-bold py-3">
              Share Challan
              <ArrowRight className="w-4 h-4 flex-shrink-0" />
            </Button>
          </a>
        </div>
      </div>
    </>
  );
}
