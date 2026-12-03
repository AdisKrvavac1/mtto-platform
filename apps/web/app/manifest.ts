import type { MetadataRoute } from 'next';

/** Manifest: portal se može dodati na početni ekran (na iPhoneu je to uslov za obavijesti u pregledniku). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ministarstvo trgovine, turizma i zaštite okoliša HNK',
    short_name: 'MTTO HNK',
    description: 'Službeni portal Ministarstva trgovine, turizma i zaštite okoliša Hercegovačko-neretvanskog kantona',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0f172a',
    lang: 'bs',
    icons: [{ src: '/mtto-grb.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}
