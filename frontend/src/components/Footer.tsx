import Link from 'next/link';
import { ShieldCheck, Mail, Clock } from 'lucide-react';
import { Logo } from '@/components/Logo';
import siteData from '@/data/site.json';

const FOOTER_LINKS = {
  services: [
    { label: 'Pay Challan Online', href: '/pay-challan-online' },
    { label: 'Check E-Challan by State', href: '/e-challan' },
    { label: 'Challan Settlement', href: '/challan-settlement' },
    { label: 'Traffic Fines List', href: '/traffic-fines' },
    { label: 'How It Works', href: '/how-it-works' },
  ],
  cities: [
    { label: 'Delhi', href: '/delhi/challan-settlement' },
    { label: 'Noida', href: '/noida/challan-settlement' },
    { label: 'Gurgaon', href: '/gurgaon/challan-settlement' },
    { label: 'Ghaziabad', href: '/ghaziabad/challan-settlement' },
    { label: 'Faridabad', href: '/faridabad/challan-settlement' },
    { label: 'All Cities', href: '/cities' },
  ],
  insurance: [
    { label: 'Motor Insurance', href: '/motor-insurance' },
    { label: 'Car Insurance', href: '/car-insurance' },
    { label: 'Bike Insurance', href: '/bike-insurance' },
    { label: 'Commercial Vehicle', href: '/commercial-vehicle-insurance' },
  ],
  resources: [
    { label: 'Blog & Guides', href: '/blog' },
    { label: 'Drink & Drive', href: '/drink-and-drive' },
    { label: 'Recover Stolen Vehicle', href: '/recover-stolen-vehicle' },
    { label: 'Service Area', href: '/service-area' },
    { label: 'FAQ', href: '/faq' },
    { label: 'About Us', href: '/about' },
    { label: 'Contact Us', href: '/contact' },
  ],
  legal: [
    { label: 'Privacy Policy', href: '/privacy-policy' },
    { label: 'Terms of Service', href: '/terms-of-service' },
    { label: 'Refund Policy', href: '/refund-policy' },
  ],
};

export function Footer() {
  return (
    <footer className="bg-gray-950 text-gray-400">
      {/* Main footer */}
      <div className="container-app py-12 sm:py-16">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 lg:gap-10">
          {/* Brand column */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-2">
            <Link href="/" className="flex items-center mb-4 w-fit">
              <Logo scheme="light" height={42} />
            </Link>
            <p className="text-sm text-gray-500 leading-relaxed mb-5 max-w-xs">
              India's simplest platform to get challan assistance and settlement support online. Serving Delhi, Noida, Gurgaon, Ghaziabad, and Faridabad.
            </p>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Mail className="w-3.5 h-3.5 text-gray-600 flex-shrink-0" />
                <a href={`mailto:${siteData.contact.email}`} className="hover:text-gray-300 transition-colors">
                  {siteData.contact.email}
                </a>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Clock className="w-3.5 h-3.5 text-gray-600 flex-shrink-0" />
                <span>{siteData.contact.supportHours}</span>
              </div>
            </div>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-white text-sm font-semibold mb-4 tracking-wide uppercase text-xs">Services</h3>
            <ul className="space-y-2.5">
              {FOOTER_LINKS.services.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-500 hover:text-gray-200 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Cities */}
          <div>
            <h3 className="text-white text-sm font-semibold mb-4 tracking-wide uppercase text-xs">Cities</h3>
            <ul className="space-y-2.5">
              {FOOTER_LINKS.cities.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-500 hover:text-gray-200 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Insurance */}
          <div>
            <h3 className="text-white text-sm font-semibold mb-4 tracking-wide uppercase text-xs">Insurance</h3>
            <ul className="space-y-2.5">
              {FOOTER_LINKS.insurance.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-500 hover:text-gray-200 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-white text-sm font-semibold mb-4 tracking-wide uppercase text-xs">Resources</h3>
            <ul className="space-y-2.5">
              {FOOTER_LINKS.resources.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-gray-500 hover:text-gray-200 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-800/60">
        <div className="container-app py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-2">
            <p className="text-xs text-gray-600">
              &copy; {new Date().getFullYear()} {siteData.footer.copyright}. All rights reserved.
            </p>
            <nav className="flex items-center gap-4">
              {FOOTER_LINKS.legal.map((link) => (
                <Link key={link.href} href={link.href} className="text-xs text-gray-600 hover:text-gray-400 transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-1.5 text-xs text-gray-600">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>256-bit SSL Encrypted</span>
            </div>
            <div className="text-xs text-gray-600">
              Powered by <span className="text-gray-500 font-medium">Razorpay</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
