import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { HeroForm } from '@/components/HeroForm';
import { JsonLd, breadcrumbSchema, webPageSchema, faqSchema } from '@/components/seo/JsonLd';
import { SITE_URL } from '@/lib/site-url';
import { TRAFFIC_FINES } from '@/data/traffic-fines';

const TITLE = 'Traffic Fines in India 2026 — Full Challan Amount List | ChallanSetu';
const DESCRIPTION =
  'Updated list of traffic challan fines in India under the Motor Vehicles Act 2019 — helmet, seat belt, over-speeding, red light, drunk driving, no PUC and more. Check your own pending challans for free.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/traffic-fines' },
  keywords: [
    'traffic fines india',
    'traffic challan amount list',
    'motor vehicle act 2019 fines',
    'traffic fine list',
    'helmet fine amount',
    'no seat belt fine',
    'over speeding fine india',
    'red light jump fine',
    'drunk driving fine india',
    'no puc fine',
    'rto fine list',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'ChallanSetu',
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/traffic-fines`,
  },
};

const FAQS = [
  {
    q: 'What is the fine for not wearing a helmet in India?',
    a: 'Under Section 194D of the Motor Vehicles Act 2019, riding without a helmet attracts a ₹1,000 fine and a possible 3-month suspension of your driving licence.',
  },
  {
    q: 'What is the fine for over-speeding?',
    a: 'Over-speeding is penalised under Section 183: ₹1,000 for light motor vehicles and ₹2,000 for medium or heavy vehicles. Repeat offences can attract higher penalties and licence action.',
  },
  {
    q: 'What is the penalty for drunk driving?',
    a: 'Under Section 185, drunk driving attracts a ₹10,000 fine and/or up to 6 months imprisonment for a first offence, rising to ₹15,000 and/or up to 2 years for a repeat offence.',
  },
  {
    q: 'Are traffic fine amounts the same in every state?',
    a: 'The Motor Vehicles (Amendment) Act 2019 sets the central amounts, but states can notify their own figures — usually equal to or higher than the central amount. Always check the fine shown against your specific challan.',
  },
  {
    q: 'How do I check and pay my own pending traffic challans?',
    a: 'Enter your vehicle number on ChallanSetu to instantly see every pending challan linked to it, with the exact offence and amount, then pay or settle it online — no RTO visit required.',
  },
];

export default function TrafficFinesPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'Traffic Fines', url: '/traffic-fines' }])} />
      <JsonLd data={webPageSchema({ title: TITLE, description: DESCRIPTION, url: '/traffic-fines' })} />
      <JsonLd data={faqSchema(FAQS)} />

      <Navbar />
      <main className="flex-1 bg-surface-50">
        <section
          className="relative overflow-hidden text-white py-14 sm:py-18"
          style={{ background: 'linear-gradient(145deg, #1c1c24 0%, #252530 50%, #1a1a22 100%)' }}
        >
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-yellow-400/10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4" />
          <div className="container-app relative max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold mb-3" style={{ color: '#f5c842' }}>
              Traffic Fines in India (2026)
            </h1>
            <p className="text-white/70 text-base sm:text-lg mb-6">
              The current challan amounts for common traffic offences under the Motor Vehicles Act 2019. Already have a challan? Check and pay yours in minutes.
            </p>
            <HeroForm source="homepage" formId="traffic-fines-hero" buttonLabel="Check My Challan" />
          </div>
        </section>

        <section className="py-10">
          <div className="container-app max-w-4xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-5">Traffic challan fine list</h2>
            <div className="overflow-x-auto rounded-2xl border border-gray-200/70 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-gray-900 text-white">
                    <th className="px-4 py-3 font-semibold">Offence</th>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">MV Act</th>
                    <th className="px-4 py-3 font-semibold">Fine</th>
                  </tr>
                </thead>
                <tbody>
                  {TRAFFIC_FINES.map((f, i) => (
                    <tr key={f.offence} className={i % 2 ? 'bg-gray-50/60' : 'bg-white'}>
                      <td className="px-4 py-3 align-top">
                        <span className="font-semibold text-gray-900">{f.offence}</span>
                        {f.notes && <span className="block text-xs text-gray-500 mt-0.5">{f.notes}</span>}
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap text-gray-500">{f.section}</td>
                      <td className="px-4 py-3 align-top font-bold text-gray-900">{f.fine}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400 mt-3">
              Amounts are central Motor Vehicles (Amendment) Act 2019 figures. Some states notify their own (usually equal or higher) amounts — always check the figure on your actual challan.
            </p>
            <div className="mt-6">
              <Link href="/pay-challan-online" className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5c842] px-5 py-3 text-sm font-bold text-[#1c1c24]">
                Check &amp; pay your challan online →
              </Link>
            </div>
          </div>
        </section>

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
