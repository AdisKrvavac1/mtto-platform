/** Sadržaj security.txt (RFC 9116); ruta: app/.well-known/security.txt. */
export function securityTxt(base: string, contacts: string[], now = new Date()) {
  const expires = new Date(now.getTime() + 180 * 86400_000);
  expires.setUTCHours(0, 0, 0, 0);
  return [
    '# Prijava sigurnosnih propusta. Pravila: vidi Policy.',
    ...contacts.map((c) => `Contact: ${c}`),
    `Contact: ${base}/sigurnost#prijava`,
    `Expires: ${expires.toISOString().replace('.000Z', 'Z')}`,
    'Preferred-Languages: bs, hr, en',
    `Canonical: ${base}/.well-known/security.txt`,
    `Policy: ${base}/sigurnost`,
    '',
  ].join('\n');
}
