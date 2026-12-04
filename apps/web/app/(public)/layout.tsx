import SiteHeader, { type TopInfo } from '@/components/uui/SiteHeader';
import SiteFooter from '@/components/uui/SiteFooter';
import { apiSafe } from '@/lib/api';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/lang.server';
import { EMPTY, aqiClass, type RiskSummary } from '@/lib/risk';
import { getBlock } from '@/lib/siteBlocks.server';
import { filterByFeatures } from '@/lib/features';
import { getFeatures, getTenant } from '@/lib/features.server';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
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
      <a href="#sadrzaj" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg focus:shadow">{t(lang, 'Preskoči na sadržaj')}</a>
      <SiteHeader info={info} lang={lang} header={header} features={features} logo={tenant?.theme?.logo} orgName={tenant && tenant.id !== 'mtto' ? tenant.name : undefined} />
      <main id="sadrzaj" className="w-full bg-white overflow-x-clip">{children}</main>
      <SiteFooter lang={lang} footer={footer} logo={tenant?.theme?.logo} orgName={tenant && tenant.id !== 'mtto' ? tenant.name : undefined} />
    </div>
  );
}
