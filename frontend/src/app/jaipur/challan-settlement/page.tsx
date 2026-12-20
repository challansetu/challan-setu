import type { Metadata } from 'next';
import { CityPageTemplate } from '@/components/CityPageTemplate';
import cityPagesData from '@/data/city-pages.json';
import { SITE_URL } from '@/lib/site-url';

const city = cityPagesData.cities.find((c) => c.id === 'jaipur')!;

export const metadata: Metadata = {
  title: { absolute: city.metaTitle },
  description: city.metaDescription,
  alternates: { canonical: `${SITE_URL}/jaipur/challan-settlement` },
  openGraph: {
    title: city.metaTitle,
    description: city.metaDescription,
    url: '/jaipur/challan-settlement',
    siteName: 'ChallanSetu',
    locale: 'en_IN',
    type: 'website',
  },
  robots: { index: true, follow: true },
  keywords: city.localKeywords,
};

export default function UjaipurChallanSettlement() {
  return <CityPageTemplate city={city} />;
}
