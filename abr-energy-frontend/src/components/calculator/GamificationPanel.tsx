'use client';

import React, { useState } from 'react';
import {
  Award,
  Sun,
  Zap,
  Layers,
  Sparkles,
  Sliders,
  CreditCard,
  Share2,
  Lock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Trophy,
} from 'lucide-react';
import { useReducedMotion, motion } from 'framer-motion';
import { useLocale } from '@/i18n';
import type { GamificationProgress } from '@/api/calculator';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  sun: Sun,
  zap: Zap,
  layers: Layers,
  sparkles: Sparkles,
  sliders: Sliders,
  'credit-card': CreditCard,
  'share-2': Share2,
  award: Award,
};

export function GamificationPanel({
  progress,
}: {
  progress: GamificationProgress | null;
}) {
  const { t, locale, isRTL } = useLocale();
  const shouldReduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  if (!progress) return null;

  const levelLabel = t(`gamification.level_${progress.level_key}`);
  const newlyUnlocked = progress.newly_unlocked || [];

  const getAchievementProgressText = (code: string, unlocked: boolean): string | null => {
    if (unlocked) return null;
    if (code === 'multi_category_explorer') {
      const current = Math.min(3, progress.explored_categories_count ?? 0);
      return `${current} / 3`;
    }
    if (code === 'system_refiner') {
      const current = Math.min(3, progress.calculations_count ?? 0);
      return `${current} / 3`;
    }
    if (code === 'first_calculation') {
      const current = Math.min(1, progress.calculations_count ?? 0);
      return `${current} / 1`;
    }
    if (code === 'energy_card_created') {
      return `${(progress.cards_created_count ?? 0) > 0 ? 1 : 0} / 1`;
    }
    if (code === 'energy_card_shared') {
      return `${(progress.cards_shared_count ?? 0) > 0 ? 1 : 0} / 1`;
    }
    return null;
  };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      data-testid="gamification-panel"
      className="card-engineering overflow-hidden p-4 sm:p-5 space-y-4"
    >
      {/* Newly Unlocked Celebration Banner */}
      {newlyUnlocked.length > 0 && (
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs"
        >
          <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300">
            <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
            <span>{t('gamification.newly_unlocked_title')}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {newlyUnlocked.map((ach) => {
              const title =
                locale === 'en'
                  ? ach.title_en || ach.title_fa
                  : locale === 'ar'
                  ? ach.title_ar || ach.title_fa
                  : ach.title_fa;
              return (
                <span
                  key={ach.code}
                  className="inline-flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-0.5 text-[11px] font-medium text-foreground border border-amber-500/20"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  {title} (+{ach.points})
                </span>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Level & Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-foreground">
                {t('gamification.level_prefix')} {progress.level}: {levelLabel}
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                {progress.total_points} {t('gamification.points_unit')}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {progress.unlocked_count} / {progress.total_achievements} {t('gamification.achievements_unlocked')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
        >
          <span>{expanded ? t('gamification.hide_achievements') : t('gamification.view_achievements')}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progress.progress_pct}%` }}
          />
        </div>
        {progress.next_level_points !== null && (
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>{progress.progress_pct}%</span>
            <span>
              {t('gamification.next_level_at')}: {progress.next_level_points} {t('gamification.points_unit')}
            </span>
          </div>
        )}
        {progress.total_points === 0 && progress.unlocked_count === 0 && (
          <p className="text-[11px] text-muted-foreground pt-1">
            {t('gamification.first_use_hint')}
          </p>
        )}
      </div>

      {/* Expandable Achievement Collection */}
      {expanded && (
        <div className="grid gap-2.5 pt-2 sm:grid-cols-2">
          {progress.achievements.map((ach) => {
            const Icon = ICON_MAP[ach.icon] || Award;
            const title =
              locale === 'en'
                ? ach.title_en || ach.title_fa
                : locale === 'ar'
                ? ach.title_ar || ach.title_fa
                : ach.title_fa;
            const desc =
              locale === 'en'
                ? ach.description_en || ach.description_fa
                : locale === 'ar'
                ? ach.description_ar || ach.description_fa
                : ach.description_fa;
            const progressText = getAchievementProgressText(ach.code, Boolean(ach.unlocked));

            return (
              <div
                key={ach.code}
                className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                  ach.unlocked
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-border/60 bg-surface-subtle/50 opacity-85'
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    ach.unlocked
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {ach.unlocked ? <Icon className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-foreground">{title}</span>
                    <span className="font-mono text-[10px] font-semibold text-primary shrink-0">
                      +{ach.points}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                  {progressText && (
                    <p className="mt-1 font-mono text-[10px] text-primary/80">
                      {t('gamification.progress_label')} {progressText}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
