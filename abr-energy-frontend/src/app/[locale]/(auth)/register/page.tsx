'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { toast } from 'sonner';
import axiosInstance from '@/api/axios';
import { useAuthStore } from '@/stores/auth-store';
import { useLocale, LocalizedLink } from '@/i18n';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  password_confirm: z.string().min(8),
  full_name: z.string().min(2),
}).refine((d) => d.password === d.password_confirm, {
  message: 'Passwords do not match',
  path: ['password_confirm'],
});
type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const { t, locale } = useLocale();
  const [loading, setLoading] = useState(false);

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', password_confirm: '', full_name: '' },
  });

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    try {
      const res = await axiosInstance.post('/auth/register/', data);
      setAuth(res.data.user);
      toast.success(t('auth.register_success'));
      router.push(`/${locale}/dashboard`);
    } catch {
      toast.error(t('auth.register_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      title={t('auth.register_title')}
      subtitle={t('auth.register_subtitle')}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t('auth.has_account')}{' '}
          <LocalizedLink href="/login" className="font-semibold text-primary hover:underline">
            {t('auth.login_cta')}
          </LocalizedLink>
        </p>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.full_name')}</FormLabel>
                <FormControl>
                  <Input placeholder="John Doe" className="h-10" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.password_label')}</FormLabel>
                <FormControl>
                  <Input type="password" dir="ltr" placeholder="••••••••" className="h-10" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password_confirm"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.confirm_password')}</FormLabel>
                <FormControl>
                  <Input type="password" dir="ltr" placeholder="••••••••" className="h-10" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="h-10 w-full font-semibold" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('auth.register_cta')}
          </Button>
        </form>
      </Form>
    </AuthSplitShell>
  );
}