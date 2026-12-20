'use client';

import { ShieldCheck, Zap, Compass, ArrowLeft, ArrowRight, Sun } from 'lucide-react';
import { useLocale, LocalizedLink } from '@/i18n';

interface AuthSplitShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthSplitShell({
  title,
  subtitle,
  children,
  footer,
}: AuthSplitShellProps) {
  const { locale, isRTL, t } = useLocale();
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const pillars =
    locale === 'fa'
      ? [
          { icon: Compass, title: 'دسترسی به محاسبات مهندسی', desc: 'ذخیره و پیگیری نتایج محاسبه نیروگاه خورشیدی' },
          { icon: Zap, title: 'مدیریت درخواست‌ها و استعلام', desc: 'مشاهده وضعیت درخواست‌های مشاوره و طراحی' },
          { icon: ShieldCheck, title: 'پورتال امن مشتریان و تیم فنی', desc: 'احراز هویت استاندارد و تفکیک سطوح دسترسی' },
        ]
      : locale === 'ar'
        ? [
            { icon: Compass, title: 'الوصول إلى الحسابات الهندسية', desc: 'حفظ ومتابعة نتائج حسابات محطات الطاقة الشمسية' },
            { icon: Zap, title: 'إدارة الطلبات والاستفسارات', desc: 'متابعة حالة طلبات الاستشارة والتصميم الهندسي' },
            { icon: ShieldCheck, title: 'بوابة آمنة للعملاء والفريق الفني', desc: 'مصادقة قياسية وصلاحيات وصول محمية' },
          ]
        : [
            { icon: Compass, title: 'Saved Engineering Calculations', desc: 'Access and track your solar plant sizing reports' },
            { icon: Zap, title: 'Inquiry & Project Tracking', desc: 'Follow consultation and engineering design requests' },
            { icon: ShieldCheck, title: 'Secure Portal Access', desc: 'Standardized authentication with role-based access' },
          ];

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-12">
      {/* Form Column */}
      <div className="card-engineering flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
        <div>
          <div className="mb-6">
            <h1 dir="auto" className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            <p dir="auto" className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          </div>
          {children}
        </div>
        {footer && <div className="mt-6 border-t border-border pt-5">{footer}</div>}
      </div>

      {/* Engineering Brand Panel (Desktop) */}
      <div className="hidden flex-col justify-between rounded-xl border border-border bg-secondary p-8 text-secondary-foreground lg:col-span-6 lg:flex">
        <div>
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/25 text-emerald-300">
                <Sun className="h-5 w-5" aria-hidden />
              </span>
              <span className="font-heading text-lg font-bold text-white">
                {t('common.site_name')}
              </span>
            </div>
            <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              PORTAL
            </span>
          </div>

          <h2 className="font-heading text-xl font-bold leading-snug text-white">
            {locale === 'fa'
              ? 'سامانه یکپارچه مهندسی و خدمات خورشیدی ابر انرژی'
              : locale === 'ar'
                ? 'منصة أبر إنيرجي المتكاملة للهندسة والخدمات الشمسية'
                : 'AbarEnergy Integrated Solar Engineering Portal'}
          </h2>

          <div className="mt-8 space-y-4">
            {pillars.map((p) => (
              <div
                key={p.title}
                className="flex items-start gap-3.5 rounded-lg border border-white/10 bg-white/5 p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/25 text-emerald-300">
                  <p.icon className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-white">{p.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-300">
          <span>{t('common.site_name')}</span>
          <LocalizedLink
            href="/"
            className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 transition-colors hover:text-white"
          >
            <span>{t('common.back_home')}</span>
            <ArrowIcon className="h-3.5 w-3.5" aria-hidden />
          </LocalizedLink>
        </div>
      </div>
    </div>
  );
}