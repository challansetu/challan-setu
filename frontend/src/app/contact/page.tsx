import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { JsonLd, breadcrumbSchema, webPageSchema } from '@/components/seo/JsonLd';
import { MessageCircle, Phone, Mail, Clock, MapPin, ArrowRight } from 'lucide-react';
import { SUPPORT_PHONE, SUPPORT_PHONE_RAW, SUPPORT_EMAIL } from '@/lib/invoice';
import siteData from '@/data/site.json';

export const metadata: Metadata = {
  title: { absolute: 'Contact ChallanSetu – Challan Help & Support' },
  description:
    'Contact ChallanSetu for help with checking, paying or settling your traffic challan. Reach us on WhatsApp, phone or email, Mon–Sat 9am–6pm IST. We respond within 4 business hours.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact ChallanSetu – Challan Help & Support',
    description:
      'Get in touch with ChallanSetu for challan check, payment and legal settlement support across Delhi NCR and India. WhatsApp, phone and email support.',
  },
};

const CONTACT_METHODS = [
  {
    icon: MessageCircle,
    label: 'WhatsApp',
    value: SUPPORT_PHONE,
    href: `https://wa.me/${SUPPORT_PHONE_RAW}`,
    note: 'Fastest way to reach us',
  },
  {
    icon: Phone,
    label: 'Call us',
    value: SUPPORT_PHONE,
    href: `tel:+${SUPPORT_PHONE_RAW}`,
    note: siteData.contact.supportHours,
  },
  {
    icon: Mail,
    label: 'Email',
    value: SUPPORT_EMAIL,
    href: `mailto:${SUPPORT_EMAIL}`,
    note: siteData.contact.responseTime,
  },
];

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Contact', url: '/contact' },
        ])}
      />
      <JsonLd
        data={webPageSchema({
          title: 'Contact ChallanSetu',
          description: 'Reach ChallanSetu for challan check, payment and settlement support.',
          url: '/contact',
        })}
      />

      <Navbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden text-white py-14 sm:py-16" style={{ background: 'linear-gradient(145deg, #1c1c24 0%, #252530 50%, #1a1a22 100%)' }}>
          <div className="container-app max-w-3xl">
            <nav aria-label="Breadcrumb" className="mb-5">
              <ol className="flex items-center gap-1.5 text-xs text-white/50">
                <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
                <li aria-hidden="true">/</li>
                <li className="text-white/80" aria-current="page">Contact</li>
              </ol>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-black mb-3">Contact ChallanSetu</h1>
            <p className="text-white/70 max-w-xl">
              Questions about a challan, a payment, or a settlement? Our team is here to help. Reach us on WhatsApp, phone or email and we will get back to you quickly.
            </p>
          </div>
        </section>

        {/* Contact methods */}
        <section className="py-10 bg-white" aria-labelledby="reach-us">
          <div className="container-app max-w-3xl">
            <h2 id="reach-us" className="text-2xl font-bold text-gray-900 mb-6">How to reach us</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {CONTACT_METHODS.map((m) => (
                <a
                  key={m.label}
                  href={m.href}
                  target={m.href.startsWith('http') ? '_blank' : undefined}
                  rel={m.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="p-5 rounded-2xl border border-gray-200 hover:border-amber-400 hover:shadow-md transition-all"
                >
                  <m.icon className="h-6 w-6 text-amber-500 mb-3" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{m.label}</p>
                  <p className="font-bold text-gray-900 mt-0.5 break-words">{m.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{m.note}</p>
                </a>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4">
                <Clock className="h-5 w-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-gray-900">Support hours</p>
                  <p className="text-sm text-gray-500">{siteData.contact.supportHours}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4">
                <MapPin className="h-5 w-5 text-gray-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-gray-900">Service area</p>
                  <p className="text-sm text-gray-500">Delhi NCR and across India (online)</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Self-serve */}
        <section className="py-10 bg-gray-50" aria-labelledby="self-serve">
          <div className="container-app max-w-3xl">
            <h2 id="self-serve" className="text-2xl font-bold text-gray-900 mb-4">Prefer to sort it yourself?</h2>
            <p className="text-gray-600 mb-6">
              You can check your pending challans for free in seconds, or read our guides for quick answers.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/" className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5c842] px-5 py-3 text-sm font-bold text-[#1c1c24] hover:bg-amber-300 transition-colors">
                Check my challan <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/faq" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:border-amber-300 transition-colors">
                Read the FAQ
              </Link>
              <Link href="/how-it-works" className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:border-amber-300 transition-colors">
                How it works
              </Link>
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </>
  );
}
