'use client';
import { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Sun, Eye, Heart, Compass, PackageCheck, HardHat, Activity } from 'lucide-react';
import { useLocale } from '@/i18n';
import { useSiteSettings } from '@/hooks/use-api';

import { LocalizedLink } from '@/i18n/localized-link';
export function AboutSection() {
  const { data: settings } = useSiteSettings();
  const { locale, isRTL, t } = useLocale();

  const items = useMemo(() => {
    if (locale === 'fa') return [
      { icon: Sun, title: 'ماموریت ما', desc: 'طراحی و اجرای نیروگاه‌های خورشیدی استاندارد با تمرکز بر بهره‌وری و پایداری' },
      { icon: Eye, title: 'چشم‌انداز', desc: 'توسعه زیرساخت‌های انرژی تجدیدپذیر در مقیاس صنعتی، تجاری و مسکونی' },
      { icon: Heart, title: 'ارزش‌های مهندسی', desc: 'شفافیت فنی، کیفیت تجهیزات، و پشتیبانی مستمر پس از بهره‌برداری' },
    ];
    if (locale === 'ar') return [
      { icon: Sun, title: 'مهمتنا', desc: 'تصميم وتنفيذ محطات الطاقة الشمسية القياسية مع التركيز على الكفاءة والاستدامة' },
      { icon: Eye, title: 'رؤيتنا', desc: 'تطوير البنية التحتية للطاقة المتجددة على المستويات الصناعية والتجارية والسكنية' },
      { icon: Heart, title: 'قيمنا الهندسية', desc: 'الشفافية الفنية وجودة المعدات والدعم المستمر بعد التشغيل' },
    ];
    return [
      { icon: Sun, title: 'Our Mission', desc: 'Engineering and delivering standardized solar plants built for long-term efficiency' },
      { icon: Eye, title: 'Our Vision', desc: 'Expanding reliable renewable energy infrastructure across industrial, commercial, and residential sites' },
      { icon: Heart, title: 'Engineering Values', desc: 'Technical clarity, certified equipment quality, and continuous post-commissioning support' },
    ];
  }, [locale]);

  const epcSteps = useMemo(() => {
    if (locale === 'fa') return [
      { step: '01', icon: Compass, title: 'مطالعه و طراحی مهندسی', desc: 'بررسی بار مصرفی، جانمایی پنل‌ها و محاسبات فنی نیروگاه' },
      { step: '02', icon: PackageCheck, title: 'تأمین تجهیزات استاندارد', desc: 'اینورتر، پنل، سازه ساپورت مدولار و تابلو برق حفاظتی' },
      { step: '03', icon: HardHat, title: 'اجرا، نصب و راه‌اندازی', desc: 'نصب تخصصی مطابق استانداردهای ایمنی و تست تحویل' },
      { step: '04', icon: Activity, title: 'پایش و نگهداری دوره‌ای', desc: 'بازرسی فنی، عیب‌یابی و تضمین تداوم تولید انرژی' },
    ];
    if (locale === 'ar') return [
      { step: '01', icon: Compass, title: 'الدراسة والتصميم الهندسي', desc: 'تحليل الأحمال وتخطيط الألواح والحسابات الفنية للمحطة' },
      { step: '02', icon: PackageCheck, title: 'توريد المعدات القياسية', desc: 'العاكسات والألواح والهياكل الداعمة المعيارية ولوحات الحماية' },
      { step: '03', icon: HardHat, title: 'التنفيذ والتركيب والتشغيل', desc: 'تركيب احترافي وفق معايير السلامة واختبار التسليم' },
      { step: '04', icon: Activity, title: 'المراقبة والصيانة الدورية', desc: 'الفحص الفني واستكشاف الأخطاء وضمان استمرارية الإنتاج' },
    ];
    return [
      { step: '01', icon: Compass, title: 'Engineering & Site Study', desc: 'Load profiling, array layout, and electrical system sizing' },
      { step: '02', icon: PackageCheck, title: 'Equipment Supply', desc: 'Inverters, modules, modular support structures, and protection gear' },
      { step: '03', icon: HardHat, title: 'Installation & Commissioning', desc: 'Standards-compliant execution and acceptance testing' },
      { step: '04', icon: Activity, title: 'Monitoring & Maintenance', desc: 'Periodic inspection and long-term plant performance care' },
    ];
  }, [locale]);

  const subtitle = t('home.about_subtitle');
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-testid="about-section"
      aria-labelledby="homepage-about-heading"
      className="section-padding border-b border-border/80 bg-surface-subtle/75"
    >
      <div className="container-page">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Company Identity & Pillars */}
          <div className="lg:col-span-6">
            <p className="mb-2 text-xs font-bold uppercase text-primary">
              {t('about.subtitle')}
            </p>
            <h2 id="homepage-about-heading" className="font-heading text-foreground">
              {locale === 'fa'
                ? (settings?.company_name as string) || t('common.site_name')
                : locale === 'en'
                  ? settings?.company_name_en || t('common.site_name')
                  : t('common.site_name')}
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground md:text-base">
              {subtitle}
            </p>

            <div className="mt-6 space-y-3">
              {items.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-xl border border-border bg-card p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                    <item.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <LocalizedLink
                href="/about"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted"
              >
                <span>{t('common.learn_more')}</span>
                <ArrowIcon className="h-4 w-4" aria-hidden />
              </LocalizedLink>
            </div>
          </div>

          {/* EPC Engineering Process Panel */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-border bg-card p-6 md:p-8 shadow-xs">
              <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase text-primary">
                    {locale === 'fa' ? 'فرآیند EPC' : locale === 'ar' ? 'مسار عمل EPC' : 'EPC WORKFLOW'}
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-bold text-foreground">
                    {locale === 'fa' ? 'فرآیند مهندسی و اجرای نیروگاه' : locale === 'ar' ? 'سير العمل الهندسي والتنفيذي' : 'End-to-End EPC Delivery'}
                  </h3>
                </div>
                <span className="rounded-md bg-brand-soft px-2.5 py-1 font-mono text-xs font-semibold text-primary">
                  {locale === 'fa' ? '۴ مرحله' : locale === 'ar' ? '4 مراحل' : '4 STAGES'}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {epcSteps.map((s) => (
                  <div
                    key={s.step}
                    className="rounded-lg border border-border bg-surface-subtle p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-card border border-border text-primary">
                        <s.icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="font-mono text-xs font-bold text-muted-foreground tabular-nums-tech">
                        {s.step}
                      </span>
                    </div>
                    <h4 className="font-heading text-sm font-bold text-foreground">
                      {s.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-6 text-muted-foreground">
                      {s.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
