/** F1-06: šalje grešku iz preglednika na /api/client-errors (log + Sentry ako je uključen). Nikad ne baca grešku. */
export function reportError(error: Error & { digest?: string }, area: 'portal' | 'cms') {
  try {
    const body = JSON.stringify({ message: error?.message, digest: error?.digest, stack: error?.stack, page: location.pathname, area });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/client-errors', new Blob([body], { type: 'application/json' }));
    else void fetch('/api/client-errors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch {
    /* prijava greške ne smije srušiti stranicu */
  }
}
