// Red obrasca po uzoru na Untitled UI Settings: oznaka lijevo (280 px), polje desno (do 512 px), razdjelnik ispod.
export function Row({ label, hint, required, wide, children }: { label: string; hint?: string; required?: boolean; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid gap-x-8 gap-y-2 border-b border-cm-ob py-5 ${wide ? 'lg:grid-cols-[280px_minmax(0,1fr)]' : 'lg:grid-cols-[280px_minmax(0,512px)]'}`}>
      <div><p className="text-[14px] leading-5 font-semibold text-cm-t2">{label}{required && <span className="text-[var(--br-600)]"> *</span>}</p>{hint && <p className="text-[14px] leading-5 text-cm-t2">{hint}</p>}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
export function SectionHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cm-ob pb-5">
      <div><h2 className="text-[18px] leading-7 font-semibold text-cm-t1">{title}</h2>{sub && <p className="text-[14px] leading-5 text-cm-t2">{sub}</p>}</div>
      {children && <div className="btn-row flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}
export const Drawer = ({ title, sub, onClose, children, footer }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode; footer: React.ReactNode }) => (
  <>
    <div className="fixed inset-0 z-[55] bg-cm-overlay/70 backdrop-blur-[2px]" onClick={onClose} />
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-y-0 right-0 z-[56] flex w-full max-w-[560px] flex-col bg-cm-pov shadow-[0_24px_48px_-12px_rgba(10,13,18,0.18)]">
      <div className="border-b border-cm-ob px-4 py-5 md:px-6"><h2 className="text-[18px] leading-7 font-semibold text-cm-t1">{title}</h2>{sub && <p className="text-[14px] text-cm-t2">{sub}</p>}</div>
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 md:px-6">{children}</div>
      <div className="btn-row flex flex-wrap justify-end gap-3 border-t border-cm-ob px-4 py-4 md:px-6">{footer}</div>
    </div>
  </>
);
