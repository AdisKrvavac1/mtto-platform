/**
 * F3-05: security.txt po RFC 9116 (/.well-known/security.txt), za svaku domenu institucije.
 * Kontakt: stranica /sigurnost (obrazac ide administratorima platforme) i, ako je postavljeno, SECURITY_CONTACT na Renderu
 * (npr. "mailto:sigurnost@mtto.gov.ba"; više adresa odvojiti zarezom). Adresa e-pošte za prijave: provjeriti s Ministarstvom.
 * Expires je uvijek 180 dana unaprijed (RFC preporučuje manje od godinu), jer se datoteka generiše iz trenutne konfiguracije.
 */
import { securityTxt } from '@/lib/securityTxt';

export const dynamic = 'force-dynamic';

const HOST = /^[a-z0-9.-]+(:\d{1,5})?$/i;

export function GET(req: Request) {
  const url = new URL(req.url);
  const host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').split(',')[0].trim();
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const base = HOST.test(host) ? `${local ? url.protocol : 'https:'}//${host}` : (process.env.PUBLIC_URL || 'https://mtto-platform.onrender.com').replace(/\/$/, '');
  const contacts = String(process.env.SECURITY_CONTACT ?? '').split(',').map((s) => s.trim()).filter((s) => /^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+|tel:\+?[\d-]+)$/.test(s));
  return new Response(securityTxt(base, contacts), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
}
