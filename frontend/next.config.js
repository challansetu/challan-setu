/** @type {import('next').NextConfig} */
const isProduction = process.env.NODE_ENV === 'production';

const nextConfig = {
  // Keep dev and production artifacts separate so `next build` never corrupts
  // the running `next dev` asset graph.
  distDir: isProduction ? '.next' : '.next-dev',
  output: isProduction ? 'standalone' : undefined,

  // Strict mode helps catch bugs early
  reactStrictMode: true,

  // Enable SWC minification for faster builds
  swcMinify: true,

  experimental: {
    // Ensures named imports from icon/component libraries are properly tree-shaken
    // even when the package uses a barrel-file pattern internally.
    optimizePackageImports: ['lucide-react'],
  },

  // Optimize images
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },

  // Redirect non-www → www to avoid duplicate content indexing
  async redirects() {
    const wwwRedirect = isProduction
      ? [
          {
            source: '/:path*',
            has: [{ type: 'host', value: 'challansetu.com' }],
            destination: 'https://www.challansetu.com/:path*',
            permanent: true,
          },
        ]
      : [];

    // Consolidate the two competing URL patterns that both target "challan
    // settlement in {NCR city}" (keyword cannibalization). /{city}/challan-settlement
    // is the canonical, richer page (linked from the homepage); the legacy
    // /pay-vehicle-challan-in-{city} pages 301 into it so any existing rankings
    // or backlinks transfer instead of being split across two URLs.
    const cityConsolidationRedirects = [
      { source: '/pay-vehicle-challan-in-delhi', destination: '/delhi/challan-settlement', permanent: true },
      { source: '/pay-vehicle-challan-in-gurgaon', destination: '/gurgaon/challan-settlement', permanent: true },
      { source: '/pay-vehicle-challan-in-noida', destination: '/noida/challan-settlement', permanent: true },
      { source: '/pay-vehicle-challan-in-ghaziabad', destination: '/ghaziabad/challan-settlement', permanent: true },
      { source: '/pay-vehicle-challan-in-faridabad', destination: '/faridabad/challan-settlement', permanent: true },
      // Chandigarh has no /chandigarh/challan-settlement route (it lives at the pretty
      // URL below), but Google crawled that pattern and 404s. Redirect it to the real page.
      { source: '/chandigarh/challan-settlement', destination: '/pay-vehicle-challan-in-chandigarh', permanent: true },
      // These metros have no city challan page (only drink-and-drive), so the
      // /pay-vehicle-challan-in-:city rewrite lands on a 404. Redirect the known
      // ones to the main pay-challan page until dedicated city pages exist.
      { source: '/pay-vehicle-challan-in-hyderabad', destination: '/pay-challan-online', permanent: true },
      { source: '/pay-vehicle-challan-in-pune', destination: '/pay-challan-online', permanent: true },
      { source: '/pay-vehicle-challan-in-bangalore', destination: '/pay-challan-online', permanent: true },
      { source: '/pay-vehicle-challan-in-mumbai', destination: '/pay-challan-online', permanent: true },
      // Legacy /city-pages/{ncr} URLs 404 (only chandigarh is generated) yet some
      // were indexed and even ranked (cannibalising /{city}/challan-settlement).
      // Consolidate them onto the canonical city page. NOTE: do NOT redirect
      // /city-pages/chandigarh — that is the live rewrite target.
      { source: '/city-pages/delhi', destination: '/delhi/challan-settlement', permanent: true },
      { source: '/city-pages/gurgaon', destination: '/gurgaon/challan-settlement', permanent: true },
      { source: '/city-pages/noida', destination: '/noida/challan-settlement', permanent: true },
      { source: '/city-pages/ghaziabad', destination: '/ghaziabad/challan-settlement', permanent: true },
      { source: '/city-pages/faridabad', destination: '/faridabad/challan-settlement', permanent: true },
    ];

    return [...wwwRedirect, ...cityConsolidationRedirects];
  },

  // Rewrites for API proxying (optional; frontend can also call backend directly)
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    return {
      beforeFiles: [
        {
          source: '/pay-vehicle-challan-in-:city',
          destination: '/city-pages/:city',
        },
      ],
      afterFiles: [
        {
          source: '/api/:path*',
          destination: `${apiUrl}/api/:path*`,
        },
      ],
      fallback: [],
    };
  },

  // Headers for performance and security
  async headers() {
    const headers = [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];

    if (isProduction) {
      headers.push(
        {
          // HSTS — force HTTPS for 2 years incl. subdomains (hardens point 13).
          source: '/:path*',
          headers: [
            { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          ],
        },
        {
          // Immutable cache for Next.js static chunks (they're content-hashed in production only)
          source: '/_next/static/:path*',
          headers: [
            { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          ],
        },
        {
          // Cache public assets for 1 week in production
          source: '/(.*)\\.(ico|png|svg|jpg|jpeg|webp|avif|woff2|woff)',
          headers: [
            { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' },
          ],
        }
      );
    }

    return headers;
  },
  compress: true,

  // Compiler optimizations
  compiler: {
    // Remove console.log in production
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },

};

module.exports = nextConfig;
