import type { Metadata } from 'next';
import { CityPageTemplate } from '@/components/CityPageTemplate';
import cityPagesData from '@/data/city-pages.json';
import { SITE_URL } from '@/lib/site-url';

const city = cityPagesData.cities.find((c) => c.id === 'chennai')!;

export const metadata: Metadata = {
  title: { absolute: city.metaTitle },
  description: city.metaDescription,
  alternates: { canonical: `${SITE_URL}/chennai/challan-settlement` },
  openGraph: {
    title: city.metaTitle,
    description: city.metaDescription,
    url: '/chennai/challan-settlement',
    siteName: 'ChallanSetu',
    locale: 'en_IN',
    type: 'website',
  },
  robots: { index: true, follow: true },
  keywords: city.localKeywords,
};

export default function UchennaiChallanSettlement() {
  return <CityPageTemplate city={city} />;
}
