'use client';
import { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Sun,
  Leaf,
  Zap,
  Shield,
  Globe,
  Compass,
  PackageCheck,
  HardHat,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '@/api/axios';
import { useLocale } from '@/i18n';
import type { SiteSettings } from '@/types';
import { InternalPageShell, BreadcrumbTrail } from '@/components/shared';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';

import { LocalizedLink } from '@/i18n/localized-link';
/* ---- Value Card ---- */
function ValueCard({
  icon: Icon,
  title,
  desc,
  code,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  code: string;
}) {
  return (
    <div className="card-engineering group relative flex h-full flex-col overflow-hidden p-6">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#064B2B] to-transparent opacity-70 transition-opacity group-hover:opacity-100 dark:from-[#10B981] dark:via-[#086634]"
      />
      <div className="mb-4 flex items-center justify-between">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-brand-soft text-primary">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground tabular-nums-tech">
          {code}
        </span>
      </div>
      <h3 className="font-heading mb-2 text-base font-bold text-foreground">{title}</h3>
      <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

/* ---- Story Section ---- */
function StoryBlock({
  title,
  desc,
  index,
  variant,
}: {
  title: string;
  desc: string;
  index: number;
  variant: 'solar' | 'project' | 'article';
}) {
  const { t } = useLocale();
  const isReversed = index % 2 === 1;
  const label = [t('about.story_label'), t('about.story_title_2'), t('about.story_title_3')][index];

  return (
    <div className="grid items-center gap-8 rounded-2xl border border-border/80 bg-card p-6 shadow-xs sm:p-8 md:grid-cols-12 md:gap-10">
      <div className={isReversed ? 'md:order-2 md:col-span-6' : 'md:col-span-6'}>
        <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1">
          <span className="font-mono text-xs font-bold text-primary tabular-nums-tech">
            0{index + 1}
          </span>
          <span className="text-xs font-semibold text-primary">{label}</span>
        </div>
        <h2 dir="auto" className="font-heading mb-4 text-2xl font-bold text-foreground sm:text-3xl">
          {title}
        </h2>
        <p dir="auto" className="text-sm leading-7 text-muted-foreground sm:text-base">
          {desc}
        </p>
      </div>
      <div
        className={`aspect-[16/10] overflow-hidden rounded-xl border border-border bg-surface-subtle md:col-span-6 ${
          isReversed ? 'md:order-1' : ''
        }`}
      >
        <TechnicalBlueprintPlaceholder
          variant={variant}
          tag={`SPEC-0${index + 1}`}
          title={title}
        />
      </div>
    </div>
  );
}

/* ---- Engineering Architecture Diagram Card ---- */
function EpcArchitectureCard({ locale }: { locale: string }) {
  const labels = useMemo(() => {
    if (locale === 'fa') {
      return {
        badge: 'معماری نیروگاه خورشیدی',
        pv: 'آرایه فتوولتائیک',
        dc: 'حفاظت DC',
        inv: 'اینورتر صنعتی',
        grid: 'شبکه و بار',
        pillars: ['طراحی مهندسی مطابق IEC', 'تجهیزات استاندارد Tier-1', 'پایش و نگهداری بلندمدت'],
      };
    }
    if (locale === 'ar') {
      return {
        badge: 'هندسة المحطة الشمسية',
        pv: 'مصفوفة الألواح',
        dc: 'حماية DC',
        inv: 'العاكس الصناعي',
        grid: 'الشبكة والحمل',
        pillars: ['تصميم هندسي وفق IEC', 'معدات قياسية معتمدة', 'مراقبة وصيانة مستمرة'],
      };
    }
    return {
      badge: 'SOLAR PV ARCHITECTURE',
      pv: 'PV Array',
      dc: 'DC Protection',
      inv: 'Inverter',
      grid: 'Grid / Load',
      pillars: ['IEC-Compliant Engineering', 'Standardized Tier-1 Equipment', 'Long-Term Yield O&M'],
    };
  }, [locale]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#086634]/30 bg-[#080B09] p-6 text-slate-100 shadow-lg">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -end-12 -top-12 h-44 w-44 rounded-full bg-[#086634]/25 blur-2xl"
      />

      <div className="relative z-10 mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <span dir="ltr" className="font-mono text-xs font-semibold tracking-wide text-emerald-400">
          AbarEnergy • EPC / PV
        </span>
        <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
          {labels.badge}
        </span>
      </div>

      {/* Inline SVG Power Flow Diagram */}
      <div className="relative z-10 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <svg viewBox="0 0 420 110" className="h-auto w-full" aria-hidden>
          <defs>
            <linearGradient id="epcFlowLine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#34D399" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          {/* Connection lines */}
          <line x1="88" y1="45" x2="122" y2="45" stroke="url(#epcFlowLine)" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="198" y1="45" x2="232" y2="45" stroke="url(#epcFlowLine)" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="308" y1="45" x2="342" y2="45" stroke="url(#epcFlowLine)" strokeWidth="2" strokeDasharray="4 3" />

          {/* Node 1: PV */}
          <rect x="12" y="18" width="76" height="54" rx="8" fill="#0D1912" stroke="#10B981" strokeOpacity="0.5" />
          <rect x="30" y="28" width="40" height="24" rx="2" fill="none" stroke="#34D399" strokeWidth="1.2" transform="skewX(-8)" />
          <line x1="43" y1="28" x2="43" y2="52" stroke="#34D399" strokeWidth="0.9" transform="skewX(-8)" />
          <line x1="56" y1="28" x2="56" y2="52" stroke="#34D399" strokeWidth="0.9" transform="skewX(-8)" />

          {/* Node 2: DC */}
          <rect x="122" y="18" width="76" height="54" rx="8" fill="#0D1912" stroke="#10B981" strokeOpacity="0.5" />
          <circle cx="160" cy="45" r="11" fill="none" stroke="#34D399" strokeWidth="1.4" />
          <path d="M155 45 L160 39 L160 44 L165 44 L160 51 L160 46 Z" fill="#34D399" />

          {/* Node 3: Inverter */}
          <rect x="232" y="18" width="76" height="54" rx="8" fill="#0D1912" stroke="#10B981" strokeOpacity="0.5" />
          <path d="M250 48 Q260 34 270 45 T290 42" fill="none" stroke="#34D399" strokeWidth="1.6" />

          {/* Node 4: Grid */}
          <rect x="342" y="18" width="66" height="54" rx="8" fill="#0D1912" stroke="#10B981" strokeOpacity="0.5" />
          <path d="M375 29 L365 57 M375 29 L385 57 M367 45 L383 45 M369 37 L381 37" stroke="#34D399" strokeWidth="1.3" fill="none" />
        </svg>

        <div className="mt-2 grid grid-cols-4 gap-1 text-center text-[11px] font-medium text-slate-300">
          <span>{labels.pv}</span>
          <span>{labels.dc}</span>
          <span>{labels.inv}</span>
          <span>{labels.grid}</span>
        </div>
      </div>

      <ul className="relative z-10 mt-5 space-y-2.5">
        {labels.pillars.map((pillar) => (
          <li key={pillar} className="flex items-center gap-2.5 text-xs text-slate-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
            <span>{pillar}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AboutPage() {
  const { locale, isRTL, t } = useLocale();
  const { data: settings } = useQuery<SiteSettings>({
    queryKey: ['site-settings'],
    queryFn: () => axiosInstance.get('/site-config/').then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });

  const aboutDescription = settings?.about_us?.split('.')[0] || t('home.about_lead');
  const rawCompanyName = (settings?.company_name as string) || t('home.about_title');
  const companyTitle = rawCompanyName.replace(/\b(AbrEnergy|ABRENERGY)\b/g, 'AbarEnergy');
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const epcStages = useMemo(() => {
    if (locale === 'fa') {
      return [
        { step: '01', icon: Compass, title: 'مطالعه و طراحی مهندسی', desc: 'ارزیابی مصرف، شبیه‌سازی تابش، جانمایی آرایه و نقشه‌های تک‌خطی' },
        { step: '02', icon: PackageCheck, title: 'تأمین تجهیزات استاندارد', desc: 'پنل خورشیدی، اینورتر صنعتی، سازه ساپورت مدولار و تابلو حفاظتی' },
        { step: '03', icon: HardHat, title: 'نصب، اجرا و تست تحویل', desc: 'اجرای ایمن سازه و کابل‌کشی مطابق استانداردهای برق و راه‌اندازی' },
        { step: '04', icon: Activity, title: 'پایش و نگهداری دوره‌ای', desc: 'بازرسی دوره‌ای، رصد عملکرد تولید و پشتیبانی فنی بلندمدت' },
      ];
    }
    if (locale === 'ar') {
      return [
        { step: '01', icon: Compass, title: 'الدراسة والتصميم الهندسي', desc: 'تحليل الأحمال ومحاكاة الإشعاع وتخطيط المصفوفة والمخططات الكهربائية' },
        { step: '02', icon: PackageCheck, title: 'توريد المعدات القياسية', desc: 'الألواح الشمسية والعاكسات الصناعية والهياكل الداعمة ولوحات الحماية' },
        { step: '03', icon: HardHat, title: 'التركيب والتنفيذ والاختبار', desc: 'تنفيذ آمن للهياكل والتمديدات وفق المعايير الهندسية والتشغيل' },
        { step: '04', icon: Activity, title: 'المراقبة والصيانة الدورية', desc: 'فحص دوري ومتابعة أداء الإنتاج والدعم الفني المستمر' },
      ];
    }
    return [
      { step: '01', icon: Compass, title: 'Engineering & Site Study', desc: 'Load assessment, irradiance modeling, array layout, and single-line schematics' },
      { step: '02', icon: PackageCheck, title: 'Standardized Supply', desc: 'PV modules, industrial inverters, modular support systems, and protection gear' },
      { step: '03', icon: HardHat, title: 'Execution & Commissioning', desc: 'Code-compliant mechanical and electrical installation with acceptance testing' },
      { step: '04', icon: Activity, title: 'Monitoring & O&M', desc: 'Scheduled inspection, yield tracking, and long-term technical support' },
    ];
  }, [locale]);

  return (
    <InternalPageShell>
      {/* ===== SPLIT CORPORATE HERO ===== */}
      <section className="relative overflow-hidden border-b border-border bg-surface-subtle/70 py-8 sm:py-12 md:py-14">
        <div className="container-page relative z-10">
          <BreadcrumbTrail
            trail={[
              { label: t('common.back_home'), href: '/' },
              { label: t('nav.about') },
            ]}
            className="mb-6"
          />

          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <span className="mb-3 inline-flex items-center gap-2 rounded-md border border-primary/20 bg-brand-soft px-3 py-1 text-xs font-semibold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
                {t('about.subtitle')}
              </span>
              <h1
                dir="auto"
                className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
              >
                {companyTitle}
              </h1>
              <p
                dir="auto"
                className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base"
              >
                {aboutDescription}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LocalizedLink
                  href="/contact"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-strong"
                >
                  <span>{t('about.get_in_touch')}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden />
                </LocalizedLink>
                <LocalizedLink
                  href="/projects"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-brand-soft/40"
                >
                  <span>{t('nav.projects')}</span>
                </LocalizedLink>
              </div>
            </div>

            <div className="lg:col-span-5">
              <EpcArchitectureCard locale={locale} />
            </div>
          </div>
        </div>
      </section>

      {/* ===== COMPANY VALUES ===== */}
      <section className="section-padding border-b border-border">
        <div className="container-page">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="mb-2 inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                {t('about.values_label')}
              </span>
              <h2 className="font-heading mt-2 text-2xl font-bold text-foreground sm:text-3xl">
                {t('about.values_title')}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t('about.values_desc')}
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <ValueCard
              code="01"
              icon={Sun}
              title={t('about.value_clean_energy')}
              desc={t('about.value_clean_energy_desc')}
            />
            <ValueCard
              code="02"
              icon={Zap}
              title={t('about.value_innovation')}
              desc={t('about.value_innovation_desc')}
            />
            <ValueCard
              code="03"
              icon={Leaf}
              title={t('about.value_sustainability')}
              desc={t('about.value_sustainability_desc')}
            />
            <ValueCard
              code="04"
              icon={Shield}
              title={t('about.value_reliability')}
              desc={t('about.value_reliability_desc')}
            />
          </div>
        </div>
      </section>

      {/* ===== EPC WORKFLOW PIPELINE ===== */}
      <section className="section-padding border-b border-border bg-surface-subtle">
        <div className="container-page">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase text-primary">
                EPC WORKFLOW
              </p>
              <h2 className="font-heading mt-1 text-2xl font-bold text-foreground sm:text-3xl">
                {locale === 'fa'
                  ? 'فرآیند یکپارچه مهندسی، تأمین و اجرا'
                  : locale === 'ar'
                    ? 'سير العمل الهندسة والتوريد والتنفيذ'
                    : 'Integrated EPC Delivery Process'}
              </h2>
            </div>
            <span className="rounded-md border border-primary/20 bg-brand-soft px-3 py-1 font-mono text-xs font-semibold text-primary">
              4 STAGES
            </span>
          </div>

          <div className="relative">
            {/* Horizontal connector line on desktop */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-12 top-11 hidden h-[2px] border-t-2 border-dashed border-primary/25 lg:block"
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {epcStages.map((s) => (
                <div key={s.step} className="card-engineering relative z-10 flex flex-col p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-brand-soft text-primary shadow-2xs">
                      <s.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="rounded-md bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary tabular-nums-tech">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="font-heading text-base font-bold text-foreground">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== STORY BLOCKS ===== */}
      <section className="section-padding border-b border-border">
        <div className="container-page space-y-8">
          <StoryBlock
            index={0}
            variant="solar"
            title={t('about.story_title_1')}
            desc={t('about.story_desc_1')}
          />
          <StoryBlock
            index={1}
            variant="project"
            title={t('about.story_title_2')}
            desc={t('about.story_desc_2')}
          />
          <StoryBlock
            index={2}
            variant="article"
            title={t('about.story_title_3')}
            desc={t('about.story_desc_3')}
          />
        </div>
      </section>

      {/* ===== IMPACT SECTION ===== */}
      <section className="section-padding border-b border-border bg-surface-subtle">
        <div className="container-page">
          <div className="mb-10 max-w-2xl">
            <span className="mb-2 inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
              {t('about.impact_label')}
            </span>
            <h2 className="font-heading mt-2 text-2xl font-bold text-foreground sm:text-3xl">
              {t('about.impact_title')}
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: Leaf, title: t('about.impact_environmental'), desc: t('about.impact_environmental_desc') },
              { icon: Zap, title: t('about.impact_technology'), desc: t('about.impact_technology_desc') },
              { icon: Globe, title: t('about.impact_future'), desc: t('about.impact_future_desc') },
            ].map((item, i) => (
              <div key={i} className="card-engineering h-full p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-brand-soft text-primary">
                  <item.icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="font-heading mb-2 text-base font-bold text-foreground">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CORPORATE CTA ===== */}
      <section className="section-padding">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-2xl border border-[#086634]/30 bg-[#080B09] p-8 text-slate-100 shadow-lg sm:p-12">
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -end-16 -bottom-16 h-56 w-56 rounded-full bg-[#086634]/25 blur-3xl"
            />
            <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <span dir="ltr" className="mb-2 inline-block font-mono text-xs font-semibold text-emerald-400">
                  AbarEnergy • EPC SOLUTIONS
                </span>
                <h2 className="font-heading text-2xl font-bold text-white sm:text-3xl">
                  {t('about.cta_title')}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {t('about.cta_desc')}
                </p>
              </div>
              <LocalizedLink
                href="/contact"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[#086634] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#064B2B]"
              >
                <span>{t('contact.title')}</span>
                <ArrowIcon className="h-4 w-4" aria-hidden />
              </LocalizedLink>
            </div>
          </div>
        </div>
      </section>
    </InternalPageShell>
  );
}
