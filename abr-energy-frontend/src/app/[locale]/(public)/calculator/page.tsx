'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Sun,
  Calculator,
  Loader2,
  Zap,
  Battery,
  BatteryCharging,
  FileDown,
  Plus,
  Info,
  CheckCircle2,
  Sparkles,
  Leaf,
  Layers,
  MapPin,
  Check,
  Star,
  CreditCard,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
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
  type SolarPanelItem,
  type EnergyCardOwner,
  type GamificationProgress,
} from '@/api/calculator';
import {
  IsometricBuilding,
  ApplianceCatalogGrid,
  SelectedAppliancesList,
  LiveEnergySummary,
  CustomApplianceDialog,
  EnergyCardModal,
  GamificationPanel,
  type SelectedAppliance,
} from '@/components/calculator';
import {
  getLocalizedApplianceName,
  getLocalizedCategoryLabel,
  getLocalizedVariantLabel,
  getLocalizedSolarPanelName,
} from '@/components/calculator/catalog-i18n';

export interface CalculationResult {
  energy: {
    total_energy_wh: number;
    total_energy_kwh: number;
    unit: string;
    appliances: Array<{
      name: string;
      power_w: number;
      quantity: number;
      usage_hours: number;
      energy_wh: number;
      energy_kwh: number;
    }>;
  };
  solar: {
    formula: string;
    coefficient: number;
    psh: number;
    required_panel_power_w: number;
    required_panel_power_kw: number;
    breakdown: string;
    panel_count: number;
    panel_rated_power_w: number;
    panel_model_name: string;
    panel_name: string;
    panel_brand: string;
    actual_array_capacity_w: number;
    actual_array_capacity_kw: number;
    panel_breakdown: string;
  };
  battery: {
    formula: string;
    coefficient: number;
    battery_type: string;
    nominal_voltage_v: number;
    autonomy_days: number;
    battery_capacity_ah: number;
    battery_energy_wh: number;
    battery_energy_kwh: number;
    breakdown: string;
  };
  assumptions: string[];
  history_id?: string | null;
  gamification?: GamificationProgress;
}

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
    fridgeVariant: 'کمبو ۱۴ تا ۱۸ فوت',
    fridgeCategory: 'برودتی و یخچال',
    ledName: 'روشنایی LED',
    ledHighName: 'روشنایی LED گسترده',
    ledVariant: 'لامپ ال‌ای‌دی ۱۵ وات',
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
    acVariant: 'اسپلیت ۱۲۰۰۰ اینورتر',
    acCategory: 'سرمایشی و گرمایشی',
  };
}

function getInitialSelectedAppliances(locale: Locale = 'fa'): SelectedAppliance[] {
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
      quantity: 8,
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

function ResultCard({
  icon: Icon,
  value,
  label,
  subvalue,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  label: string;
  subvalue?: string;
}) {
  return (
    <div className="card-engineering min-w-0 overflow-hidden p-4 text-center sm:p-5">
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
        <Icon className="h-4 w-4 shrink-0" />
      </div>
      <p className="truncate font-mono text-base font-bold text-foreground tabular-nums-tech sm:text-xl" dir="ltr">
        {value}
      </p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{label}</p>
      {subvalue && (
        <p className="mt-0.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400" dir="ltr">
          {subvalue}
        </p>
      )}
    </div>
  );
}

let quickAddCounter = 0;
function createQuickInstanceId(): string {
  quickAddCounter += 1;
  return `quick-${quickAddCounter}`;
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

  return {
    ...item,
    name: localizedName,
    categoryName: localizedCat,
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

  // Selected Appliances (interactive building load state)
  const [selectedAppliances, setSelectedAppliances] = useState<SelectedAppliance[]>(() =>
    getInitialSelectedAppliances(locale),
  );
  const [activeApplianceId, setActiveApplianceId] = useState<string | null>(null);
  const [customDialogOpen, setCustomDialogOpen] = useState(false);

  // Phase 18: Energy Card & Gamification state
  const [gamificationProgress, setGamificationProgress] = useState<GamificationProgress | null>(null);
  const [energyCard, setEnergyCard] = useState<EnergyCardOwner | null>(null);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [creatingCard, setCreatingCard] = useState(false);

  useEffect(() => {
    energyCardApi
      .getGamificationProgress()
      .then((data) => setGamificationProgress(data))
      .catch(() => {});
  }, []);

  // Inline quick adder state (backward compatibility & test interaction)
  const [newAppliance, setNewAppliance] = useState({ name: '', power_w: '', quantity: '1', usage_hours: '' });

  // Catalog Foundation Data
  const [catalogAppliances, setCatalogAppliances] = useState<CatalogApplianceItem[]>([]);
  const [categoriesList, setCategoriesList] = useState<ApplianceCategoryItem[]>([]);
  const [provincesList, setProvincesList] = useState<ProvinceItem[]>([]);
  const [citiesList, setCitiesList] = useState<CityItem[]>([]);
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('NONE');
  const [selectedCityId, setSelectedCityId] = useState<string>('NONE');
  const [selectedCityData, setSelectedCityData] = useState<CityItem | null>(null);
  const [isCustomPsh, setIsCustomPsh] = useState(false);
  const [catalogError, setCatalogError] = useState(false);

  // Solar Panels Foundation Data (Phase 16)
  const [panelsList, setPanelsList] = useState<SolarPanelItem[]>([]);
  const [selectedPanelId, setSelectedPanelId] = useState<string>('DEFAULT');
  const [activeScenario, setActiveScenario] = useState<string>('single_fridge');
  const [hasCalculatedOnce, setHasCalculatedOnce] = useState(false);

  const loadCatalogData = useCallback(async () => {
    if (typeof axiosInstance?.get !== 'function') return;

    const results = await Promise.allSettled([
      axiosInstance.get('/calculator/catalog/provinces/'),
      axiosInstance.get('/calculator/catalog/categories/'),
      axiosInstance.get('/calculator/catalog/appliances/'),
      axiosInstance.get('/calculator/catalog/panels/'),
    ]);

    const [provRes, catRes, appRes, panRes] = results;

    if (provRes.status === 'fulfilled' && provRes.value?.data?.results) {
      setProvincesList(provRes.value.data.results);
    }
    if (catRes.status === 'fulfilled' && catRes.value?.data?.results) {
      setCategoriesList(catRes.value.data.results);
    }
    if (appRes.status === 'fulfilled' && appRes.value?.data?.results) {
      const fetched: CatalogApplianceItem[] = appRes.value.data.results;
      setCatalogAppliances(fetched);
      if (fetched.length > 0) {
        setSelectedAppliances((prev) =>
          prev.map((item) => hydrateApplianceFromCatalog(item, fetched, locale)),
        );
      }
    }
    if (panRes.status === 'fulfilled' && panRes.value?.data?.results) {
      const fetchedPanels: SolarPanelItem[] = panRes.value.data.results;
      setPanelsList(fetchedPanels);
      if (fetchedPanels.length > 0) {
        const defaultPanel = fetchedPanels.find((p) => p.is_default) || fetchedPanels[0];
        setSelectedPanelId((prev) =>
          prev === 'DEFAULT' || !fetchedPanels.some((p) => p.id === prev) ? defaultPanel.id : prev,
        );
      }
    }

    setCatalogError(results.some((r) => r.status === 'rejected'));
  }, [locale]);

  // Fetch catalog data
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) void loadCatalogData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadCatalogData]);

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

  // Solar & Battery Parameters
  const [psh, setPsh] = useState<number>(5.0);
  const [autonomyDays, setAutonomyDays] = useState<number>(1.0);
  const [batteryType, setBatteryType] = useState<'lithium' | 'lead_acid'>('lithium');

  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [result, setResult] = useState<CalculationResult | null>(null);

  // Derived nominal voltage strictly determined by selected chemistry
  const nominalVoltage = batteryType === 'lithium' ? 48 : 12;

  const activePanelObj =
    panelsList.find((p) => p.id === selectedPanelId) ||
    panelsList.find((p) => p.is_default) ||
    panelsList[0] ||
    null;

  // Real-time load calculations (active appliances only)
  const activeAppliances = selectedAppliances.filter((app) => app.isActive !== false);
  const totalWhRealtime = activeAppliances.reduce(
    (sum, app) => sum + (Number(app.power_w) || 0) * (Number(app.quantity) || 1) * (Number(app.usage_hours) || 0),
    0,
  );
  const totalKwhRealtime = (totalWhRealtime / 1000).toFixed(2);

  // Load Builder Actions
  const handleAddApplianceFromCatalog = (item: SelectedAppliance) => {
    setSelectedAppliances((prev) => [...prev, item]);
    setActiveApplianceId(item.id);
  };

  const handleUpdateAppliance = (id: string, updates: Partial<SelectedAppliance>) => {
    setSelectedAppliances((prev) =>
      prev.map((app) => (app.id === id ? { ...app, ...updates } : app)),
    );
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
  };

  // Inline Quick Adder
  const handleAddQuickAppliance = () => {
    const name = newAppliance.name.trim() || `${t('calculator.appliance_name')} ${selectedAppliances.length + 1}`;
    const power = parseFloat(newAppliance.power_w);
    const qty = parseInt(newAppliance.quantity, 10);
    const hours = parseFloat(newAppliance.usage_hours);

    if (Number.isNaN(power) || power <= 0) {
      toast.error(t('calculator.err_power_gt_zero'));
      return;
    }
    if (Number.isNaN(qty) || qty < 1) {
      toast.error(t('calculator.err_qty_min_one'));
      return;
    }
    if (Number.isNaN(hours) || hours <= 0 || hours > 24) {
      toast.error(t('calculator.err_hours_range'));
      return;
    }

    const item: SelectedAppliance = {
      id: createQuickInstanceId(),
      name,
      categorySlug: 'other',
      categoryName: t('calculator.custom_other_category'),
      icon: 'generic',
      power_w: power,
      quantity: qty,
      usage_hours: hours,
      zone: 'living',
      custom_power_allowed: true,
    };

    setSelectedAppliances((prev) => [...prev, item]);
    setActiveApplianceId(item.id);
    setNewAppliance({ name: '', power_w: '', quantity: '1', usage_hours: '' });
  };

  const resolvedCityName = selectedCityData
    ? locale === 'en'
      ? selectedCityData.name_en || selectedCityData.name
      : selectedCityData.name
    : '';

  // Perform Authoritative Calculation via Backend
  const handleCalculate = async (appliancesOverride?: SelectedAppliance[], panelIdOverride?: string) => {
    const rawList = appliancesOverride || selectedAppliances;
    const listToCalc = rawList.filter((a) => a.isActive !== false);
    if (listToCalc.length === 0) {
      toast.error(t('calculator.err_no_active_appliance'));
      return;
    }

    // Validate inputs
    for (const app of listToCalc) {
      if (app.power_w <= 0 || app.quantity < 1 || app.usage_hours <= 0 || app.usage_hours > 24) {
        toast.error(t('calculator.err_check_appliances'));
        return;
      }
    }

    if (psh <= 0) {
      toast.error(t('calculator.err_psh_gt_zero'));
      return;
    }

    if (autonomyDays <= 0) {
      toast.error(t('calculator.err_autonomy_gt_zero'));
      return;
    }

    const panelIdToUse = panelIdOverride !== undefined ? panelIdOverride : selectedPanelId;

    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        appliances: listToCalc.map(buildApplianceRequestPayload),
        psh,
        autonomy_days: autonomyDays,
        battery_type: batteryType,
        city: resolvedCityName,
        save_history: true,
      };

      if (panelIdToUse && panelIdToUse !== 'DEFAULT') {
        payload.panel_id = panelIdToUse;
      }

      const res = await axiosInstance.post('/calculator/calculate/', payload);
      setResult(res.data);
      setHasCalculatedOnce(true);
      setEnergyCard(null);
      if (res.data.gamification) {
        setGamificationProgress(res.data.gamification);
      }
      toast.success(t('calculator.results'));
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t('common.error')));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEnergyCard = async () => {
    if (!result?.history_id) {
      toast.error(t('common.error'));
      return;
    }
    if (energyCard) {
      setCardModalOpen(true);
      return;
    }
    setCreatingCard(true);
    try {
      const provinceObj = provincesList.find((p) => p.id === selectedProvinceId);
      const provinceName = provinceObj
        ? locale === 'en'
          ? provinceObj.name_en || provinceObj.name
          : provinceObj.name
        : '';
      const res = await energyCardApi.createCard({
        history_id: result.history_id,
        province: provinceName,
      });
      setEnergyCard(res.card);
      if (res.gamification) {
        setGamificationProgress({ ...res.gamification, newly_unlocked: res.newly_unlocked });
      }
      setCardModalOpen(true);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, t('common.error')));
    } finally {
      setCreatingCard(false);
    }
  };

  // Scenario Presets Switcher (Phase 16)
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
    handleCalculate(hydratedLoads);
  };

  // Download PDF Report
  const handleDownloadPdf = async () => {
    const activeList = selectedAppliances.filter((a) => a.isActive !== false);
    if (activeList.length === 0) {
      toast.error(t('calculator.err_pdf_no_active'));
      return;
    }
    setDownloadingPdf(true);
    try {
      const payload: Record<string, unknown> = {
        appliances: activeList.map(buildApplianceRequestPayload),
        psh,
        autonomy_days: autonomyDays,
        battery_type: batteryType,
        city: resolvedCityName,
        lang: locale,
      };

      if (selectedPanelId && selectedPanelId !== 'DEFAULT') {
        payload.panel_id = selectedPanelId;
      }

      const response = await axiosInstance.post('/calculator/pdf/', payload, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', 'AbarEnergy_Solar_Calculation_Report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      toast.success(t('calculator.pdf_success'));
    } catch {
      toast.error(t('calculator.pdf_error'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const solarBreakdownText = result?.solar.breakdown?.trim()
    ? result.solar.breakdown.trim().startsWith('P =')
      ? result.solar.breakdown.trim()
      : `P = ${result.solar.breakdown.trim()}`
    : '';

  const batteryBreakdownText = result?.battery.breakdown?.trim()
    ? result.battery.breakdown.trim().startsWith('B =')
      ? result.battery.breakdown.trim()
      : `B = ${result.battery.breakdown.trim()}`
    : '';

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

      {/* Main Engineering Interface */}
      <section dir={isRTL ? 'rtl' : 'ltr'} className="section-padding overflow-x-hidden">
        <div className="container-page max-w-6xl space-y-8 min-w-0">
          {/* Catalog Fetch Error Banner */}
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

          {/* Engineering Notice Banner */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200">
            <Info className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">{t('calculator.engineering_notice')}</p>
              <p className="text-[11px] opacity-90">
                {t('calculator.formula_notice_prefix')}{' '}
                <code className="font-mono" dir="ltr">P = E / (PSH × 0.76)</code>{' '}
                {t('calculator.formula_notice_and')}{' '}
                <code className="font-mono" dir="ltr">B = (1.25 × E × D) / V</code>
                {t('calculator.formula_notice_suffix')}
              </p>
            </div>
          </div>

          {/* SECTION A: Visual Centerpiece — Isometric Building & Live Energy Balance */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Isometric Building Visualization (7 cols) */}
            <div className="lg:col-span-7 min-w-0 space-y-2">
              <IsometricBuilding
                appliances={selectedAppliances}
                activeApplianceId={activeApplianceId}
                onSelectAppliance={(id) => setActiveApplianceId(id)}
                panelCount={result?.solar.panel_count ?? null}
                panelRatedPowerW={result?.solar.panel_rated_power_w ?? activePanelObj?.rated_power_w ?? null}
              />
            </div>

            {/* Live Energy Summary & Realtime Balance (5 cols) */}
            <div className="lg:col-span-5 min-w-0 space-y-4">
              <LiveEnergySummary appliances={selectedAppliances} />
            </div>
          </div>

          {/* SECTION B: Interactive Load Builder & Catalog Workbench */}
          <div className="space-y-6">
            {/* Scenario Comparison Bar (Phase 16) */}
            <div className="card-engineering p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-soft text-primary">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      {t('calculator.scenarios_heading')}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {t('calculator.scenarios_sub')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground bg-surface-subtle px-2.5 py-1 rounded-md border border-border">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{t('calculator.server_verified_badge')}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {[
                  {
                    key: 'no_fridge',
                    label: t('calculator.scenario_no_fridge'),
                    desc: t('calculator.scenario_no_fridge_desc'),
                    icon: Zap,
                  },
                  {
                    key: 'single_fridge',
                    label: t('calculator.scenario_single_fridge'),
                    desc: t('calculator.scenario_single_fridge_desc'),
                    icon: Check,
                  },
                  {
                    key: 'fridge_freezer',
                    label: t('calculator.scenario_fridge_freezer'),
                    desc: t('calculator.scenario_fridge_freezer_desc'),
                    icon: Layers,
                  },
                  {
                    key: 'with_ac',
                    label: t('calculator.scenario_with_ac'),
                    desc: t('calculator.scenario_with_ac_desc'),
                    icon: Sun,
                  },
                  {
                    key: 'high_lighting',
                    label: t('calculator.scenario_high_lighting'),
                    desc: t('calculator.scenario_high_lighting_desc'),
                    icon: Star,
                  },
                ].map((sc) => {
                  const Icon = sc.icon;
                  const isActive = activeScenario === sc.key;
                  return (
                    <button
                      key={sc.key}
                      type="button"
                      onClick={() => applyScenario(sc.key)}
                      className={`flex flex-col text-start p-2.5 rounded-lg border text-xs transition-all ${
                        isActive
                          ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary/30'
                          : 'border-border/80 bg-surface-subtle/50 text-foreground hover:bg-surface-subtle hover:border-border'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-bold flex items-center gap-1.5">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          {sc.label}
                        </span>
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground line-clamp-1">{sc.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid items-start gap-8 lg:grid-cols-12 min-w-0 max-w-full">
              {/* Left Column (7 cols): Catalog Selector & Selected Loads */}
              <div className="space-y-6 lg:col-span-7 min-w-0 max-w-full">
                {/* Card 1: Interactive Appliance Catalog */}
                <div className="card-engineering p-4 sm:p-6 min-w-0 max-w-full overflow-hidden">
                  <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-soft text-primary">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="font-heading text-base font-bold text-foreground">
                          {t('calculator.catalog_title')}
                        </h2>
                        <p className="text-[11px] text-muted-foreground">
                          {t('calculator.catalog_sub')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <ApplianceCatalogGrid
                    catalogAppliances={catalogAppliances}
                    categories={categoriesList}
                    selectedAppliances={selectedAppliances}
                    onAddAppliance={handleAddApplianceFromCatalog}
                  />
                </div>

                {/* Card 2: Selected Appliances Load Configuration */}
                <div className="card-engineering p-4 sm:p-6 min-w-0 max-w-full overflow-hidden">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-soft text-primary">
                        <Zap className="h-4 w-4" />
                      </div>
                      <h2 className="font-heading text-base font-bold text-foreground">
                        {t('calculator.appliances_title')}
                      </h2>
                    </div>
                    <div className="rounded-full bg-surface-subtle px-3 py-1 font-mono text-xs font-semibold text-primary">
                      {t('calculator.items_count_badge').replace('{count}', String(selectedAppliances.length))}
                    </div>
                  </div>

                  <SelectedAppliancesList
                    appliances={selectedAppliances}
                    catalogAppliances={catalogAppliances}
                    activeApplianceId={activeApplianceId}
                    onUpdateAppliance={handleUpdateAppliance}
                    onRemoveAppliance={handleRemoveAppliance}
                    onSelectAppliance={setActiveApplianceId}
                    onAddCustomAppliance={() => setCustomDialogOpen(true)}
                    onClearAll={handleClearAllAppliances}
                    onResetDefaults={handleResetDefaultAppliances}
                  />

                  {/* Inline Quick Appliance Adder (Preserved for compatibility & rapid entry) */}
                  <div className="mt-4 rounded-lg border border-dashed border-border bg-surface-subtle/40 p-3">
                    <div className="text-[11px] font-medium text-muted-foreground mb-2 flex items-center justify-between">
                      <span>{t('calculator.quick_add_title')}</span>
                      <span className="text-[10px] opacity-75">{t('calculator.quick_add_hint')}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-12 sm:col-span-4">
                        <Input
                          aria-label={t('calculator.appliance_name')}
                          placeholder={t('calculator.appliance_name')}
                          value={newAppliance.name}
                          onChange={(e) => setNewAppliance({ ...newAppliance, name: e.target.value })}
                          className="h-8 text-xs bg-background"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-3">
                        <Input
                          type="number"
                          aria-label={t('calculator.power_w')}
                          placeholder={t('calculator.power_w')}
                          value={newAppliance.power_w}
                          onChange={(e) => setNewAppliance({ ...newAppliance, power_w: e.target.value })}
                          className="h-8 text-xs font-mono bg-background"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <Input
                          type="number"
                          min="1"
                          aria-label={t('calculator.quantity')}
                          placeholder={t('calculator.quantity')}
                          value={newAppliance.quantity}
                          onChange={(e) => setNewAppliance({ ...newAppliance, quantity: e.target.value })}
                          className="h-8 text-xs font-mono text-center bg-background"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-2">
                        <Input
                          type="number"
                          min="0.1"
                          max="24"
                          step="0.5"
                          aria-label={t('calculator.usage_hours')}
                          placeholder={t('calculator.quick_add_hours_ph')}
                          value={newAppliance.usage_hours}
                          onChange={(e) => setNewAppliance({ ...newAppliance, usage_hours: e.target.value })}
                          className="h-8 text-xs font-mono text-center bg-background"
                        />
                      </div>
                      <div className="col-span-12 sm:col-span-1 flex items-center">
                        <Button
                          type="button"
                          size="sm"
                          aria-label={t('calculator.quick_add_button')}
                          onClick={handleAddQuickAppliance}
                          className="h-8 w-full px-2 bg-primary text-primary-foreground hover:bg-brand-strong"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Realtime Load Summary Bar */}
                  <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 rounded-lg bg-brand-soft/80 border border-primary/20 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs font-medium text-foreground">{t('calculator.total_daily_energy')}:</span>
                    </div>
                    <div className="text-end">
                      <span className="font-mono text-sm font-bold text-primary tabular-nums-tech" dir="ltr">
                        {totalWhRealtime.toLocaleString('en-US')} Wh/day
                      </span>
                      <span className="ms-2 inline-block font-mono text-xs text-muted-foreground whitespace-nowrap" dir="ltr">
                        ({totalKwhRealtime} kWh/day)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Group 2 & 3: Solar & Battery Parameters */}
                <div className="grid gap-6 sm:grid-cols-2">
                  {/* Solar Sizing Parameters */}
                  <div className="card-engineering p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <Sun className="h-4 w-4 text-amber-500" />
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        {t('calculator.solar_title')}
                      </h3>
                    </div>
                    <div className="space-y-3">
                      {/* Iranian City & Zone Selector */}
                      {provincesList.length > 0 && (
                        <div className="rounded-lg border border-border/60 bg-surface-subtle/50 p-2.5 space-y-2 mb-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                            <MapPin className="h-3.5 w-3.5 text-primary" />
                            <span>{t('calculator.city_selector_title')}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Select
                              value={selectedProvinceId}
                              onValueChange={(val) => {
                                const nextVal = val || 'NONE';
                                setSelectedProvinceId(nextVal);
                                setSelectedCityId('NONE');
                                setSelectedCityData(null);
                                setIsCustomPsh(false);
                                if (nextVal === 'NONE') {
                                  setCitiesList([]);
                                }
                              }}
                            >
                              <SelectTrigger className="h-7 text-[11px] bg-background">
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

                            <Select
                              value={selectedCityId}
                              onValueChange={(cityId) => {
                                const cid = cityId || 'NONE';
                                setSelectedCityId(cid);
                                const c = citiesList.find((x) => x.id === cid);
                                if (c) {
                                  setSelectedCityData(c);
                                  setPsh(Number(c.psh));
                                  setIsCustomPsh(false);
                                } else {
                                  setSelectedCityData(null);
                                  setIsCustomPsh(false);
                                }
                              }}
                              disabled={!citiesList.length}
                            >
                              <SelectTrigger className="h-7 text-[11px] bg-background">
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
                                    {locale === 'en' ? c.name_en || c.name : c.name} ({c.psh} PSH)
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {selectedCityData && (
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                              <div className="flex items-center gap-1">
                                {selectedCityData.zone_color && (
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: selectedCityData.zone_color }}
                                  />
                                )}
                                <span>{selectedCityData.zone_name || t('calculator.no_official_zone')}</span>
                              </div>
                              {selectedCityData.optimum_tilt && (
                                <span className="font-mono">
                                  {t('calculator.optimum_tilt_label')} {selectedCityData.optimum_tilt}°
                                </span>
                              )}
                              {isCustomPsh && (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                  {t('calculator.custom_psh_active')}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Reference Solar Panel Selector (Phase 16) */}
                      <div>
                        <Label className="text-xs text-foreground mb-1 block">
                          {t('calculator.panel_selector_label')}
                        </Label>
                        <Select
                          value={selectedPanelId}
                          onValueChange={(val) => {
                            const nextVal = val || (activePanelObj?.id ?? 'DEFAULT');
                            setSelectedPanelId(nextVal);
                            if (hasCalculatedOnce) {
                              handleCalculate(undefined, nextVal);
                            }
                          }}
                        >
                          <SelectTrigger className="h-8 w-full bg-background text-xs">
                            <SelectValue
                              placeholder={
                                activePanelObj
                                  ? `${getLocalizedSolarPanelName(activePanelObj, locale)} (${Number(activePanelObj.rated_power_w)}W)`
                                  : 'AE-620M (620W)'
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {panelsList.length > 0 ? (
                              panelsList.map((p) => {
                                const localizedTitle = getLocalizedSolarPanelName(p, locale);
                                const modelSuffix =
                                  p.model_name && localizedTitle !== p.model_name
                                    ? ` · ${p.model_name}`
                                    : '';
                                const panelLabel = `${localizedTitle}${modelSuffix} (${Number(p.rated_power_w)}W) — ${p.brand}`;
                                return (
                                  <SelectItem key={p.id} value={p.id}>
                                    {panelLabel}
                                    {p.is_default ? ` ${t('calculator.panel_default_tag')}` : ''}
                                  </SelectItem>
                                );
                              })
                            ) : (
                              <SelectItem value="DEFAULT">
                                AE-620M (620W) - AbarEnergy {t('calculator.panel_default_tag')}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                          {t('calculator.panel_selector_hint')
                            .replace('{power}', String(activePanelObj?.rated_power_w ?? 620))
                            .replace('{brand}', activePanelObj?.brand || 'AbarEnergy')}
                        </p>
                      </div>

                      <div>
                        <Label className="text-xs text-foreground mb-1 block">
                          {t('calculator.psh_label')}
                        </Label>
                        <Input
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={psh}
                          onChange={(e) => {
                            setPsh(parseFloat(e.target.value) || 0);
                            if (selectedCityData) {
                              setIsCustomPsh(true);
                            }
                          }}
                          className="h-9 font-mono text-xs bg-background"
                        />
                        <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                          {t('calculator.psh_hint')}
                        </p>
                      </div>
                      <div className="rounded-md bg-surface-subtle p-2.5 text-[11px] font-mono text-muted-foreground border border-border space-y-1">
                        <div>
                          {t('calculator.formula_power_label')}{' '}
                          <span className="text-primary font-semibold" dir="ltr">P = E / (PSH × 0.76)</span>
                        </div>
                        <div>
                          {t('calculator.formula_panel_label')}{' '}
                          <span className="text-primary font-semibold" dir="ltr">Count = ⌈P / P_panel⌉</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Battery Parameters */}
                  <div className="card-engineering p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <BatteryCharging className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        {t('calculator.battery_title')}
                      </h3>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs text-foreground mb-1 block">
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
                          <SelectTrigger className="h-9 w-full bg-background text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="lithium">{t('calculator.battery_lithium_opt')}</SelectItem>
                            <SelectItem value="lead_acid">{t('calculator.battery_lead_acid_opt')}</SelectItem>
                          </SelectContent>
                        </Select>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>{t('calculator.nominal_voltage')}:</span>
                          <span className="font-mono font-bold text-primary" dir="ltr">{nominalVoltage} V</span>
                        </div>
                      </div>

                      <div>
                        <Label className="text-xs text-foreground mb-1 block">
                          {t('calculator.autonomy_days')}
                        </Label>
                        <Input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={autonomyDays}
                          onChange={(e) => setAutonomyDays(parseFloat(e.target.value) || 0)}
                          className="h-9 font-mono text-xs bg-background"
                        />
                        <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                          {t('calculator.autonomy_hint')}
                        </p>
                      </div>
                      <div className="rounded-md bg-surface-subtle p-2.5 text-[11px] font-mono text-muted-foreground border border-border">
                        {t('calculator.formula_battery_label')}{' '}
                        <span className="text-primary font-semibold" dir="ltr">B = (1.25 × E × D) / V</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Calculate Action Button */}
                <Button
                  type="button"
                  onClick={() => handleCalculate()}
                  disabled={loading}
                  className="h-11 w-full bg-primary font-semibold text-primary-foreground hover:bg-brand-strong transition-all"
                >
                  {loading ? (
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Calculator className="me-2 h-4 w-4" />
                  )}
                  {t('calculator.calculate')}
                </Button>
              </div>

              {/* Right Column (5 cols): Authoritative Engineering Results & Intelligent Recommendations */}
              <div className="space-y-5 lg:col-span-5 min-w-0 max-w-full">
                {result ? (
                  <div className="card-engineering p-5 sm:p-6 space-y-5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading flex items-center gap-2 text-base font-bold text-foreground">
                        <Sparkles className="h-5 w-5 text-primary" />
                        <span>{t('calculator.results')}</span>
                        <span className="text-xs font-normal text-muted-foreground">
                          {t('calculator.smart_recommendation_sub')}
                        </span>
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="h-3 w-3" /> {t('calculator.verified_engineering_badge')}
                      </span>
                    </div>

                    {/* 4 Primary Engineering Result Cards */}
                    <div className="grid grid-cols-2 gap-3">
                      <ResultCard
                        icon={Sun}
                        value={`${(result.solar.required_panel_power_w ?? 0).toLocaleString('en-US')} W`}
                        subvalue={`(${result.solar.required_panel_power_kw ?? 0} kW)`}
                        label={t('calculator.required_array_power_lbl')}
                      />
                      <ResultCard
                        icon={Sparkles}
                        value={`${result.solar.panel_count ?? 1} ${t('calculator.panel_unit')}`}
                        subvalue={`${result.solar.panel_rated_power_w ?? 620}W (${(result.solar.actual_array_capacity_w ?? 0).toLocaleString('en-US')} W)`}
                        label={t('calculator.recommended_panels_lbl')}
                      />
                      <ResultCard
                        icon={Battery}
                        value={`${(result.battery.battery_capacity_ah ?? 0).toLocaleString('en-US')} Ah`}
                        subvalue={`(${result.battery.nominal_voltage_v ?? 48}V | ${result.battery.battery_energy_kwh ?? 0} kWh)`}
                        label={t('calculator.battery_capacity')}
                      />
                      <ResultCard
                        icon={Zap}
                        value={`${(result.energy.total_energy_wh ?? 0).toLocaleString('en-US')} Wh/d`}
                        subvalue={`(${result.energy.total_energy_kwh ?? 0} kWh/day)`}
                        label={t('calculator.total_daily_energy')}
                      />
                    </div>

                    {/* 10-Point Authoritative Conclusion Section */}
                    <div className="rounded-xl border border-border bg-surface-subtle/80 p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-border/80 pb-2">
                        <h3 className="font-heading text-xs font-bold text-foreground flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                          {t('calculator.summary_10_title')}
                        </h3>
                        <span className="text-[10px] text-muted-foreground font-mono">AbarEnergy Standard</span>
                      </div>

                      <div className="space-y-2 text-xs">
                        {/* 1. Building Daily Energy */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_1_energy')}</span>
                          <span className="font-mono font-bold text-foreground" dir="ltr">
                            {(result.energy.total_energy_wh ?? 0).toLocaleString('en-US')} Wh/day ({result.energy.total_energy_kwh ?? 0} kWh/day)
                          </span>
                        </div>

                        {/* 2. PSH of Selected City */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_2_psh')}</span>
                          <span className="font-mono font-bold text-foreground" dir="ltr">
                            {result.solar.psh} h/day {resolvedCityName ? `(${resolvedCityName})` : ''}
                          </span>
                        </div>

                        {/* 3. Required Solar Array Power */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_3_pv')}</span>
                          <span className="font-mono font-bold text-primary" dir="ltr">
                            {(result.solar.required_panel_power_w ?? 0).toLocaleString('en-US')} W ({result.solar.required_panel_power_kw ?? 0} kW)
                          </span>
                        </div>

                        {/* 4. Recommended Panel Model & Power */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_4_panel_model')}</span>
                          <span className="font-semibold text-foreground text-[11px]">
                            {t('calculator.pt_4_brand_val')
                              .replace('{model}', result.solar.panel_model_name || 'AE-620M')
                              .replace('{power}', String(result.solar.panel_rated_power_w ?? 620))
                              .replace('{brand}', result.solar.panel_brand || 'AbarEnergy')}
                          </span>
                        </div>

                        {/* 5. Recommended Panel Count */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_5_panel_cnt')}</span>
                          <span className="font-mono font-bold text-primary">
                            {t('calculator.pt_5_ceil_note').replace('{count}', String(result.solar.panel_count ?? 1))}
                          </span>
                        </div>

                        {/* 6. Actual Solar Array Capacity */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_6_actual_pv')}</span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
                            {(result.solar.actual_array_capacity_w ?? 0).toLocaleString('en-US')} W ({result.solar.actual_array_capacity_kw ?? 0} kW)
                          </span>
                        </div>

                        {/* 7. Selected Battery Chemistry */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_7_battery_chem')}</span>
                          <span className="font-semibold text-foreground">
                            {result.battery.battery_type === 'lithium'
                              ? t('calculator.battery_lithium_opt')
                              : t('calculator.battery_lead_acid_opt')}
                          </span>
                        </div>

                        {/* 8. Required Battery Bank Capacity */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_8_battery_cap')}</span>
                          <span className="font-mono font-bold text-foreground" dir="ltr">
                            {(result.battery.battery_capacity_ah ?? 0).toLocaleString('en-US')} Ah ({result.battery.battery_energy_kwh ?? 0} kWh)
                          </span>
                        </div>

                        {/* 9. Autonomy Days */}
                        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                          <span className="text-muted-foreground">{t('calculator.pt_9_autonomy')}</span>
                          <span className="font-mono font-bold text-foreground">
                            {result.battery.autonomy_days} {t('calculator.days_unit')}
                          </span>
                        </div>

                        {/* 10. Step-by-Step Engineering Explanation */}
                        <div className="p-3 rounded-lg bg-card border border-border/60 space-y-2">
                          <span className="font-bold text-foreground block text-[11px]">
                            {t('calculator.pt_10_steps')}
                          </span>
                          <div className="space-y-1.5 text-[10px] text-muted-foreground leading-relaxed">
                            <p>
                              • <strong>{t('calculator.step_1_lbl')}</strong> {t('calculator.step_1_desc')}{' '}
                              <span className="font-mono text-foreground font-semibold" dir="ltr">
                                {(result.energy.total_energy_wh ?? 0).toLocaleString('en-US')} Wh/day
                              </span>.
                            </p>
                            <p>
                              • <strong>{t('calculator.step_2_lbl')}</strong> {t('calculator.step_2_desc')}{' '}
                              <span className="font-mono text-primary font-semibold" dir="ltr">
                                {solarBreakdownText}
                              </span>.
                            </p>
                            <p>
                              • <strong>{t('calculator.step_3_lbl')}</strong>{' '}
                              {t('calculator.step_3_desc').replace('{power}', String(result.solar.panel_rated_power_w ?? 620))}{' '}
                              <span className="font-mono text-primary font-semibold" dir="ltr">
                                {result.solar.panel_breakdown || ''}
                              </span>
                              , {t('calculator.step_3_actual')}{' '}
                              <span className="font-mono text-foreground font-semibold" dir="ltr">
                                {(result.solar.actual_array_capacity_w ?? 0).toLocaleString('en-US')} W
                              </span>.
                            </p>
                            <p>
                              • <strong>{t('calculator.step_4_lbl')}</strong>{' '}
                              {t('calculator.step_4_desc').replace('{voltage}', String(result.battery.nominal_voltage_v ?? 48))}{' '}
                              <span className="font-mono text-primary font-semibold" dir="ltr">
                                {batteryBreakdownText}
                              </span>.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Engineering Boundaries Notice (Strict Compliance) */}
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] text-muted-foreground space-y-1">
                      <p className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1">
                        <Info className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        {t('calculator.boundaries_title')}
                      </p>
                      <ul className="list-disc list-inside space-y-0.5 text-[10px] leading-relaxed">
                        <li>
                          <strong>{t('calculator.boundary_inverter_title')}</strong> {t('calculator.boundary_inverter_desc')}
                        </li>
                        <li>
                          <strong>{t('calculator.boundary_battery_title')}</strong> {t('calculator.boundary_battery_desc')}
                        </li>
                        <li>
                          <strong>{t('calculator.boundary_env_title')}</strong> {t('calculator.boundary_env_desc')}
                        </li>
                      </ul>
                    </div>

                    {/* Action Buttons: Energy Card, PDF Download & Consultation */}
                    <div className="space-y-2.5 pt-1">
                      {result.history_id && (
                        <Button
                          type="button"
                          onClick={handleOpenEnergyCard}
                          disabled={creatingCard}
                          data-testid="open-energy-card-btn"
                          className="h-10 w-full bg-emerald-600 text-white hover:bg-emerald-700 font-semibold gap-2"
                        >
                          {creatingCard ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CreditCard className="h-4 w-4" />
                          )}
                          {t('energy_card.open_card_cta')}
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleDownloadPdf}
                        disabled={downloadingPdf}
                        className="h-10 w-full border-primary/30 text-primary hover:bg-brand-soft font-semibold gap-2"
                      >
                        {downloadingPdf ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileDown className="h-4 w-4" />
                        )}
                        {t('calculator.download_pdf')}
                      </Button>

                      <Link
                        href={`/${locale}/contact`}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-brand-strong transition-colors"
                      >
                        <Leaf className="h-4 w-4" />
                        {t('calculator.request_consultation')}
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* Placeholder before calculation */
                  <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-8 text-center sm:p-12">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                      <Calculator className="h-6 w-6" />
                    </div>
                    <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                      {t('calculator.placeholder_hint')}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground max-w-xs mx-auto">
                      {t('calculator.placeholder_desc')}
                    </p>
                  </div>
                )}

                {/* Phase 18: Gamification & Achievements Progress */}
                <GamificationPanel progress={gamificationProgress} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Phase 18: Energy Card Preview, Download & Share Modal */}
      <EnergyCardModal
        key={energyCard?.id || 'none'}
        open={cardModalOpen}
        onOpenChange={setCardModalOpen}
        card={energyCard}
        onCardUpdated={(updated) => setEnergyCard(updated)}
        onGamificationUpdated={(prog) => setGamificationProgress(prog)}
      />

      {/* Custom Appliance Dialog */}
      <CustomApplianceDialog
        open={customDialogOpen}
        onOpenChange={setCustomDialogOpen}
        onAddCustom={(app) => {
          setSelectedAppliances((prev) => [...prev, app]);
          setActiveApplianceId(app.id);
        }}
      />
    </InternalPageShell>
  );
}
