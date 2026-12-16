import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { HeroForm } from '@/components/HeroForm';
import {
  JsonLd,
  breadcrumbSchema,
  webPageSchema,
  serviceSchema,
  faqSchema,
  howToSchema,
} from '@/components/seo/JsonLd';
import { SITE_URL } from '@/lib/site-url';
import { CheckCircle2, ShieldCheck, Clock, FileText } from 'lucide-react';

const TITLE = 'Pay Challan Online at Just ₹49 — Lowest Fee in India | ChallanSetu';
const DESCRIPTION =
  'Pay your traffic challan online at a flat ₹49 convenience fee — among the lowest in India. Enter your vehicle number to check all pending e-challans across Delhi NCR and India, then settle legally and hassle-free, no court visit required.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/pay-challan-online' },
  keywords: [
    'cheapest way to pay challan',
    'lowest challan fee india',
    'cheapest challan payment platform',
    'pay challan online',
    'online challan payment',
    'pay traffic challan online',
    'e-challan payment',
    'pay e-challan online',
    'traffic challan payment online',
    'check and pay challan',
    'pay vehicle challan online',
    'pay challan online india',
    'echallan payment online',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'ChallanSetu',
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/pay-challan-online`,
  },
};

const STEPS = [
  { title: 'Enter your vehicle number', text: 'Type your registration number to instantly pull every pending challan linked to your vehicle.' },
  { title: 'Review your pending challans', text: 'See each offence, the fine amount, and the date — all in one place, nothing hidden.' },
  { title: 'Pay securely online', text: 'Complete your challan payment online via a secure Razorpay checkout. No queues, no RTO visit.' },
  { title: 'Get confirmation & invoice', text: 'Receive instant confirmation and a downloadable tax invoice for your records.' },
];

const WHY = [
  { icon: Clock, title: 'Minutes, not hours', text: 'Skip the government portal maze — check and pay in one simple flow.' },
  { icon: ShieldCheck, title: 'Secure payments', text: 'Payments are processed over a 256-bit encrypted, PCI-compliant gateway.' },
  { icon: FileText, title: 'Clear pricing & invoice', text: 'Full cost breakdown up front, plus a downloadable GST invoice for every payment.' },
];

const FAQS = [
  {
    q: 'How do I pay my traffic challan online?',
    a: 'Enter your vehicle registration number on ChallanSetu to see all pending challans linked to it. Review the offences and amounts, then complete your payment online through our secure checkout. You get instant confirmation and a downloadable invoice — no RTO or court visit required.',
  },
  {
    q: 'Can I pay an e-challan online for any state in India?',
    a: 'Yes. ChallanSetu lets you check pending e-challans for vehicles registered across India, and covers settlement support in Delhi, Noida, Gurgaon, Ghaziabad, and Faridabad. Enter your vehicle number to see what applies to you.',
  },
  {
    q: 'Is it safe to pay my challan online through ChallanSetu?',
    a: 'Yes. Payments are handled by Razorpay over a secure, encrypted, PCI-DSS-compliant gateway. We never ask for your UPI PIN or card OTP over call or chat, and you receive a tax invoice for every payment.',
  },
  {
    q: 'What happens after I pay my challan?',
    a: 'You receive an instant on-screen confirmation with a payment ID and a downloadable invoice. If any challan needs an additional step (such as an OTP from the authority), our team contacts you on your registered mobile number to complete it.',
  },
  {
    q: 'What if I do not pay my traffic challan?',
    a: 'Unpaid challans can block your vehicle registration renewal, lead to detention at checkpoints, higher fines over time, and court summons for serious violations. It is best to check and clear pending challans promptly.',
  },
];

const POPULAR = [
  { name: 'Delhi', href: '/delhi/challan-settlement' },
  { name: 'Noida', href: '/noida/challan-settlement' },
  { name: 'Gurgaon', href: '/gurgaon/challan-settlement' },
  { name: 'Ghaziabad', href: '/ghaziabad/challan-settlement' },
  { name: 'Faridabad', href: '/faridabad/challan-settlement' },
];

export default function PayChallanOnlinePage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'Pay Challan Online', url: '/pay-challan-online' }])} />
      <JsonLd data={webPageSchema({ title: TITLE, description: DESCRIPTION, url: '/pay-challan-online' })} />
      <JsonLd
        data={serviceSchema({
          name: 'Online Traffic Challan Payment',
          description:
            'Check and pay pending traffic challans online across Delhi NCR and India, with secure payments and legal settlement support.',
          url: '/pay-challan-online',
        })}
      />
      <JsonLd
        data={howToSchema({
          name: 'How to pay a traffic challan online',
          description: 'Check and pay your traffic challan online in four steps.',
          steps: STEPS.map((s) => ({ name: s.title, text: s.text })),
        })}
      />
      <JsonLd data={faqSchema(FAQS)} />

      <Navbar />
      <main className="flex-1 bg-surface-50">
        {/* Hero */}
        <section
          className="relative overflow-hidden text-white py-14 sm:py-18"
          style={{ background: 'linear-gradient(145deg, #1c1c24 0%, #252530 50%, #1a1a22 100%)' }}
        >
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-yellow-400/10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4" />
          <div className="container-app relative max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold mb-3" style={{ color: '#f5c842' }}>
              Pay Your Traffic Challan Online
            </h1>
            <p className="text-white/70 text-base sm:text-lg mb-6">
              Enter your vehicle number to check every pending e-challan linked to it, then pay securely online — no RTO queue, no court visit.
            </p>
            <HeroForm source="homepage" formId="pay-challan-hero" buttonLabel="Check & Pay Challan" />
          </div>
        </section>

        {/* How to pay */}
        <section className="py-10">
          <div className="container-app max-w-3xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">How to pay a challan online</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
              {STEPS.map((s, i) => (
                <div key={s.title} className="flex items-start gap-4">
                  <span className="text-3xl font-black leading-none shrink-0" style={{ color: '#f5c842' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="pt-1">
                    <h3 className="font-bold text-gray-900">{s.title}</h3>
                    <p className="text-sm text-gray-500 mt-1 leading-relaxed">{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why */}
        <section className="py-10 bg-white">
          <div className="container-app max-w-4xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Why pay your challan through ChallanSetu</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {WHY.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-gray-200/70 p-5">
                  <Icon className="w-6 h-6 text-amber-500 mb-3" />
                  <h3 className="font-bold text-gray-900">{title}</h3>
                  <p className="text-sm text-gray-500 mt-1 leading-relaxed">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Popular cities */}
        <section className="py-10">
          <div className="container-app max-w-3xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Pay your challan by city</h2>
            <div className="flex flex-wrap gap-3">
              {POPULAR.map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:border-amber-400 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-500" /> {c.name}
                </Link>
              ))}
              <Link
                href="/e-challan"
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:border-amber-400 transition-colors"
              >
                Check by state →
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-10 bg-white">
          <div className="container-app max-w-3xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Frequently asked questions</h2>
            <div className="space-y-3">
              {FAQS.map((faq) => (
                <details key={faq.q} className="group rounded-xl border border-gray-200/70 overflow-hidden">
                  <summary className="flex items-center justify-between cursor-pointer px-5 py-4 text-sm font-semibold text-gray-900 hover:bg-gray-50 transition-colors list-none">
                    <span>{faq.q}</span>
                    <span className="ml-4 text-gray-400 flex-shrink-0 group-open:rotate-45 transition-transform duration-200 text-xl leading-none">+</span>
                  </summary>
                  <p className="px-5 pb-4 text-sm text-gray-600 leading-relaxed">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
