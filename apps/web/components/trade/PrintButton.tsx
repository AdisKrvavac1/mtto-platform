'use client';
import { Printer } from '@untitledui/icons';
export default function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center gap-1.5 rounded-[8px] bg-white px-4 text-[16px] font-semibold text-[#404040] ring-1 ring-inset ring-[#d4d4d4] hover:bg-[#fafafa]"><Printer size={20} />Odštampaj listu</button>;
}
