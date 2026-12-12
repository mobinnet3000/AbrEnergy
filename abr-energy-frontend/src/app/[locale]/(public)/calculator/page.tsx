'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Sun,
  Calculator,
  Loader2,
  Zap,
  BatteryCharging,
  Sparkles,
  Layers,
  MapPin,
  Check,
  Star,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { InternalPageShell, InternalPageHeader } from '@/components/shared';
import { useLocale, type Locale } from '@/i18n';
import axiosInstance from '@/api/axios';
import {
  energyCardApi,
  type ProvinceItem,
  type CityItem,
  type ApplianceItem as CatalogApplianceItem,
  type ApplianceCategoryItem,
  type GamificationProgress,
} from '@/api/calculator';
import {
  ApplianceCatalogGrid,
  SelectedAppliancesList,
  LiveEnergySummary,
  CustomApplianceDialog,
  type SelectedAppliance,
} from '@/components/calculator';

const IsometricBuilding = dynamic(
  () => import('@/components/calculator/isometric/IsometricBuilding').then((m) => m.IsometricBuilding),
  { ssr: false },
);
import {
  getLocalizedApplianceName,
  getLocalizedCategoryLabel,
  getLocalizedVariantLabel,
} from '@/components/calculator/catalog-i18n';
import {
  resolveCatalogApplianceMeta,
  restoreAppliancesFromHistory,
} from '@/components/calculator/isometric/applianceRepresentation';
import type { CalculationHistoryDetail } from '@/api/calculator';

function getPresetCatalogTexts(locale: Locale) {
  if (locale === 'en') {
    return {
      fridgeName: 'Refrigerator & Freezer',
      fridgeVariant: 'Combo 14–18 cu ft',
      fridgeCategory: 'Refrigeration',
      ledName: 'LED Lighting',
      ledHighName: 'Extended LED Lighting',
      ledVariant: '15W LED Bulb',
      ledCategory: 'Lighting',
      tvName: 'TV & Audio',
      tvVariant: '43-inch LED',
      tvCategory: 'Display & Audio',
      pumpName: 'Home Water Pump',
      pumpVariant: '1 HP Water Pump',
      pumpCategory: 'Pumps & Machinery',
      freezerName: 'Chest Freezer',
      freezerVariant: '200W Home Freezer',
      acName: 'Air Conditioner (Split)',
      acVariant: '12,000 BTU Inverter Split',
      acCategory: 'Cooling & Heating',
    };
  }
  if (locale === 'ar') {
    return {
      fridgeName: 'ثلاجة ومجمد',
      fridgeVariant: 'كومبو ١٤ إلى ١٨ قدم',
      fridgeCategory: 'التبريد والثلاجات',
      ledName: 'إضاءة LED',
      ledHighName: 'إضاءة LED موسعة',
      ledVariant: 'مصباح LED ١٥ واط',
      ledCategory: 'الإضاءة',
      tvName: 'تلفاز وصوتيات',
      tvVariant: 'شاشة LED ٤٣ بوصة',
      tvCategory: 'الصوتيات والمرئيات',
      pumpName: 'مضخة مياه منزلية',
      pumpVariant: 'مضخة مياه ١ حصان',
      pumpCategory: 'المضخات والمعدات',
      freezerName: 'مجمد صندوقي',
      freezerVariant: 'مجمد منزلي ٢٠٠ واط',
      acName: 'مكيف هواء (سبليت)',
      acVariant: 'سبليت إنفرتر ١٢٠٠٠',
      acCategory: 'التبريد والتكييف',
    };
  }
  return {
    fridgeName: 'یخچال و فریزر',
    fridgeVariant: 'کمبی ۱۴ تا ۱۸ فوت',
    fridgeCategory: 'برودتی و یخچال',
    ledName: 'روشنایی LED',
    ledHighName: 'روشنایی LED گسترده',
    ledVariant: 'لامپ LED ۱۵ وات',
    ledCategory: 'روشنایی',
    tvName: 'تلویزیون و صوتی',
    tvVariant: 'LED ۴۳ اینچ',
    tvCategory: 'صوتی و تصویری',
    pumpName: 'پمپ آب خانگی',
    pumpVariant: 'پمپ آب ۱ اسب',
    pumpCategory: 'پمپ و تجهیزات',
    freezerName: 'فریزر صندوقی',
    freezerVariant: 'فریزر خانگی ۲۰۰ وات',
    acName: 'کولر گازی (اسپلیت)',
    acVariant: 'اسپلیت اینورتر ۱۲۰۰۰',
    acCategory: 'سرمایش و گرمایش',
  };
}

function getInitialSelectedAppliances(locale: Locale): SelectedAppliance[] {
  const txt = getPresetCatalogTexts(locale);
  return [
    {
      id: '1',
      name: txt.fridgeName,
      variantName: txt.fridgeVariant,
      categorySlug: 'refrigeration',
      categoryName: txt.fridgeCategory,
      icon: 'refrigerator',
      power_w: 150,
      quantity: 1,
      usage_hours: 24,
      zone: 'kitchen',
    },
    {
      id: '2',
      name: txt.ledName,
      variantName: txt.ledVariant,
      categorySlug: 'lighting',
      categoryName: txt.ledCategory,
      icon: 'lighting',
      power_w: 15,
      quantity: 6,
      usage_hours: 6,
      zone: 'living',
    },
    {
      id: '3',
      name: txt.tvName,
      variantName: txt.tvVariant,
      categorySlug: 'display-audio',
      categoryName: txt.tvCategory,
      icon: 'tv',
      power_w: 80,
      quantity: 1,
      usage_hours: 5,
      zone: 'living',
    },
    {
      id: '4',
      name: txt.pumpName,
      variantName: txt.pumpVariant,
      categorySlug: 'pumps-machinery',
      categoryName: txt.pumpCategory,
      icon: 'pump',
      power_w: 550,
      quantity: 1,
      usage_hours: 1,
      zone: 'utility',
    },
  ];
}

function hydrateApplianceFromCatalog(
  item: SelectedAppliance,
  catalog: CatalogApplianceItem[],
  locale: Locale = 'fa',
): SelectedAppliance {
  if (item.custom_power_allowed || catalog.length === 0) return item;
  const match = item.catalogId
    ? catalog.find((c) => c.id === item.catalogId)
    : catalog.find(
        (c) =>
          c.name === item.name ||
          (c.name_en && c.name_en === item.name) ||
          (item.categorySlug &&
            c.category_detail?.slug === item.categorySlug &&
            c.name.includes(item.name.split(' ')[0])) ||
          (item.categorySlug && c.category_detail?.slug === item.categorySlug),
      );
  if (!match) return item;

  const matchedVariant =
    (item.variantId ? match.variants?.find((v) => v.id === item.variantId) : undefined) ||
    match.variants?.find(
      (v) =>
        v.name === item.variantName ||
        (item.variantName && v.name.includes(item.variantName)) ||
        (v.power_w !== null && Number(v.power_w) === item.power_w),
    ) ||
    match.variants?.[0];

  const resolvedPower =
    matchedVariant && matchedVariant.power_w !== null
      ? Number(matchedVariant.power_w)
      : match.default_power_w !== null
        ? Number(match.default_power_w)
        : item.power_w;

  const rawMin = matchedVariant?.min_daily_hours ?? match.min_daily_hours;
  const rawMax = matchedVariant?.max_daily_hours ?? match.max_daily_hours;
  const minHours =
    rawMin !== null && rawMin !== undefined ? Math.max(0.1, Number(rawMin)) : (item.min_hours ?? 0.1);
  const maxHours =
    rawMax !== null && rawMax !== undefined ? Math.min(24, Number(rawMax)) : (item.max_hours ?? 24);
  const safeHours = Math.min(maxHours, Math.max(minHours, item.usage_hours));

  const localizedName =
    locale === 'fa' ? item.name || match.name : getLocalizedApplianceName(match, locale);
  const localizedCat =
    locale === 'fa'
      ? item.categoryName || match.category_detail?.name || ''
      : getLocalizedCategoryLabel(match.category_detail, match.effective_category, locale) ||
        item.categoryName;
  const localizedVariant =
    locale === 'fa'
      ? matchedVariant?.name || item.variantName
      : item.variantName || (matchedVariant ? getLocalizedVariantLabel(matchedVariant, locale) : undefined);

  const { iconKey, zone } = resolveCatalogApplianceMeta(match, matchedVariant);

  return {
    ...item,
    name: localizedName,
    categorySlug: match.category_detail?.slug || item.categorySlug,
    categoryName: localizedCat,
    icon: iconKey,
    zone,
    catalogId: match.id,
    variantId: matchedVariant?.id ?? undefined,
    variantName: localizedVariant,
    power_w: resolvedPower,
    usage_hours: safeHours,
    default_hours: item.default_hours ?? safeHours,
    min_hours: minHours,
    max_hours: maxHours,
  };
}

function buildApplianceRequestPayload(a: SelectedAppliance): Record<string, unknown> {
  if (a.catalogId) {
    return {
      appliance_id: a.catalogId,
      variant_id: a.variantId ?? null,
      quantity: a.quantity,
      usage_hours: a.usage_hours,
    };
  }
  return {
    is_custom: true,
    name: a.variantName ? `${a.name} (${a.variantName})` : a.name,
    power_w: a.power_w,
    quantity: a.quantity,
    usage_hours: a.usage_hours,
  };
}

function extractApiErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: Record<string, unknown> } };
  const data = axiosErr?.response?.data;
  if (!data || typeof data !== 'object') return fallback;
  if (typeof data.detail === 'string' && data.detail) return data.detail;
  if (typeof data.error === 'string' && data.error) return data.error;
  if (Array.isArray(data.non_field_errors) && typeof data.non_field_errors[0] === 'string') {
    return data.non_field_errors[0];
  }
  for (const val of Object.values(data)) {
    if (typeof val === 'string' && val) return val;
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
  }
  return fallback;
}

export default function CalculatorPage() {
  const { t, locale, isRTL } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams?.get('edit') || null;

  const [selectedAppliances, setSelectedAppliances] = useState<SelectedAppliance[]>(() =>
    getInitialSelectedAppliances(locale),
  );
  const [activeApplianceId, setActiveApplianceId] = useState<string | null>(null);
  const [customDialogOpen, setCustomDialogOpen] = useState(false);

  const [catalogAppliances, setCatalogAppliances] = useState<CatalogApplianceItem[]>([]);
  const [categoriesList, setCategoriesList] = useState<ApplianceCategoryItem[]>([]);
  const [provincesList, setProvincesList] = useState<ProvinceItem[]>([]);
  const [citiesList, setCitiesList] = useState<CityItem[]>([]);
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('NONE');
  const [selectedCityId, setSelectedCityId] = useState<string>('NONE');
  const [selectedCityData, setSelectedCityData] = useState<CityItem | null>(null);
  const [editCityFallback, setEditCityFallback] = useState<string>('');
  const editHistoryAppliancesRef = useRef<CalculationHistoryDetail['appliances'] | null>(null);
  const catalogAppliancesRef = useRef<CatalogApplianceItem[]>([]);
  const [catalogError, setCatalogError] = useState(false);

  const [activeScenario, setActiveScenario] = useState<string>('single_fridge');
  const [psh, setPsh] = useState<number>(5.0);
  const [autonomyDays, setAutonomyDays] = useState<number>(1.0);
  const [batteryType, setBatteryType] = useState<'lithium' | 'lead_acid'>('lithium');
  const [loading, setLoading] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{
    city?: string;
    appliances?: string;
    autonomy?: string;
  }>({});

  const loadCatalogData = useCallback(async () => {
    if (typeof axiosInstance?.get !== 'function') return;

    const results = await Promise.allSettled([
      axiosInstance.get('/calculator/catalog/provinces/'),
      axiosInstance.get('/calculator/catalog/categories/'),
      axiosInstance.get('/calculator/catalog/appliances/'),
    ]);

    const [provRes, catRes, appRes] = results;

    if (provRes.status === 'fulfilled' && provRes.value?.data?.results) {
      setProvincesList(provRes.value.data.results);
    }
    if (catRes.status === 'fulfilled' && catRes.value?.data?.results) {
      setCategoriesList(catRes.value.data.results);
    }
    if (appRes.status === 'fulfilled' && appRes.value?.data?.results) {
      const fetched: CatalogApplianceItem[] = appRes.value.data.results;
      catalogAppliancesRef.current = fetched;
      setCatalogAppliances(fetched);
      if (fetched.length > 0) {
        if (editId && editHistoryAppliancesRef.current) {
          setSelectedAppliances(
            restoreAppliancesFromHistory(editHistoryAppliancesRef.current, fetched, locale),
          );
        } else if (!editId) {
          setSelectedAppliances((prev) =>
            prev.map((item) => hydrateApplianceFromCatalog(item, fetched, locale)),
          );
        }
      }
    }

    setCatalogError(results.some((r) => r.status === 'rejected'));
  }, [locale, editId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) void loadCatalogData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadCatalogData]);

  // Restore inputs when ?edit=<history_id> is provided (without showing stale results or auto-calculating)
  useEffect(() => {
    if (!editId) return;
    let active = true;
    energyCardApi
      .getHistoryDetail(editId)
      .then((hist) => {
        if (!active) return;
        if (hist.battery_type === 'lithium' || hist.battery_type === 'lead_acid') {
          setBatteryType(hist.battery_type);
        }
        if (Number(hist.autonomy_days) > 0) {
          setAutonomyDays(Number(hist.autonomy_days));
        }
        if (Number(hist.irradiation) > 0) {
          setPsh(Number(hist.irradiation));
        }
        if (hist.city && hist.city.trim()) {
          const targetCity = hist.city.trim();
          setEditCityFallback(targetCity);
          if (typeof axiosInstance?.get === 'function') {
            axiosInstance
              .get('/calculator/catalog/cities/', { params: { search: targetCity } })
              .then((cityRes) => {
                if (!active) return;
                const matches: CityItem[] = cityRes?.data?.results || [];
                const exact =
                  matches.find(
                    (c) =>
                      c.name.trim() === targetCity ||
                      (c.name_en && c.name_en.trim().toLowerCase() === targetCity.toLowerCase()),
                  ) || matches[0];
                if (exact) {
                  setSelectedProvinceId(exact.province);
                  setSelectedCityId(exact.id);
                  setSelectedCityData(exact);
                }
              })
              .catch(() => {});
          }
        }
        if (Array.isArray(hist.appliances) && hist.appliances.length > 0) {
          editHistoryAppliancesRef.current = hist.appliances;
          setSelectedAppliances(
            restoreAppliancesFromHistory(hist.appliances, catalogAppliancesRef.current, locale),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [editId, locale]);

  // Fetch cities when province changes
  useEffect(() => {
    let isMounted = true;
    if (selectedProvinceId && selectedProvinceId !== 'NONE' && typeof axiosInstance?.get === 'function') {
      axiosInstance
        .get('/calculator/catalog/cities/', { params: { province_id: selectedProvinceId } })
        .then((res) => {
          if (isMounted && res?.data?.results) setCitiesList(res.data.results);
        })
        .catch(() => {
          if (isMounted) setCatalogError(true);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [selectedProvinceId]);

  const activeAppliances = selectedAppliances.filter((app) => app.isActive !== false);

  const handleAddApplianceFromCatalog = (item: SelectedAppliance) => {
    setSelectedAppliances((prev) => [...prev, item]);
    setActiveApplianceId(item.id);
    setFieldErrors((prev) => ({ ...prev, appliances: undefined }));
  };

  const handleUpdateAppliance = (id: string, updates: Partial<SelectedAppliance>) => {
    setSelectedAppliances((prev) =>
      prev.map((app) => (app.id === id ? { ...app, ...updates } : app)),
    );
    setFieldErrors((prev) => ({ ...prev, appliances: undefined }));
  };

  const handleRemoveAppliance = (id: string) => {
    setSelectedAppliances((prev) => prev.filter((a) => a.id !== id));
    if (activeApplianceId === id) setActiveApplianceId(null);
  };

  const handleClearAllAppliances = () => {
    setSelectedAppliances([]);
    setActiveApplianceId(null);
  };

  const handleResetDefaultAppliances = () => {
    setActiveScenario('single_fridge');
    const defaults = getInitialSelectedAppliances(locale);
    setSelectedAppliances(
      catalogAppliances.length > 0
        ? defaults.map((item) => hydrateApplianceFromCatalog(item, catalogAppliances, locale))
        : defaults,
    );
    setActiveApplianceId(null);
    setFieldErrors((prev) => ({ ...prev, appliances: undefined }));
  };

  const resolvedCityName = selectedCityData
    ? locale === 'en'
      ? selectedCityData.name_en || selectedCityData.name
      : selectedCityData.name
    : editCityFallback;

  const applyScenario = (scenarioKey: string) => {
    setActiveScenario(scenarioKey);
    const txt = getPresetCatalogTexts(locale);
    const defaults = getInitialSelectedAppliances(locale);
    let newLoads: SelectedAppliance[] = [];
    switch (scenarioKey) {
      case 'no_fridge':
        newLoads = [
          {
            id: 'sc-1',
            name: txt.ledName,
            variantName: txt.ledVariant,
            categorySlug: 'lighting',
            categoryName: txt.ledCategory,
            icon: 'lighting',
            power_w: 15,
            quantity: 8,
            usage_hours: 6,
            zone: 'living',
          },
          {
            id: 'sc-2',
            name: txt.tvName,
            variantName: txt.tvVariant,
            categorySlug: 'display-audio',
            categoryName: txt.tvCategory,
            icon: 'tv',
            power_w: 80,
            quantity: 1,
            usage_hours: 5,
            zone: 'living',
          },
          {
            id: 'sc-3',
            name: txt.pumpName,
            variantName: txt.pumpVariant,
            categorySlug: 'pumps-machinery',
            categoryName: txt.pumpCategory,
            icon: 'pump',
            power_w: 550,
            quantity: 1,
            usage_hours: 1,
            zone: 'utility',
          },
        ];
        break;
      case 'single_fridge':
        newLoads = defaults;
        break;
      case 'fridge_freezer':
        newLoads = [
          ...defaults,
          {
            id: 'sc-4',
            name: txt.freezerName,
            variantName: txt.freezerVariant,
            categorySlug: 'refrigeration',
            categoryName: txt.fridgeCategory,
            icon: 'refrigerator',
            power_w: 200,
            quantity: 1,
            usage_hours: 24,
            zone: 'kitchen',
          },
        ];
        break;
      case 'with_ac':
        newLoads = [
          ...defaults,
          {
            id: 'sc-5',
            name: txt.acName,
            variantName: txt.acVariant,
            categorySlug: 'cooling-heating',
            categoryName: txt.acCategory,
            icon: 'ac',
            power_w: 1200,
            quantity: 1,
            usage_hours: 6,
            zone: 'living',
          },
        ];
        break;
      case 'high_lighting':
        newLoads = [
          {
            id: '1',
            name: txt.fridgeName,
            variantName: txt.fridgeVariant,
            categorySlug: 'refrigeration',
            categoryName: txt.fridgeCategory,
            icon: 'refrigerator',
            power_w: 150,
            quantity: 1,
            usage_hours: 24,
            zone: 'kitchen',
          },
          {
            id: '2',
            name: txt.ledHighName,
            variantName: txt.ledVariant,
            categorySlug: 'lighting',
            categoryName: txt.ledCategory,
            icon: 'lighting',
            power_w: 15,
            quantity: 25,
            usage_hours: 8,
            zone: 'living',
          },
          {
            id: '3',
            name: txt.tvName,
            variantName: txt.tvVariant,
            categorySlug: 'display-audio',
            categoryName: txt.tvCategory,
            icon: 'tv',
            power_w: 80,
            quantity: 1,
            usage_hours: 5,
            zone: 'living',
          },
          {
            id: '4',
            name: txt.pumpName,
            variantName: txt.pumpVariant,
            categorySlug: 'pumps-machinery',
            categoryName: txt.pumpCategory,
            icon: 'pump',
            power_w: 550,
            quantity: 1,
            usage_hours: 1,
            zone: 'utility',
          },
        ];
        break;
      default:
        newLoads = defaults;
    }
    const hydratedLoads =
      catalogAppliances.length > 0
        ? newLoads.map((item) => hydrateApplianceFromCatalog(item, catalogAppliances, locale))
        : newLoads;
    setSelectedAppliances(hydratedLoads);
    setFieldErrors((prev) => ({ ...prev, appliances: undefined }));
  };

  const handleCalculate = async () => {
    const errors: { city?: string; appliances?: string; autonomy?: string } = {};

    if (provincesList.length > 0 && selectedCityId === 'NONE' && !editId) {
      errors.city = t('calculator.validation_city_required');
    }
    if (activeAppliances.length === 0) {
      errors.appliances = t('calculator.validation_appliances_required');
    } else {
      for (const app of activeAppliances) {
        if (app.power_w <= 0 || app.quantity < 1 || app.usage_hours <= 0 || app.usage_hours > 24) {
          errors.appliances = t('calculator.err_check_appliances');
          break;
        }
      }
    }
    if (!Number.isFinite(autonomyDays) || autonomyDays <= 0) {
      errors.autonomy = t('calculator.validation_autonomy_required');
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error(errors.city || errors.appliances || errors.autonomy || t('common.error'));
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        appliances: activeAppliances.map(buildApplianceRequestPayload),
        psh: psh > 0 ? psh : 5.0,
        autonomy_days: autonomyDays,
        battery_type: batteryType,
        city: resolvedCityName,
        save_history: true,
      };

      const res = await axiosInstance.post('/calculator/calculate/', payload);
      const gamification = res.data?.gamification as GamificationProgress | undefined;
      if (gamification?.level_up?.leveled_up) {
        toast.success(t('gamification.level_up_title'), {
          description: t('gamification.level_up_desc'),
          action: {
            label: t('gamification.view_account'),
            onClick: () => router.push(`/${locale}/dashboard`),
          },
        });
      }

      if (res.data?.history_id) {
        router.push(`/${locale}/calculator/results/${res.data.history_id}`);
      } else {
        toast.success(t('calculator.results'));
      }
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t('common.error')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <InternalPageShell>
      {/* Header */}
      <section dir={isRTL ? 'rtl' : 'ltr'} className="relative overflow-hidden bg-surface-subtle/60">
        <div className="container-page max-w-6xl relative z-10">
          <InternalPageHeader
            breadcrumbs={[
              { label: t('common.back_home'), href: '/' },
              { label: t('nav.calculator_offgrid') },
            ]}
            eyebrow={t('calculator.tool_label')}
            title={t('nav.calculator_offgrid')}
            subtitle={t('calculator.subtitle')}
          />
        </div>
      </section>

      <section dir={isRTL ? 'rtl' : 'ltr'} className="section-padding overflow-x-hidden">
        <div className="container-page max-w-6xl space-y-6 min-w-0">
          {catalogError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{t('calculator.catalog_load_error')}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadCatalogData()}
                className="gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t('common.retry')}
              </Button>
            </div>
          )}

          {/* Visual Centerpiece: Isometric Building & Live Consumption */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 min-w-0">
              <IsometricBuilding
                appliances={selectedAppliances}
                activeApplianceId={activeApplianceId}
                onSelectAppliance={(id) => setActiveApplianceId(id)}
              />
            </div>
            <div className="lg:col-span-5 min-w-0">
              <LiveEnergySummary appliances={selectedAppliances} />
            </div>
          </div>

          {/* Compact Quick Compare */}
          <div className="rounded-xl border border-border bg-card p-3.5 sm:p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <h2 className="font-heading text-xs font-bold text-foreground sm:text-sm">
                  {t('calculator.quick_compare_title')}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'no_fridge', label: t('calculator.scenario_no_fridge'), icon: Zap },
                  { key: 'single_fridge', label: t('calculator.scenario_single_fridge'), icon: Check },
                  { key: 'fridge_freezer', label: t('calculator.scenario_fridge_freezer'), icon: Layers },
                  { key: 'with_ac', label: t('calculator.scenario_with_ac'), icon: Sun },
                  { key: 'high_lighting', label: t('calculator.scenario_high_lighting'), icon: Star },
                ].map((sc) => {
                  const Icon = sc.icon;
                  const isActive = activeScenario === sc.key;
                  return (
                    <button
                      key={sc.key}
                      type="button"
                      onClick={() => applyScenario(sc.key)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-surface-subtle/60 text-foreground hover:bg-surface-subtle'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{sc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step 1: Project Location */}
          <div className="card-engineering p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border pb-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                1
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-foreground flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" />
                  {t('calculator.step_1_title')}
                </h2>
                <p className="text-xs text-muted-foreground">{t('calculator.step_1_desc')}</p>
              </div>
            </div>

            {provincesList.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-foreground mb-1.5 block">
                    {t('calculator.select_province_ph')}
                  </Label>
                  <Select
                    value={selectedProvinceId}
                    onValueChange={(val) => {
                      const nextVal = val || 'NONE';
                      setSelectedProvinceId(nextVal);
                      setSelectedCityId('NONE');
                      setSelectedCityData(null);
                      if (nextVal === 'NONE') setCitiesList([]);
                      setFieldErrors((prev) => ({ ...prev, city: undefined }));
                    }}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background" aria-label={t('calculator.select_province_ph')}>
                      <SelectValue placeholder={t('calculator.select_province_ph')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">{t('calculator.select_province_ph')}</SelectItem>
                      {provincesList.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {locale === 'en' ? p.name_en || p.name : p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs text-foreground mb-1.5 block">
                    {t('calculator.select_city_ph')}
                  </Label>
                  <Select
                    value={selectedCityId}
                    onValueChange={(cityId) => {
                      const cid = cityId || 'NONE';
                      setSelectedCityId(cid);
                      const c = citiesList.find((x) => x.id === cid);
                      if (c) {
                        setSelectedCityData(c);
                        const parsedPsh = Number(c.psh);
                        if (Number.isFinite(parsedPsh) && parsedPsh > 0) {
                          setPsh(parsedPsh);
                        }
                      } else {
                        setSelectedCityData(null);
                      }
                      setFieldErrors((prev) => ({ ...prev, city: undefined }));
                    }}
                    disabled={!citiesList.length}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background" aria-label={t('calculator.select_city_ph')}>
                      <SelectValue
                        placeholder={
                          citiesList.length
                            ? t('calculator.select_city_ph')
                            : t('calculator.select_province_first')
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">{t('calculator.select_city_ph')}</SelectItem>
                      {citiesList.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {locale === 'en' ? c.name_en || c.name : c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{t('calculator.city_selector_title')}</p>
            )}

            {selectedCityData && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-brand-soft/60 border border-primary/20 px-3 py-2 text-xs text-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="font-semibold">{resolvedCityName}</span>
                {selectedCityData.province_name && (
                  <span className="text-muted-foreground">· {selectedCityData.province_name}</span>
                )}
              </div>
            )}

            {fieldErrors.city && (
              <p className="text-xs font-medium text-destructive" role="alert">
                {fieldErrors.city}
              </p>
            )}
          </div>

          {/* Step 2: Select Electrical Appliances */}
          <div className="card-engineering p-5 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-border pb-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                2
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-foreground flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-primary" />
                  {t('calculator.step_2_title')}
                </h2>
                <p className="text-xs text-muted-foreground">{t('calculator.step_2_desc')}</p>
              </div>
            </div>

            {catalogAppliances.length > 0 && (
              <ApplianceCatalogGrid
                catalogAppliances={catalogAppliances}
                categories={categoriesList}
                selectedAppliances={selectedAppliances}
                onAddAppliance={handleAddApplianceFromCatalog}
              />
            )}

            <div className="border-t border-border pt-4">
              <SelectedAppliancesList
                appliances={selectedAppliances}
                catalogAppliances={catalogAppliances}
                activeApplianceId={activeApplianceId}
                onUpdateAppliance={handleUpdateAppliance}
                onRemoveAppliance={handleRemoveAppliance}
                onClearAll={handleClearAllAppliances}
                onResetDefaults={handleResetDefaultAppliances}
                onSelectAppliance={(id) => setActiveApplianceId(id)}
                onAddCustomAppliance={() => setCustomDialogOpen(true)}
              />
            </div>

            {fieldErrors.appliances && (
              <p className="text-xs font-medium text-destructive" role="alert">
                {fieldErrors.appliances}
              </p>
            )}
          </div>

          {/* Step 3: Essential System Settings & Calculate CTA */}
          <div className="card-engineering p-5 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-border pb-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                3
              </span>
              <div>
                <h2 className="font-heading text-sm font-bold text-foreground flex items-center gap-1.5">
                  <BatteryCharging className="h-4 w-4 text-primary" />
                  {t('calculator.step_3_title')}
                </h2>
                <p className="text-xs text-muted-foreground">{t('calculator.step_3_desc')}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-xs text-foreground mb-1.5 block">
                  {t('calculator.battery_chemistry')}
                </Label>
                <Select
                  value={batteryType}
                  onValueChange={(val) => {
                    if (val === 'lithium' || val === 'lead_acid') {
                      setBatteryType(val);
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-background text-xs" aria-label={t('calculator.battery_chemistry')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lithium">{t('calculator.battery_lithium_simple')}</SelectItem>
                    <SelectItem value="lead_acid">{t('calculator.battery_lead_acid_simple')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="autonomy-days-input" className="text-xs text-foreground mb-1.5 block">
                  {t('calculator.autonomy_days')}
                </Label>
                <Input
                  id="autonomy-days-input"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="30"
                  value={autonomyDays}
                  onChange={(e) => {
                    setAutonomyDays(parseFloat(e.target.value) || 0);
                    setFieldErrors((prev) => ({ ...prev, autonomy: undefined }));
                  }}
                  className="h-9 font-mono text-xs bg-background"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {t('calculator.autonomy_days_help')}
                </p>
                {fieldErrors.autonomy && (
                  <p className="mt-1 text-xs font-medium text-destructive" role="alert">
                    {fieldErrors.autonomy}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2 border-t border-border">
              <Button
                type="button"
                size="lg"
                onClick={() => void handleCalculate()}
                disabled={loading}
                className="h-11 px-8 bg-primary text-primary-foreground hover:bg-brand-strong font-semibold gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('calculator.calculating')}
                  </>
                ) : (
                  <>
                    <Calculator className="h-4 w-4" />
                    {t('calculator.calculate')}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <CustomApplianceDialog
        open={customDialogOpen}
        onOpenChange={setCustomDialogOpen}
        onAddCustom={(app) => {
          setSelectedAppliances((prev) => [...prev, app]);
          setActiveApplianceId(app.id);
          setFieldErrors((prev) => ({ ...prev, appliances: undefined }));
        }}
      />
    </InternalPageShell>
  );
}
