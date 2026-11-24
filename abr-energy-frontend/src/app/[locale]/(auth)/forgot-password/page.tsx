'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { toast } from 'sonner';
import axiosInstance from '@/api/axios';
import { useLocale } from '@/i18n';

const forgotSchema = z.object({ email: z.string().email() });
type ForgotForm = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotForm) => {
    setLoading(true);
    try {
      await axiosInstance.post('/auth/password-reset/', { email: data.email });
      toast.success(t('auth.forgot_sent'));
      setSent(true);
    } catch {
      toast.error(t('auth.forgot_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      title={t('auth.forgot_title')}
      subtitle={t('auth.forgot_subtitle')}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t('auth.has_account')}{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            {t('auth.login_cta')}
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="space-y-4 rounded-lg border border-primary/20 bg-brand-soft p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-primary" aria-hidden />
          <p className="text-sm font-medium text-foreground">{t('auth.forgot_sent')}</p>
          <Link href="/login" className="inline-block text-sm font-semibold text-primary hover:underline">
            {t('auth.login_cta')}
          </Link>
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('auth.email_label')}</FormLabel>
                  <FormControl>
                    <Input type="email" dir="ltr" placeholder="your@email.com" className="h-10" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="h-10 w-full font-semibold" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('auth.forgot_cta')}
            </Button>
          </form>
        </Form>
      )}
    </AuthSplitShell>
  );
}