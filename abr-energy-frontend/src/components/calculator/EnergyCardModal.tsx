'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Download,
  Share2,
  Copy,
  Check,
  RefreshCw,
  ShieldOff,
  Loader2,
  Phone,
  Lock,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { useLocale } from '@/i18n';
import {
  energyCardApi,
  type EnergyCardOwner,
  type GamificationProgress,
} from '@/api/calculator';
import { EnergyCardVisual } from './EnergyCardVisual';

import { LocalizedLink } from '@/i18n/localized-link';
const IRAN_PHONE_RE = /^09\d{9}$/;

export function EnergyCardModal({
  open,
  onOpenChange,
  card,
  onCardUpdated,
  onGamificationUpdated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card: EnergyCardOwner | null;
  onCardUpdated: (card: EnergyCardOwner) => void;
  onGamificationUpdated?: (progress: GamificationProgress) => void;
}) {
  const { t, locale, isRTL } = useLocale();
  const [displayName, setDisplayName] = useState(card?.display_name || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneConsent, setPhoneConsent] = useState(Boolean(card?.phone_consent));
  const [sharingConsent, setSharingConsent] = useState(Boolean(card?.sharing_consent));
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(card?.active_share_token ?? null);

  if (!card) return null;

  const activeToken = shareToken ?? card.active_share_token ?? null;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const sharePath = activeToken
    ? `/${locale}/energy-card/${activeToken}`
    : null;
  const shareUrl = sharePath && origin ? `${origin}${sharePath}` : sharePath;

  const validatePhoneAndConsent = (requireSharing: boolean): boolean => {
    if (!IRAN_PHONE_RE.test(phoneNumber.trim())) {
      toast.error(t('energy_card.invalid_phone'));
      return false;
    }
    if (!phoneConsent) {
      toast.error(t('energy_card.phone_consent_required'));
      return false;
    }
    if (requireSharing && !sharingConsent) {
      toast.error(t('energy_card.sharing_consent_required'));
      return false;
    }
    return true;
  };

  const handlePublish = async () => {
    if (!validatePhoneAndConsent(true)) return;
    setSubmitting(true);
    try {
      const res = await energyCardApi.publishCard(card.id, {
        phone_number: phoneNumber.trim(),
        phone_consent: true,
        sharing_consent: true,
        display_name: displayName.trim(),
      });
      setShareToken(res.share_token);
      onCardUpdated({ ...res.card, active_share_token: res.share_token });
      if (onGamificationUpdated && res.gamification) {
        onGamificationUpdated({ ...res.gamification, newly_unlocked: res.newly_unlocked });
      }
      toast.success(t('energy_card.published_success'));
    } catch {
      toast.error(t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await energyCardApi.downloadPng(card.id, {
        lang: (locale === 'en' || locale === 'ar' ? locale : 'fa'),
        share_token: activeToken || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AbarEnergy_Card.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(t('energy_card.download_success'));
    } catch {
      toast.error(t('common.error'));
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success(t('energy_card.link_copied'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t('common.error'));
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: t('energy_card.share_title'),
        text: t('energy_card.share_text'),
        url: shareUrl,
      });
    } catch {
      // User cancelled native share sheet
    }
  };

  const handleRevoke = async () => {
    setSubmitting(true);
    try {
      const res = await energyCardApi.revokeCard(card.id);
      setShareToken(null);
      onCardUpdated({ ...res.card, active_share_token: null });
      toast.success(t('energy_card.revoked_success'));
    } catch {
      toast.error(t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegenerate = async () => {
    setSubmitting(true);
    try {
      const res = await energyCardApi.regenerateToken(card.id);
      setShareToken(res.share_token);
      onCardUpdated({ ...res.card, active_share_token: res.share_token });
      toast.success(t('energy_card.regenerated_success'));
    } catch {
      toast.error(t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={isRTL ? 'rtl' : 'ltr'}
        className="glass-premium max-h-[92vh] max-w-3xl overflow-y-auto border border-emerald-500/25 bg-background/95 backdrop-blur-xl shadow-2xl p-5 sm:p-7"
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            {t('energy_card.modal_title')}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t('energy_card.modal_subtitle')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Live Energy Card Preview */}
          <EnergyCardVisual
            card={{ ...card, display_name: displayName || card.display_name }}
            shareUrl={card.is_public ? shareUrl : null}
            compact
          />

          {/* Phone & Consent Form */}
          <div className="rounded-2xl border border-border/70 bg-card/80 p-4 space-y-4 backdrop-blur-md">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ec-display-name" className="text-xs font-medium">
                  {t('energy_card.display_name_label')}
                </Label>
                <Input
                  id="ec-display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('energy_card.display_name_placeholder')}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ec-phone-number" className="text-xs font-medium flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  {t('energy_card.phone_label')}
                </Label>
                <Input
                  id="ec-phone-number"
                  type="tel"
                  dir="ltr"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="09123456789"
                  className="h-9 font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  {t('energy_card.phone_required_for_share_only')}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={phoneConsent}
                  onChange={(e) => setPhoneConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-emerald-600"
                />
                <span className="text-muted-foreground leading-relaxed">
                  {t('energy_card.phone_consent_text')}
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sharingConsent}
                  onChange={(e) => setSharingConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-emerald-600"
                />
                <span className="text-muted-foreground leading-relaxed">
                  {t('energy_card.sharing_consent_text')}
                </span>
              </label>

              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                {t('energy_card.privacy_notice')}
              </p>
            </div>

            {/* Primary Actions: Download PNG & Publish/Share */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownload}
                disabled={downloading || submitting}
                className="gap-2 border-primary/30 text-primary hover:bg-brand-soft"
              >
                {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {t('energy_card.download_png')}
              </Button>

              <Button
                type="button"
                onClick={handlePublish}
                disabled={submitting || downloading}
                className="gap-2 bg-primary text-primary-foreground hover:bg-brand-strong"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
                {card.is_public ? t('energy_card.update_share_link') : t('energy_card.publish_and_share')}
              </Button>
            </div>
          </div>

          {/* Active Share Link Controls */}
          {card.is_public && shareUrl && sharePath && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {t('energy_card.public_link_active')}
                </span>
                <LocalizedLink
                  href={sharePath}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  {t('energy_card.open_public_page')}
                  <ExternalLink className="h-3.5 w-3.5" />
                </LocalizedLink>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  readOnly
                  dir="ltr"
                  value={shareUrl}
                  className="h-9 flex-1 font-mono text-xs bg-background"
                />
                <Button type="button" size="sm" variant="outline" onClick={handleCopyLink} className="gap-1.5">
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {t('energy_card.copy_link')}
                </Button>
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <Button type="button" size="sm" variant="outline" onClick={handleNativeShare} className="gap-1.5">
                    <Share2 className="h-3.5 w-3.5" />
                    {t('energy_card.native_share')}
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleRegenerate}
                  disabled={submitting}
                  className="gap-1.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t('energy_card.regenerate_token')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleRevoke}
                  disabled={submitting}
                  className="gap-1.5 text-xs text-destructive hover:text-destructive"
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  {t('energy_card.revoke_sharing')}
                </Button>
              </div>
            </div>
          )}

          {card.is_public && !shareUrl && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
              <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                {t('energy_card.public_link_active_hidden')}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRegenerate}
                  disabled={submitting}
                  className="gap-1.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t('energy_card.regenerate_token')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleRevoke}
                  disabled={submitting}
                  className="gap-1.5 text-xs text-destructive hover:text-destructive"
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  {t('energy_card.revoke_sharing')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
