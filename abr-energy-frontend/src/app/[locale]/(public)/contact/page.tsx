'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Phone, Mail, MapPin, Send, Loader2, Shield, Sparkles, Wrench, Leaf } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { InternalPageShell, InternalPageHeader } from '@/components/shared';
import { useLocale } from '@/i18n';
import axiosInstance from '@/api/axios';
import type { SiteSettings } from '@/types';

const normalizePersianDigits = (str: string) => {
  const map: Record<string, string> = {
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  };
  return str.replace(/[۰-۹٠-٩]/g, (char) => map[char] || char);
};

const contactSchema = z.object({
  full_name: z.string().min(2, 'لطفاً نام و نام خانوادگی را وارد کنید'),
  email: z.string().email('لطفاً یک ایمیل معتبر وارد کنید'),
  phone: z.string().refine((val) => {
    const cleaned = normalizePersianDigits(val).replace(/[\s\-\(\)]+/g, '');
    const digits = cleaned.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15;
  }, 'لطفاً شماره تماس معتبر وارد کنید'),
  subject: z.string().optional(),
  message: z.string().min(5, 'متن پیام باید حداقل ۵ نویسه باشد'),
  request_type: z.string(),
});
type ContactForm = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const { t } = useLocale();
  const [loading, setLoading] = useState(false);
  const { data: settings } = useQuery<SiteSettings>({
    queryKey: ['site-settings'],
    queryFn: () => axiosInstance.get('/site-config/').then((response) => response.data),
    staleTime: 5 * 60 * 1000,
  });

  // Only render contact details the CMS actually provides. The public page
  // must not invent a phone number, email address, office, or working hours.
  const contactOptions = [
    settings?.phone_number
      ? { icon: Phone, title: t('contact.phone_label'), value: settings.phone_number }
      : null,
    settings?.phone_number_2
      ? { icon: Phone, title: t('contact.phone_label'), value: settings.phone_number_2 }
      : null,
    settings?.email
      ? { icon: Mail, title: t('contact.email_label'), value: settings.email }
      : null,
    settings?.address
      ? { icon: MapPin, title: t('contact.address_label'), value: settings.address }
      : null,
  ].filter((option): option is NonNullable<typeof option> => option !== null);

  const form = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    defaultValues: { request_type: 'contact', full_name: '', email: '', phone: '', subject: '', message: '' },
  });

  const onSubmit = async (data: ContactForm) => {
    setLoading(true);
    try {
      const normalizedPayload = {
        ...data,
        full_name: data.full_name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: normalizePersianDigits(data.phone).replace(/[\s\-\(\)]+/g, ''),
        message: data.message.trim(),
        subject: data.subject?.trim() || '',
      };
      await axiosInstance.post('/contact/', normalizedPayload);
      toast.success(t('contact.success'));
      form.reset({ request_type: 'contact', full_name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err: unknown) {
      // Preserve form values on failure
      const apiErr = err as { response?: { data?: { errors?: Record<string, string[]>; detail?: string } } };
      const fieldErrors = apiErr.response?.data?.errors;
      const detail = apiErr.response?.data?.detail;
      if (fieldErrors) {
        const firstField = Object.keys(fieldErrors)[0];
        const errorMsg = fieldErrors[firstField]?.[0] || t('contact.error');
        toast.error(errorMsg);
      } else if (detail) {
        toast.error(detail);
      } else {
        toast.error(t('contact.error'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <InternalPageShell>
      {/* Header */}
      <section className="relative overflow-hidden bg-surface-subtle/60">
        <div className="container-page relative z-10">
          <InternalPageHeader
            breadcrumbs={[
              { label: t('common.back_home'), href: '/' },
              { label: t('contact.title') },
            ]}
            eyebrow={t('contact.get_in_touch')}
            title={t('contact.title')}
            subtitle={t('contact.subtitle')}
          />
        </div>
      </section>

      {/* Main Content */}
      <section className="section-padding">
        <div className="container-page">
          <div className="grid items-start gap-8 md:gap-12 lg:grid-cols-5">
            {/* Contact Options */}
            <div className="space-y-4 lg:col-span-2">
              {contactOptions.length === 0 ? (
                <div className="card-engineering p-6">
                  <MapPin className="mb-3 h-5 w-5 text-primary" />
                  <p className="text-sm leading-7 text-muted-foreground">{t('contact.details_unavailable')}</p>
                </div>
              ) : (
                contactOptions.map((opt, i) => (
                  <div
                    key={i}
                    className="card-engineering flex items-start gap-4 p-5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                      <opt.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{opt.title}</p>
                      <p className="mt-1 break-words text-sm font-semibold text-foreground" dir="auto">
                        {opt.value}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Form */}
            <div className="lg:col-span-3">
              <div className="card-engineering p-6 md:p-8">
                <h2 className="font-heading mb-6 text-lg font-bold text-foreground">
                  {t('contact.form_title')}
                </h2>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="full_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-foreground">{t('contact.full_name')}</FormLabel>
                            <FormControl>
                              <Input className="h-10 bg-card border-input text-foreground" {...field} />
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
                            <FormLabel className="text-xs text-foreground">{t('contact.email')}</FormLabel>
                            <FormControl>
                              <Input type="email" dir="ltr" className="h-10 bg-card border-input text-foreground" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-foreground">{t('contact.phone')}</FormLabel>
                            <FormControl>
                              <Input dir="ltr" className="h-10 bg-card border-input text-foreground" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="request_type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs text-foreground">{t('contact.request_type')}</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="h-10 w-full bg-card border-input text-foreground">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="contact">{t('contact.general')}</SelectItem>
                                <SelectItem value="consultation">{t('contact.consultation')}</SelectItem>
                                <SelectItem value="design_request">{t('contact.design_request')}</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="subject"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-foreground">{t('contact.subject')}</FormLabel>
                          <FormControl>
                            <Input className="h-10 bg-card border-input text-foreground" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-foreground">{t('contact.message')}</FormLabel>
                          <FormControl>
                            <Textarea rows={5} className="bg-card border-input text-foreground" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="h-11 w-full bg-primary font-semibold text-primary-foreground transition-colors hover:bg-brand-strong"
                      disabled={loading}
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="me-2 h-4 w-4" /> {t('contact.send')}
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="section-padding border-t border-border bg-surface-subtle">
        <div className="container-page">
          <div className="mb-10 text-center">
            <p className="mb-2 text-xs font-semibold uppercase text-primary">{t('contact.trust_label')}</p>
            <h2 className="font-heading text-2xl font-bold text-foreground md:text-3xl">{t('contact.trust_title')}</h2>
          </div>
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
            {[
              { icon: Shield, title: t('services.advantage_reliability'), desc: t('services.advantage_reliability_desc') },
              { icon: Sparkles, title: t('services.advantage_efficiency'), desc: t('services.advantage_efficiency_desc') },
              { icon: Wrench, title: t('services.step_optimization'), desc: t('services.step_optimization_desc') },
              { icon: Leaf, title: t('services.advantage_sustainability'), desc: t('services.advantage_sustainability_desc') },
            ].map((s, i) => (
              <div key={i} className="card-engineering h-full p-5 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="font-heading text-sm font-bold text-foreground">{s.title}</p>
                <p className="mt-1.5 text-xs leading-6 text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-padding border-t border-border">
        <div className="container-page mx-auto max-w-3xl">
          <div className="mb-10 text-center">
            <p className="mb-2 text-xs font-semibold uppercase text-primary">{t('contact.faq_label')}</p>
            <h2 className="font-heading text-2xl font-bold text-foreground md:text-3xl">{t('contact.faq_title')}</h2>
          </div>
          <div className="space-y-3">
            {[
              { q: t('contact.faq_q1'), a: t('contact.faq_a1') },
              { q: t('contact.faq_q2'), a: t('contact.faq_a2') },
              { q: t('contact.faq_q3'), a: t('contact.faq_a3') },
              { q: t('contact.faq_q4'), a: t('contact.faq_a4') },
            ].map((faq, i) => (
              <details key={i} className="card-engineering group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground">
                  <span>{faq.q}</span>
                  <span className="font-mono text-base text-primary transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </InternalPageShell>
  );
}
