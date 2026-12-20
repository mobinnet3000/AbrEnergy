'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { toast } from 'sonner';
import axiosInstance from '@/api/axios';
import { useAuthStore } from '@/stores/auth-store';
import { canAccessAdminShell } from '@/lib/admin-permissions';
import { useLocale, LocalizedLink } from '@/i18n';

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const { t, locale } = useLocale();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res = await axiosInstance.post('/auth/login/', data);
      const { user } = res.data;
      setAuth(user);
      toast.success(t('auth.login_success') || 'Welcome back!');
      if (canAccessAdminShell(user.role)) router.push(`/${locale}/admin`);
      else router.push(`/${locale}/dashboard`);
    } catch {
      toast.error(t('auth.login_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      title={t('auth.login_title')}
      subtitle={t('auth.login_subtitle')}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t('auth.no_account')}{' '}
          <LocalizedLink href="/register" className="font-semibold text-primary hover:underline">
            {t('common.register')}
          </LocalizedLink>
        </p>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.email_label')}</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    dir="ltr"
                    placeholder="your@email.com"
                    className="h-10"
                    {...field}
                  />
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
                <div className="flex items-center justify-between gap-2">
                  <FormLabel>{t('auth.password_label')}</FormLabel>
                  <span
                    aria-disabled="true"
                    className="text-xs text-muted-foreground/80"
                    title={t('auth.forgot_unavailable_title')}
                  >
                    {t('auth.forgot_title')} ({t('common.unavailable') || 'Unavailable'})
                  </span>
                </div>
                <div className="relative" dir="ltr">
                  <FormControl>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      placeholder="••••••••"
                      className="h-10 pe-10"
                      {...field}
                    />
                  </FormControl>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide' : 'Show'}
                    className="absolute inset-y-0 end-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="h-10 w-full font-semibold" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('auth.login_cta')}
          </Button>
        </form>
      </Form>
    </AuthSplitShell>
  );
}