import SiteHeader, { type TopInfo } from '@/components/uui/SiteHeader';
import SiteFooter from '@/components/uui/SiteFooter';
import { apiSafe } from '@/lib/api';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/lang.server';
import { EMPTY, aqiClass, type RiskSummary } from '@/lib/risk';
import { getBlock } from '@/lib/siteBlocks.server';
import { filterByFeatures } from '@/lib/features';
import { getFeatures, getTenant, viewerIsPlatformAdmin } from '@/lib/features.server';

/** U izradi (ADR 0039): posjetioci vide samo ovu stranicu; administrator platforme vidi portal s trakom. */
function UnderConstruction({ name, logo }: { name: string; logo?: string }) {
  return (
    <main id="sadrzaj" className="uui-theme flex min-h-dvh flex-col items-center justify-center bg-[#062343] px-6 text-center text-white">
      <meta name="robots" content="noindex" />
      {logo ? <img src={logo} alt={name} className="mb-8 h-14 w-auto rounded-[8px] bg-white p-2" /> : null}
      <p className="text-[14px] font-semibold text-[#b5c8de]">{name}</p>
      <h1 className="mt-3 text-[36px] leading-[44px] font-semibold tracking-[-0.02em] !text-white md:text-[48px] md:leading-[60px]">Portal je u izradi</h1>
      <p className="mt-4 max-w-[560px] text-[18px] leading-7 text-[#d9e3ef]">Uskoro ovdje: vijesti, e-usluge, propisi i javni pozivi na jednom mjestu.</p>
    </main>
  );
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const tenant0 = await getTenant();
  const preview = !!tenant0?.maintenance && (await viewerIsPlatformAdmin());
  if (tenant0?.maintenance && !preview) return <UnderConstruction name={tenant0.name} logo={tenant0.theme?.logo} />;
  const [r, lang, h, f, features] = await Promise.all([apiSafe<RiskSummary>('/risk/summary', EMPTY), getLang(), getBlock('header'), getBlock('footer'), getFeatures()]);
  const tenant = await getTenant();
  // katalog modula (ADR 0037): bez stavki koje vode na isključene module institucije
  const header = filterByFeatures(h, features);
  const footer = filterByFeatures(f, features);
  const mostar = r.air?.items.find((a) => a.key === 'mostar');
  const c = aqiClass(mostar?.aqi ?? null);
  const info: TopInfo = { aqi: mostar?.aqi ?? null, aqiLabel: c.label, aqiTone: c.tone, level: r.level };
  return (
    <div className="uui-theme bg-white text-[#525252]">
      {preview && <p className="bg-[#fef0c7] px-4 py-2 text-center text-[14px] leading-5 text-[#93370d]">Portal je <strong>u izradi</strong>: posjetioci vide stranicu „U izradi“, a vi ga vidite jer ste administrator platforme. Isključuje se u CMS-u, Institucije i moduli.</p>}
      <a href="#sadrzaj" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg focus:shadow">{t(lang, 'Preskoči na sadržaj')}</a>
      <SiteHeader info={info} lang={lang} header={header} features={features} logo={tenant?.theme?.logo} orgName={tenant && tenant.id !== 'mtto' ? tenant.name : undefined} />
      <main id="sadrzaj" className="w-full bg-white overflow-x-clip">{children}</main>
      <SiteFooter lang={lang} footer={footer} logo={tenant?.theme?.logo} orgName={tenant && tenant.id !== 'mtto' ? tenant.name : undefined} />
    </div>
  );
}
