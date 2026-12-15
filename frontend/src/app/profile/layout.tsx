import type { Metadata } from 'next';

// User profile is private/transactional — keep it out of search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
