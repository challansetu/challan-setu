import type { Metadata } from 'next';
import { CityPageTemplate } from '@/components/CityPageTemplate';
import cityPagesData from '@/data/city-pages.json';
import { SITE_URL } from '@/lib/site-url';

const city = cityPagesData.cities.find((c) => c.id === 'ahmedabad')!;

export const metadata: Metadata = {
  title: { absolute: city.metaTitle },
  description: city.metaDescription,
  alternates: { canonical: `${SITE_URL}/ahmedabad/challan-settlement` },
  openGraph: {
    title: city.metaTitle,
    description: city.metaDescription,
    url: '/ahmedabad/challan-settlement',
    siteName: 'ChallanSetu',
    locale: 'en_IN',
    type: 'website',
  },
  robots: { index: true, follow: true },
  keywords: city.localKeywords,
};

export default function UahmedabadChallanSettlement() {
  return <CityPageTemplate city={city} />;
}
