'use client';
import { useEffect } from 'react';
import { reportError } from '@/lib/reportError';

/** Posljednja linija odbrane: greška u korijenskom layoutu (bez stilova aplikacije). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { reportError(error, location.pathname.startsWith('/admin') ? 'cms' : 'portal'); }, [error]);
  return (
    <html lang="bs">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, display: 'grid', placeItems: 'center', minHeight: '100vh', color: '#171717' }}>
        <main style={{ maxWidth: 520, padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Stranica se trenutno ne može prikazati</h1>
          <p style={{ color: '#525252', lineHeight: 1.5 }}>Greška je automatski zabilježena. Pokušajte ponovo za nekoliko trenutaka.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, height: 44, padding: '0 16px', borderRadius: 8, border: 0, background: '#1570ef', color: '#fff', fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>Pokušaj ponovo</button>
          {error.digest && <p style={{ marginTop: 16, fontSize: 12, color: '#737373' }}>Oznaka greške: {error.digest}</p>}
        </main>
      </body>
    </html>
  );
}
