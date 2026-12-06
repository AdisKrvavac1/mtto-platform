/* Red dokumenta (Figma 298:73390): ikona, oznaka vrste, meta, naslov, veličina, Pregled i Preuzmi. */
import { Download01, Eye, File06 } from '@untitledui/icons';
import { BlogTag } from '@/components/uui';
import { fileExt, fileSize } from '@/lib/format';
import { cx, dbtn } from './D';

export default function DocRow({ id, title, fileName, size, tag, meta, card }: { id: string; title: string; fileName: string; size: number; tag: string; meta?: string; card?: boolean }) {
  const f = `/api/documents/${id}/file`;
  return (
    <li className={cx('flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 md:px-5', card ? 'rounded-[12px] bg-white' : 'border-b border-[#e5e5e5]')}>
      <span className="hidden size-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)] sm:flex"><File06 size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-[12px] text-[#737373]"><BlogTag tone="brand">{tag}</BlogTag>{meta}</span>
        <span className="mt-1.5 block text-[15px] leading-[22px] font-semibold text-[#171717]">{title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <span className="text-[12px] text-[#737373]">{fileExt(fileName).toUpperCase()} · {fileSize(size)}</span>
        <a href={f} target="_blank" rel="noopener" className={cx(dbtn.sm, dbtn.secondary, '!h-8 !px-3 !text-[13px]')}><Eye size={16} />Pregled</a>
        <a href={f} download className={cx(dbtn.sm, dbtn.secondary, '!h-8 !px-3 !text-[13px]')}><Download01 size={16} />Preuzmi</a>
      </span>
    </li>
  );
}
