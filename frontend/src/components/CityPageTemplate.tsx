// Server component (no client hooks) — the interactive bits live in child islands
// (HeroForm, Navbar). Keeping this server-rendered ships far less JS on the five
// high-value /{city}/challan-settlement pages and improves LCP/TTI.
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { HeroForm } from '@/components/HeroForm';
import { JsonLd, breadcrumbSchema, serviceSchema, webPageSchema, faqSchema } from '@/components/seo/JsonLd';

interface CityPageData {
  id: string;
  name: string;
  slug: string;
  state: string;
  searchVolume: number;
  competition: string;
  description: string;
  metaTitle: string;
  metaDescription: string;
  localContext: string;
  courts: Array<{ name: string; location: string; type: string }>;
  commonProblems: string[];
  caseStudies: Array<{ title: string; story: string }>;
  faqs: Array<{ q: string; a: string }>;
  localKeywords: string[];
  phone: string;
  serviceArea: string;
}

// City cluster — used to interlink each city page with its state e-challan page,
// its drink-and-drive page, and other city pages (completes the cluster).
const ALL_CITIES = [
  { slug: 'delhi', name: 'Delhi' },
  { slug: 'gurgaon', name: 'Gurgaon' },
  { slug: 'noida', name: 'Noida' },
  { slug: 'ghaziabad', name: 'Ghaziabad' },
  { slug: 'faridabad', name: 'Faridabad' },
  { slug: 'mumbai', name: 'Mumbai' },
  { slug: 'pune', name: 'Pune' },
  { slug: 'bangalore', name: 'Bangalore' },
  { slug: 'hyderabad', name: 'Hyderabad' },
  { slug: 'chennai', name: 'Chennai' },
  { slug: 'kolkata', name: 'Kolkata' },
  { slug: 'ahmedabad', name: 'Ahmedabad' },
  { slug: 'jaipur', name: 'Jaipur' },
  { slug: 'surat', name: 'Surat' },
  { slug: 'lucknow', name: 'Lucknow' },
];
const CITY_STATE: Record<string, { slug: string; name: string }> = {
  delhi: { slug: 'delhi', name: 'Delhi' },
  gurgaon: { slug: 'haryana', name: 'Haryana' },
  noida: { slug: 'uttar-pradesh', name: 'Uttar Pradesh' },
  ghaziabad: { slug: 'uttar-pradesh', name: 'Uttar Pradesh' },
  faridabad: { slug: 'haryana', name: 'Haryana' },
  mumbai: { slug: 'maharashtra', name: 'Maharashtra' },
  pune: { slug: 'maharashtra', name: 'Maharashtra' },
  bangalore: { slug: 'karnataka', name: 'Karnataka' },
  hyderabad: { slug: 'telangana', name: 'Telangana' },
  chennai: { slug: 'tamil-nadu', name: 'Tamil Nadu' },
  kolkata: { slug: 'west-bengal', name: 'West Bengal' },
  ahmedabad: { slug: 'gujarat', name: 'Gujarat' },
  jaipur: { slug: 'rajasthan', name: 'Rajasthan' },
  surat: { slug: 'gujarat', name: 'Gujarat' },
  lucknow: { slug: 'uttar-pradesh', name: 'Uttar Pradesh' },
};

export function CityPageTemplate({ city }: { city: CityPageData }) {
  const PAGE_URL = `/${city.slug}/challan-settlement`;
  const stateLink = CITY_STATE[city.slug];
  const siblings = ALL_CITIES.filter((c) => c.slug !== city.slug);

  return (
    <>
      {/* Schema Markup */}
      <JsonLd data={faqSchema(city.faqs.map(faq => ({ q: faq.q, a: faq.a })))} />
      <JsonLd data={serviceSchema({
        name: `Challan Settlement Support in ${city.name}`,
        description: city.description,
        url: PAGE_URL,
      })} />
      <JsonLd data={breadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/challan-settlement' },
        { name: city.name, url: PAGE_URL }
      ])} />
      <JsonLd data={webPageSchema({
        title: city.metaTitle,
        description: city.metaDescription,
        url: PAGE_URL,
      })} />

      <Navbar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden text-white py-16 lg:py-20" style={{ background: 'linear-gradient(145deg, #1c1c24 0%, #252530 50%, #1a1a22 100%)' }}>
          <div className="absolute inset-0 pattern-dots opacity-10" />
          <div className="absolute top-0 right-0 w-[250px] sm:w-[500px] h-[250px] sm:h-[500px] bg-yellow-400/10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4" />

          <div className="container-app relative">
            <div className="flex flex-col items-center text-center gap-6">
              <div className="max-w-2xl">
                <p className="text-amber-400 font-semibold mb-2">{city.name} Challan Support</p>
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-black leading-[1.2] mb-4" style={{ color: '#f5c842' }}>
                  Traffic Challan Settlement in {city.name}
                </h1>
                <p className="text-lg text-gray-300 max-w-xl mx-auto">
                  Enter your vehicle number below — we'll check your challan and contact you with settlement options.
                </p>
              </div>
              {/* Same lead capture form as homepage */}
              <div className="w-full max-w-xl">
                <HeroForm
                  source="city_page"
                  city={city.name}
                  formId={`city-lead-form-${city.slug}`}
                  showCalculatorLink={false}
                  buttonLabel="Check My Challan"
                />
              </div>
            </div>
          </div>
        </section>

        {/* White Content Sheet */}
        <div className="relative z-10 bg-white rounded-t-3xl -mt-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="container-app max-w-5xl pt-6 pb-2">
            <ol className="flex items-center gap-1.5 text-xs text-gray-500">
              <li>
                <Link href="/" className="hover:text-gray-700 transition-colors">Home</Link>
              </li>
              <li aria-hidden="true" className="text-gray-300">/</li>
              <li>
                <Link href="/challan-settlement" className="hover:text-gray-700 transition-colors">Challan Settlement</Link>
              </li>
              <li aria-hidden="true" className="text-gray-300">/</li>
              <li className="font-medium text-gray-700" aria-current="page">{city.name}</li>
            </ol>
          </nav>

          {/* Local Context Section */}
          <section className="pt-8 pb-8 bg-white" aria-labelledby="local-context">
            <div className="container-app max-w-3xl">
              <h2 id="local-context" className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
                About Traffic Challans & Lok Adalat in {city.name}
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed">
                {city.localContext}
              </p>
              <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded">
                <p className="text-sm text-gray-700">
                  <strong>Service Area:</strong> {city.serviceArea}
                </p>
              </div>
            </div>
          </section>

          {/* Common Problems Section */}
          <section className="py-8 bg-gray-50" aria-labelledby="problems">
            <div className="container-app max-w-3xl">
              <h2 id="problems" className="text-2xl font-bold text-gray-900 mb-6">
                Common Challan Issues in {city.name}
              </h2>
              <ul className="space-y-3">
                {city.commonProblems.map((problem, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-amber-500 font-bold flex-shrink-0">•</span>
                    <span className="text-gray-700">{problem}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Local Courts Section */}
          <section className="py-8 bg-white" aria-labelledby="courts">
            <div className="container-app max-w-3xl">
              <h2 id="courts" className="text-2xl font-bold text-gray-900 mb-6">
                {city.name} Courts & Challan Settlement
              </h2>
              <div className="space-y-4">
                {city.courts.map((court, i) => (
                  <div key={i} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <h3 className="font-bold text-gray-900 mb-2">{court.name}</h3>
                    <p className="text-sm text-gray-600">
                      <strong>Location:</strong> {court.location}
                    </p>
                    <p className="text-sm text-gray-600">
                      <strong>Type:</strong> {court.type}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* How We Help Section */}
          <section className="py-8 bg-gray-50" aria-labelledby="process">
            <div className="container-app max-w-3xl">
              <h2 id="process" className="text-2xl font-bold text-gray-900 mb-6">
                How ChallanSetu Helps in {city.name}
              </h2>
              <div className="space-y-6">
                {[
                  { step: '01', title: 'Share Your Details', desc: 'Vehicle number, challan details, and which court in ' + city.name },
                  { step: '02', title: 'Case Review', desc: 'We check your case status and eligibility for ' + city.name + ' Lok Adalat' },
                  { step: '03', title: 'Explain Options', desc: 'Lok Adalat (fastest), court compromise, or legal defense' },
                  { step: '04', title: 'File & Support', desc: 'File with appropriate ' + city.name + ' court with full support' },
                  { step: '05', title: 'Resolution', desc: 'Case settled with court confirmation' },
                ].map((item) => (
                  <div key={item.step} className="flex gap-4">
                    <span className="text-3xl font-black text-amber-500 flex-shrink-0">{item.step}</span>
                    <div>
                      <h3 className="font-bold text-gray-900 mb-1">{item.title}</h3>
                      <p className="text-gray-600 text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Case Studies Section */}
          {city.caseStudies.length > 0 && (
            <section className="py-8 bg-white" aria-labelledby="cases">
              <div className="container-app max-w-3xl">
                <h2 id="cases" className="text-2xl font-bold text-gray-900 mb-6">
                  Success Stories from {city.name}
                </h2>
                <div className="space-y-4">
                  {city.caseStudies.map((study, i) => (
                    <div key={i} className="p-4 bg-green-50 border-l-4 border-green-500 rounded">
                      <h3 className="font-bold text-gray-900 mb-2">✓ {study.title}</h3>
                      <p className="text-sm text-gray-700">{study.story}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* FAQ Section */}
          <section className="py-8 bg-gray-50" aria-labelledby="faqs">
            <div className="container-app max-w-3xl">
              <h2 id="faqs" className="text-2xl font-bold text-gray-900 mb-6">
                Frequently Asked Questions - {city.name}
              </h2>
              <div className="space-y-3">
                {city.faqs.map((faq, i) => (
                  <details key={i} className="group border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                    <summary className="px-4 py-3 cursor-pointer font-bold text-gray-900 flex items-center justify-between bg-white group-open:bg-amber-50">
                      <span className="text-sm">{faq.q}</span>
                      <span className="text-amber-500 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div className="px-4 py-3 text-sm text-gray-600 bg-white border-t border-gray-100">
                      {faq.a}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* Bottom CTA Section */}
          <section className="py-12 text-white relative overflow-hidden" style={{ background: 'linear-gradient(145deg, #1c1c24 0%, #252530 50%, #1a1a22 100%)' }}>
            <div className="absolute inset-0 pattern-dots opacity-10" />
            <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-yellow-400/10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4" />
            <div className="container-app relative text-center">
              <h2 className="text-2xl sm:text-3xl font-bold mb-3">
                Ready to Settle Your {city.name} Challan?
              </h2>
              <p className="text-white/60 mb-8 max-w-lg mx-auto">
                Enter your vehicle number — we'll contact you directly with the best settlement option.
              </p>
              {/* Same lead form as homepage */}
              <div className="max-w-xl mx-auto">
                <HeroForm
                  source="city_page"
                  city={city.name}
                  formId={`city-lead-form-bottom-${city.slug}`}
                  showCalculatorLink={false}
                  buttonLabel="Get Settlement Options"
                />
              </div>
            </div>
          </section>

          {/* Internal Links / Related Services */}
          <section className="py-8 bg-white" aria-labelledby="related">
            <div className="container-app max-w-3xl">
              <h3 id="related" className="text-lg font-bold text-gray-900 mb-6">Related Services & Resources</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {stateLink && (
                  <Link href={`/e-challan/${stateLink.slug}`} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <h4 className="font-bold text-gray-900">{stateLink.name} E-Challan Check</h4>
                    <p className="text-sm text-gray-600 mt-1">Check pending e-challans across {stateLink.name}</p>
                  </Link>
                )}
                <Link href={`/drink-and-drive/${city.slug}`} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                  <h4 className="font-bold text-gray-900">Drink & Drive in {city.name}</h4>
                  <p className="text-sm text-gray-600 mt-1">Section 185 settlement help in {city.name}</p>
                </Link>
                <Link href="/challan-settlement" className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                  <h4 className="font-bold text-gray-900">Challan Settlement Overview</h4>
                  <p className="text-sm text-gray-600 mt-1">Learn about settlement options and process</p>
                </Link>
                <Link href="/blog/how-to-pay-traffic-challan-online" className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                  <h4 className="font-bold text-gray-900">How to Pay a Challan Online</h4>
                  <p className="text-sm text-gray-600 mt-1">Step-by-step guide for every state portal</p>
                </Link>
              </div>

              {/* Nearby cities — strengthens the NCR sub-cluster */}
              <h3 className="text-lg font-bold text-gray-900 mt-8 mb-3">Challan Settlement in Other Cities</h3>
              <div className="flex flex-wrap gap-2">
                {siblings.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/${c.slug}/challan-settlement`}
                    className="inline-flex items-center rounded-full border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:border-amber-400 hover:text-gray-900 transition-colors"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <Footer />
        </div>
      </main>
    </>
  );
}
