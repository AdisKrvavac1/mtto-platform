import CaseStatusLookup from '@/components/site/CaseStatus';
import { PageHero } from '@/components/uui';
import { Sub } from '@/components/home/D';

export const metadata = { title: 'Status predmeta', robots: { index: false } };

/** 03c Status predmeta (Figma 313:79844 / 313:80380). */
export default function StatusPage() {
  return (
    <>
      <PageHero crumbs={[{ label: 'Naslovna', href: '/' }, { label: 'E-usluge i registri', href: '/e-usluge' }, { label: 'Status predmeta' }]} eyebrow="E-uprava" title="Status predmeta">
        Unesite broj predmeta i kod s potvrde o prijemu. Vidite gdje je zahtjev, rok i poruke Ministarstva, a kad se traži dopuna, ovdje je i dostavljate.
      </PageHero>
      <Sub><CaseStatusLookup /></Sub>
    </>
  );
}
