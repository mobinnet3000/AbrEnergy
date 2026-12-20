'use client';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, User, Mail, Phone, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { PageHeader } from '@/components/shared';
import { useUpdateProfile, useChangePassword } from '@/hooks/use-api';
import { toast } from 'sonner';
import { useLocale, localizeHref } from '@/i18n';

const profileSchema = z.object({
  full_name: z.string().min(2),
  phone_number: z.string().optional(),
  bio: z.string().optional(),
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  old_password: z.string().min(1),
  new_password: z.string().min(8),
});
type PasswordForm = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const router = useRouter();
  const { t, locale } = useLocale();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    values: {
      full_name: user?.full_name || '',
      phone_number: user?.phone_number || '',
      bio: user?.bio || '',
    },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      old_password: '',
      new_password: '',
    },
  });

  const onProfile = (data: ProfileForm) => {
    updateProfile.mutate(data, {
      onSuccess: () => toast.success(t('dashboard.profile_updated')),
      onError: () => toast.error(t('dashboard.profile_update_failed')),
    });
  };

  const onChangePassword = (data: PasswordForm) => {
    changePassword.mutate(data, {
      onSuccess: () => {
        toast.success(t('dashboard.password_changed'));
        passwordForm.reset();
        router.push(localizeHref('/login', locale));
      },
      onError: () => toast.error(t('dashboard.password_change_failed')),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dashboard.profile')}
        description={t('dashboard.account_summary')}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="border-border/80 bg-card shadow-xs lg:col-span-4">
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
              <User className="h-4 w-4 text-primary" />
              {t('dashboard.account_summary')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 font-mono text-base font-bold text-primary">
                {(user?.full_name || user?.email || 'U').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{user?.full_name || '—'}</p>
                <Badge variant="outline" className="mt-1 font-mono text-[11px] uppercase">
                  {user?.role?.replace(/_/g, ' ') || 'customer'}
                </Badge>
              </div>
            </div>
            <div className="space-y-2.5 border-t border-border/60 pt-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-mono">{user?.email}</span>
              </div>
              {user?.phone_number && (
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-mono" dir="ltr">
                    {user.phone_number}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card shadow-xs lg:col-span-8">
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="font-heading text-base font-semibold">
              {t('dashboard.edit_profile')}
            </CardTitle>
            <CardDescription className="text-xs">{t('dashboard.welcome_subtitle')}</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <Form {...profileForm}>
              <form onSubmit={profileForm.handleSubmit(onProfile)} className="space-y-4">
                <FormField
                  control={profileForm.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('dashboard.full_name')}</FormLabel>
                      <FormControl>
                        <Input {...field} dir="auto" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="phone_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('dashboard.phone')}</FormLabel>
                      <FormControl>
                        <Input {...field} dir="ltr" className="font-mono" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('dashboard.bio')}</FormLabel>
                      <FormControl>
                        <Textarea rows={3} {...field} dir="auto" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={updateProfile.isPending}>
                    {updateProfile.isPending && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                    {t('dashboard.save_changes')}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card shadow-xs lg:col-span-12">
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
              <KeyRound className="h-4 w-4 text-primary" />
              {t('dashboard.change_password')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <Form {...passwordForm}>
              <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={passwordForm.control}
                  name="old_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('dashboard.old_password')}</FormLabel>
                      <FormControl>
                        <Input type="password" dir="ltr" data-testid="old-password-input" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={passwordForm.control}
                  name="new_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('dashboard.new_password')}</FormLabel>
                      <FormControl>
                        <Input type="password" dir="ltr" data-testid="new-password-input" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end pt-2 md:col-span-2">
                  <Button type="submit" data-testid="change-password-submit" disabled={changePassword.isPending}>
                    {changePassword.isPending && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                    {t('dashboard.change_password')}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
