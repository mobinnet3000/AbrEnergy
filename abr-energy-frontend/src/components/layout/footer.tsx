'use client';
import { Mail, Phone, MapPin, ExternalLink } from 'lucide-react';
import { useLocale, localeNames, activeLocales } from '@/i18n';
import type { Locale } from '@/i18n';
import { BrandLogo } from '@/components/layout/brand-logo';
import { useSiteSettings } from '@/hooks/use-api';

import { LocalizedLink } from '@/i18n/localized-link';
function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-4 flex items-center gap-2 font-heading text-xs font-bold uppercase tracking-wider text-emerald-400">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        <span>{title}</span>
      </h4>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <LocalizedLink
        href={href}
        className="inline-block text-sm text-slate-300 transition-colors hover:text-emerald-300"
      >
        {label}
      </LocalizedLink>
    </li>
  );
}

export function Footer() {
  const { locale, setLocale, t } = useLocale();
  const { data: settings } = useSiteSettings();

  const displayAddress = locale === 'en'
    ? (settings?.address_en || settings?.address)
    : locale === 'ar'
      ? (settings?.address_ar || settings?.address)
      : settings?.address;

  const displayCity = locale === 'en'
    ? (settings?.city_en || settings?.city)
    : locale === 'ar'
      ? (settings?.city_ar || settings?.city)
      : settings?.city;

  const displayProvince = locale === 'en'
    ? (settings?.province_en || settings?.province)
    : locale === 'ar'
      ? (settings?.province_ar || settings?.province)
      : settings?.province;

  const displayCityProvince = [displayCity, displayProvince]
    .filter(Boolean)
    .join(locale === 'en' ? ', ' : '، ');

  const hasContactDetails = Boolean(
    settings?.email || settings?.phone_number || displayAddress || settings?.address,
  );

  const isValidMapUrl = Boolean(
    settings?.map_url && settings.map_url.startsWith('https://'),
  );

  return (
    <footer
      data-section="footer"
      data-testid="site-footer"
      className="relative border-t border-[#086634]/35 bg-[#080B09] text-slate-200"
    >
      <div
        className="h-0.5 w-full bg-gradient-to-r from-[#086634] via-emerald-400 to-[#064B2B]"
        aria-hidden
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#086634]/12 to-transparent"
      />

      <div className="container-page relative pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-6">
          {/* Brand */}
          <div className="lg:col-span-4">
            <BrandLogo className="mb-4" nameClassName="text-white" />
            <p className="text-sm text-slate-300/90 leading-relaxed mb-6 max-w-sm">
              {locale === 'fa' ? settings?.footer_text || t('common.site_slogan') : t('common.site_slogan')}
            </p>
            <div className="flex flex-wrap gap-2">
              {activeLocales.map((l) => (
                <button
                  key={l}
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                    locale === l
                      ? 'bg-[#086634]/35 text-emerald-300 border-emerald-500/45'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:text-white hover:border-emerald-500/30'
                  }`}
                  onClick={() => setLocale(l as Locale)}
                >
                  {localeNames[l as Locale]}
                </button>
              ))}
            </div>
          </div>

          {/* Company Links */}
          <div className="lg:col-span-2">
            <FooterColumn title={t('footer.company')}>
              {['about', 'services', 'projects', 'articles', 'contact'].map((p) => (
                <FooterLink key={p} href={`/${locale}/${p}`} label={t(`nav.${p}`)} />
              ))}
            </FooterColumn>
          </div>

          {/* Solutions & Tools */}
          <div className="lg:col-span-3">
            <FooterColumn title={t('services.title')}>
              {['products', 'calculator', 'gallery', 'downloads'].map((p) => (
                <FooterLink key={p} href={`/${locale}/${p}`} label={t(`nav.${p}`)} />
              ))}
            </FooterColumn>
          </div>

          {/* Contact & Address */}
          <div className="lg:col-span-3">
            <FooterColumn title={t('contact.title')}>
              {settings?.email && (
                <li className="flex items-center gap-2.5 text-sm text-slate-300">
                  <Mail className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
                  <a href={`mailto:${settings.email}`} className="hover:text-white transition-colors" dir="ltr">
                    {settings.email}
                  </a>
                </li>
              )}
              {settings?.phone_number && (
                <li className="flex items-center gap-2.5 text-sm text-slate-300">
                  <Phone className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
                  <a href={`tel:${settings.phone_number.replace(/\s+/g, '')}`} className="hover:text-white transition-colors tabular-nums-tech" dir="ltr">
                    {settings.phone_number}
                  </a>
                </li>
              )}
              {displayAddress && (
                <li
                  data-testid="footer-address-card"
                  className="flex flex-col gap-1.5 rounded-xl border border-[#086634]/35 bg-[#0F1A14]/85 p-3.5 text-sm text-slate-200"
                >
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" aria-hidden />
                    <span className="leading-relaxed">{displayAddress}</span>
                  </div>
                  {displayCityProvince && (
                    <div className="text-xs text-slate-400 ps-6">{displayCityProvince}</div>
                  )}
                  {settings?.postal_code && (
                    <div className="text-xs text-slate-400 ps-6">
                      <span className="font-medium text-slate-300">
                        {locale === 'en' ? 'Postal Code: ' : locale === 'ar' ? 'الرمز البريدي: ' : 'کد پستی: '}
                      </span>
                      <span dir="ltr" className="tabular-nums-tech">{settings.postal_code}</span>
                    </div>
                  )}
                  {isValidMapUrl && (
                    <div className="mt-1 ps-6">
                      <a
                        href={settings.map_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="footer-map-link"
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        <span>{locale === 'en' ? 'View on map' : locale === 'ar' ? 'عرض على الخريطة' : 'مشاهده روی نقشه'}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    </div>
                  )}
                </li>
              )}
              {!hasContactDetails && (
                <li className="text-sm leading-6 text-slate-400">{t('contact.details_unavailable')}</li>
              )}
            </FooterColumn>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400">
          <p>{t('footer.copyright')}</p>
          <span dir="ltr" className="font-mono text-[11px] tracking-wider text-emerald-400/80">
            AbarEnergy • PV / EPC
          </span>
        </div>
      </div>
    </footer>
  );
}
