'use client';
import { AlertCircle } from 'lucide-react';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { useLocale, LocalizedLink } from '@/i18n';

export default function ForgotPasswordPage() {
  const { t } = useLocale();

  return (
    <AuthSplitShell
      title={t('auth.forgot_title')}
      subtitle={t('auth.forgot_subtitle')}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t('auth.has_account')}{' '}
          <LocalizedLink href="/login" className="font-semibold text-primary hover:underline">
            {t('auth.login_cta')}
          </LocalizedLink>
        </p>
      }
    >
      <div
        role="status"
        data-testid="password-reset-unavailable"
        className="space-y-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-6 text-center"
      >
        <AlertCircle className="mx-auto h-10 w-10 text-amber-600" aria-hidden />
        <p className="text-sm font-semibold text-foreground">{t('auth.forgot_unavailable_title')}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{t('auth.forgot_unavailable_body')}</p>
        <LocalizedLink
          href="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          {t('auth.back_to_login')}
        </LocalizedLink>
      </div>
    </AuthSplitShell>
  );
}
