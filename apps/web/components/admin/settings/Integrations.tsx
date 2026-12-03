'use client';
// Postavke → Integracije (administrator): stanje vanjskih servisa, bez ključeva. Ključevi su samo u Render env.
import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import { Badge, Card } from '@/components/admin/ui';
import { SectionHead } from './Row';

type I = { key: string; name: string; group: string; status: 'ok' | 'off' | 'warn'; detail: string };
const TONE = { ok: ['success', 'Radi'], warn: ['warning', 'Provjeriti'], off: ['gray', 'Isključeno'] } as const;

export default function Integrations() {
  const [list, setList] = useState<I[] | null>(null);
  useEffect(() => { adminFetch<I[]>('/admin/integrations').then(setList).catch(() => setList([])); }, []);
  const groups = [...new Set((list ?? []).map((i) => i.group))];
  return (
    <div>
      <SectionHead title="Integracije" sub="Stanje servisa s kojima platforma radi. Ključevi i lozinke se ne prikazuju; postavljaju se samo na serveru (Render)." />
      {!list ? <div className="mt-6 h-64 animate-pulse rounded-[12px] bg-[#f5f5f5]" /> : groups.map((g) => (
        <section key={g} className="mt-6">
          <h3 className="mb-3 text-[14px] font-semibold text-[#525252]">{g}</h3>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.filter((i) => i.group === g).map((i) => (
              <Card key={i.key} className="p-5">
                <div className="flex items-start justify-between gap-3"><p className="text-[16px] font-semibold text-[#171717]">{i.name}</p><Badge tone={TONE[i.status][0]} dot>{TONE[i.status][1]}</Badge></div>
                <p className="mt-2 text-[14px] leading-5 text-[#525252]">{i.detail}</p>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
