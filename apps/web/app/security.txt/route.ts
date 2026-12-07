/** Stara lokacija security.txt (RFC 9116 dozvoljava preusmjerenje na /.well-known/). */
export function GET() {
  return new Response(null, { status: 308, headers: { Location: '/.well-known/security.txt' } });
}
