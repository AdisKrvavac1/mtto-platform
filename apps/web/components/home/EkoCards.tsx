/* Jedinstven prikaz praćenja okoliša na cijelom portalu (po uzoru na naslovnu, Figma 241:64943 „Okoliš uživo“):
   kartica zraka (EAQI, 24 stupca PM10), kartica rijeke (protok, GloFAS) i kartica meteo upozorenja, uz legendu EAQI.
   Koriste ih naslovna, Zaštita okoliša, Turizam i baština, Kvalitet zraka i Eko-rizik. */
import type { ReactNode } from 'react';
import { aqiClass, type RiskSummary, type River } from '@/lib/risk';
import { EkoCard, Scroll, cx } from './D';
import { IcoRijeka, IcoUpozorenje, IcoZrak } from './Icons';

export type AirDayLite = { date: string; pm10Mean: number | null };
/** Tačka iz /air (model CAMS ili stanica): trenutni indeks i dnevni prosjeci. */
export type AirLoc = { key: string; name: string; now?: { ts?: string; aqi: number | null } | null; days: AirDayLite[] };

const ICON = 'text-[var(--mtto-institution-neretva-cyan)]';
const dayLabel = (d: string) => { const [, m, x] = d.split('-'); return `${Number(x)}.${Number(m)}.`; };
const hm = (t?: string | null) => (t ? new Date(t).toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Sarajevo' }) : null);
const pillOfAqi = (tone: string) => (tone === 'success' ? 'ok' : tone === 'warning' ? 'warn' : tone === 'error' ? 'err' : 'gray') as 'ok' | 'warn' | 'err' | 'gray';
const RIVER_PILL: Record<River['status'], [string, 'ok' | 'warn' | 'err' | 'gray']> = { NORMALNO: ['Uobičajeno stanje', 'ok'], POVISENO: ['Povišen protok', 'warn'], VISOKO: ['Visok vodostaj', 'err'], NEPOZNATO: ['Nema podataka', 'gray'] };

/** Zrak: indeks (EAQI), razred, zadnja 24 dnevna prosjeka PM10. `aqi`/`time` iz sažetka rizika imaju prednost (isti broj kao u gornjoj traci). */
export function AirCard({ loc, name, aqi, time, href = '/zastita-okolisa/kvalitet-zraka', title, active }: { loc?: AirLoc | null; name: string; aqi?: number | null; time?: string | null; href?: string; title?: string; active?: boolean }) {
  const v = aqi ?? loc?.now?.aqi ?? null;
  const c = aqiClass(v);
  const t = hm(time ?? loc?.now?.ts);
  const days = (loc?.days ?? []).slice(-24);
  return (
    <EkoCard href={href} icon={<IcoZrak size={20} className={ICON} />} title={title ?? `Zrak · ${name}`} when={t ? `Danas, ${t}` : 'Danas'}
      label="Prosjek 24 h" value={v ?? '–'} unit="EAQI" pill={c.label} pillTone={pillOfAqi(c.tone)}
      bars={days.map((d) => d.pm10Mean)} labels={days.length ? [dayLabel(days[0].date), '', '', '', 'sada'] : ['00', '06', '12', '18', 'sada']}
      source={`Izvor: Copernicus CAMS · razred ${c.label}`} active={active} />
  );
}

/** Rijeka: dnevna procjena protoka i zadnjih 24 dana (GloFAS). */
export function RiverCard({ river, href = '/eko-rizik', title }: { river?: River | null; href?: string; title?: string }) {
  const q = river ? river.discharge[river.todayIndex] : null;
  const [pill, tone] = river ? RIVER_PILL[river.status] : RIVER_PILL.NEPOZNATO;
  const from = river ? Math.max(0, river.todayIndex - 23) : 0;
  return (
    <EkoCard href={href} icon={<IcoRijeka size={20} className={ICON} />} title={title ?? (river ? river.name.replace(/\s*–\s*/, ' · ') : 'Neretva · Mostar')} when="Danas"
      label="Protok, dnevna procjena" value={q != null ? Math.round(q) : '–'} unit="m³/s" pill={pill} pillTone={tone}
      bars={river ? river.discharge.slice(from, river.todayIndex + 1) : []} labels={river ? [dayLabel(river.days[from]), '', '', '', 'danas'] : ['', '', '', '', 'danas']}
      source="Izvor: Copernicus GloFAS — modelska procjena, ne mjerna stanica" />
  );
}

/** Meteo upozorenja: broj aktivnih danas, raspored od −6 do +7 dana. */
export function WarnCard({ risk, href = '/eko-rizik', title = 'Meteo upozorenja · HNK' }: { risk: RiskSummary; href?: string; title?: string }) {
  const today = risk.today || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
  const on = (d: string) => risk.warnings.items.filter((w) => w.onset.slice(0, 10) <= d && w.expires.slice(0, 10) >= d);
  const now = on(today);
  const bars = Array.from({ length: 14 }, (_, i) => on(new Date(Date.parse(today) + (i - 6) * 864e5).toISOString().slice(0, 10)).length);
  return (
    <EkoCard href={href} icon={<IcoUpozorenje size={20} className={ICON} />} title={title} when="Danas"
      label="Aktivna upozorenja" value={now.length} unit="aktivnih" pill={now.length ? `${now.length} upozorenja` : 'Bez upozorenja'} pillTone={now.some((w) => w.level >= 3) ? 'err' : now.length ? 'warn' : 'ok'}
      bars={bars} labels={['−6 dana', '', 'danas', '', '+7 dana']} source="Izvor: Meteoalarm" />
  );
}

const DOTS: [string, string][] = [['Dobar ≤20', '#17b26a'], ['Prihvatljiv ≤40', '#75e0a7'], ['Umjeren ≤60', '#fdb022'], ['Loš ≤80', '#f97066'], ['Vrlo loš ≤100', '#d92d20'], ['Ekstremno >100', '#7a271a']];
/** Legenda EAQI razreda (desktop tačke, mobilni jedan red). */
export function EkoLegend({ dark }: { dark?: boolean }) {
  const c = dark ? 'text-[var(--br-200)]' : 'text-[#525252]';
  return (
    <div className="flex flex-wrap items-center gap-2.5 lg:gap-5">
      <span className={cx('text-[12px] leading-[18px] font-semibold max-lg:hidden', c)}>EAQI razredi:</span>
      {DOTS.map(([l, col]) => <span key={l} className={cx('hidden items-center gap-1.5 text-[12px] leading-[18px] font-medium lg:flex', c)}><span className="size-2 rounded-full" style={{ background: col }} />{l}</span>)}
      <span className={cx('text-[12px] leading-[18px] font-medium lg:hidden', c)}>EAQI: Dobar ≤20 · Prihvatljiv ≤40 · Umjeren ≤60 · Loš ≤80</span>
    </div>
  );
}

/** Red kartica: na mobilnom vodoravni scroll, na desktopu mreža. */
export function EkoRow({ children, cols = 'lg:grid-cols-3' }: { children: ReactNode; cols?: string }) {
  return <Scroll cols={cols} gap="gap-3 lg:gap-6">{children}</Scroll>;
}

/** Tri kartice kao na naslovnoj (zrak u Mostaru, Neretva, meteo upozorenja) i legenda. */
export default function EkoTrio({ risk, air, legend = true, titles = {}, hrefs = {} }: { risk: RiskSummary; air: AirLoc[]; legend?: boolean; titles?: { air?: string; river?: string; warn?: string }; hrefs?: { air?: string; river?: string; warn?: string } }) {
  const mostarRisk = risk.air?.items.find((x) => x.key === 'mostar') ?? null;
  const mostar = air.find((p) => p.key === 'mostar') ?? null;
  const neretva = risk.rivers.items.find((r) => r.key === 'mostar') ?? risk.rivers.items[0];
  return (
    <div className="flex flex-col gap-5 lg:gap-12">
      <EkoRow>
        <AirCard loc={mostar} name="Mostar" aqi={mostarRisk?.aqi ?? undefined} time={mostarRisk?.time} title={titles.air} href={hrefs.air} />
        <RiverCard river={neretva} title={titles.river?.replace('{rijeka}', (neretva?.name ?? 'Mostar').split('–').pop()!.trim())} href={hrefs.river} />
        <WarnCard risk={risk} title={titles.warn} href={hrefs.warn} />
      </EkoRow>
      {legend && <EkoLegend />}
    </div>
  );
}
