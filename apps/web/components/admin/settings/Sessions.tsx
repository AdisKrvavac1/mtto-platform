'use client';
// Postavke → Lozinka i 2FA: link na sigurnost naloga, zadnje prijave i odjava sa svih uređaja.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminFetch, logout } from '@/lib/adminApi';
import { dateTime } from '@/lib/format';
import { Card, CardHeader, btnPrimary, btnSecondary, td, th, tr } from '@/components/admin/ui';
import { LogOut01, ShieldTick } from '@untitledui/icons';

export default function Sessions({ toast }: { toast: { ok: (m: string) => void; err: (m: string) => void } }) {
  const router = useRouter();
  const [rows, setRows] = useState<{ action: string; ip: string | null; createdAt: string }[] | null>(null);
  useEffect(() => { adminFetch<any[]>('/admin/me/sessions').then(setRows).catch(() => setRows([])); }, []);
  async function all() {
    if (!confirm('Odjaviti se sa svih uređaja, uključujući ovaj? Svugdje ćete se morati ponovo prijaviti.')) return;
    try { await adminFetch('/admin/me/logout-all', { method: 'POST' }); await logout().catch(() => {}); router.replace('/admin/prijava'); } catch (x: any) { toast.err(x.message); }
  }
  return (
    <div className="space-y-6">
      <Card className="max-w-[720px] p-6">
        <ShieldTick size={24} className="text-[var(--br-600)]" />
        <h2 className="mt-4 text-[18px] font-semibold text-[#171717]">Lozinka i dvofaktorska prijava</h2>
        <p className="mt-1 text-[14px] text-[#525252]">Promjena lozinke, aplikacija za autentifikaciju i rezervni kodovi.</p>
        <Link href="/admin/sigurnost" className={`${btnPrimary} mt-5 w-fit`}>Otvori sigurnost naloga</Link>
      </Card>
      <Card className="overflow-hidden">
        <CardHeader title="Zadnje prijave" description="Ako ne prepoznajete prijavu, odjavite se sa svih uređaja i promijenite lozinku." actions={<button type="button" className={btnSecondary} onClick={all}><LogOut01 />Odjava sa svih uređaja</button>} />
        <div className="overflow-x-auto"><table className="w-full min-w-[520px]">
          <thead><tr><th className={th}>Događaj</th><th className={th}>Mreža (skraćena IP adresa)</th><th className={th}>Vrijeme</th></tr></thead>
          <tbody>
            {rows === null && <tr><td colSpan={3} className={td}><div className="h-10 animate-pulse rounded bg-[#f5f5f5]" /></td></tr>}
            {rows?.length === 0 && <tr><td colSpan={3} className={td}>Nema zabilježenih prijava.</td></tr>}
            {rows?.map((r, i) => <tr key={i} className={tr}><td className={`${td} font-medium text-[#171717]`}>{r.action}</td><td className={td}>{r.ip ?? '—'}</td><td className={`${td} whitespace-nowrap`}>{dateTime(r.createdAt)}</td></tr>)}
          </tbody>
        </table></div>
      </Card>
    </div>
  );
}
