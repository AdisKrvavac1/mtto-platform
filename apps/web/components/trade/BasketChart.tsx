import { dateShort } from '@/lib/format';
import { km } from '@/lib/trade';

/** F4-04: ukupna cijena korpe po datumu praćenja (SVG, bez biblioteke). */
export default function BasketChart({ series }: { series: { datum: string; total: number }[] }) {
  if (series.length < 2) return <p className="py-10 text-center text-[14px] text-[#6b6b6b]">Grafikon se prikazuje kad postoje bar dva praćenja.</p>;
  const W = 640, H = 240, P = 28;
  const vals = series.map((s) => s.total);
  const pad = Math.max(0.2, (Math.max(...vals) - Math.min(...vals)) * 0.2);
  const min = Math.min(...vals) - pad, max = Math.max(...vals) + pad;
  const x = (i: number) => P + (i * (W - 2 * P)) / (series.length - 1);
  const y = (v: number) => H - P - ((v - min) / (max - min)) * (H - 2 * P);
  const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(vals.length - 1)} ${H - P} L${x(0)} ${H - P} Z`;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Ukupna cijena korpe po datumu praćenja, od ${km(vals[0])} do ${km(vals[vals.length - 1])} KM`}>
        <defs><linearGradient id="korpa" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#1570EF" stopOpacity="0.22" /><stop offset="100%" stopColor="#1570EF" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3].map((k) => <line key={k} x1={P} x2={W - P} y1={P + (k * (H - 2 * P)) / 3} y2={P + (k * (H - 2 * P)) / 3} stroke="#e5e5e5" strokeDasharray="4 4" />)}
        <path d={area} fill="url(#korpa)" />
        <path d={line} fill="none" stroke="#1570EF" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {vals.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === vals.length - 1 ? 6 : 4} fill="#fff" stroke="#1570EF" strokeWidth="2.5" />)}
      </svg>
      <div className="mt-2 flex justify-between px-6 text-[12px] font-medium text-[#6b6b6b]">{series.map((s) => <span key={s.datum}>{dateShort(s.datum)}</span>)}</div>
    </>
  );
}
