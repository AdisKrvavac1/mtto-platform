/* D / Red dokumenta (Figma 335:103768): desktop ikona 40, oznaka, meta, naslov, veličina, Pregled i Preuzmi; mobilni bez ikone, akcije ispod. */
import { Download01, Eye, File06 } from '@untitledui/icons';
import { BlogTag } from '@/components/uui';
import { fileExt, fileSize } from '@/lib/format';
import { cx } from './D';

const act = 'inline-flex h-[38px] items-center gap-1.5 rounded-[6px] border border-[#d4d4d4] bg-white pl-2.5 pr-3 text-[14px] leading-5 font-semibold text-[var(--br-700)] hover:bg-[var(--br-25)]';
export default function DocRow({ id, title, fileName, size, tag, meta, card }: { id: string; title: string; fileName: string; size: number; tag: string; meta?: string; card?: boolean }) {
  const f = `/api/documents/${id}/file`;
  return (
    <li className={cx('flex flex-col gap-2.5 border-b border-[#e5e5e5] bg-white py-4 lg:flex-row lg:items-center lg:gap-6 lg:p-5', card ? 'lg:border' : 'lg:border-0 lg:border-b')}>
      <span className="hidden size-10 shrink-0 items-center justify-center rounded-[8px] bg-[var(--br-50)] text-[var(--br-700)] lg:flex"><File06 size={20} /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-2"><BlogTag tone="brand">{tag}</BlogTag><span className="text-[12px] leading-[18px] font-medium text-[#6b6b6b]">{meta}</span></span>
        <span className="text-[16px] leading-6 font-semibold text-[#171717]">{title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-3 lg:gap-6">
        <span className="text-[12px] leading-[18px] font-medium text-[#6b6b6b]">{fileExt(fileName).toUpperCase()} · {fileSize(size)}</span>
        <span className="flex gap-3 lg:gap-6"><a href={f} target="_blank" rel="noopener" className={act}><Eye size={16} />Pregled</a><a href={f} download className={act}><Download01 size={16} />Preuzmi</a></span>
      </span>
    </li>
  );
}
