const API = process.env.API_INTERNAL_URL || 'http://localhost:4000';
const PROD = process.env.NODE_ENV === 'production';

/*
 * F1-10: sigurnosna zaglavlja.
 * - Puna politika (skripte, stilovi, slike, konekcije, okviri) je obavezna od 4. 12. 2026. (Sprint 14), nakon
 *   faze Report-Only bez prijavljenih kršenja. Preglednik i dalje javlja kršenja na /api/csp-report (Render logovi, poruka "CSP").
 */
// F2-21: karte (MapLibre): OpenFreeMap vektor, rezerva OSM / CARTO raster, sloj EFFIS
const TILES = 'https://tiles.openfreemap.org https://tile.openstreetmap.org https://*.basemaps.cartocdn.com https://maps.effis.emergency.copernicus.eu';
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${PROD ? '' : " 'unsafe-eval'"}`,
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' ${TILES}${PROD ? '' : ' ws: http://localhost:*'}`,
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(PROD ? ['upgrade-insecure-requests'] : []),
  'report-uri /api/csp-report',
].join('; ');

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@mtto/ui'],
  images: { unoptimized: true },
  async rewrites() {
    // Preglednik uvijek razgovara s istim domenom; Next prosljeđuje /api/* na NestJS.
    return [{ source: '/api/:path*', destination: `${API}/:path*` }];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Content-Security-Policy', value: CSP },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self), interest-cohort=()' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      ...(PROD ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
    ] }];
  },
};
