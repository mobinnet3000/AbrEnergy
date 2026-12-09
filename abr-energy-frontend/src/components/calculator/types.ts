import type { ApplianceItem, ApplianceVariantItem, ApplianceCategoryItem } from '@/api/calculator';

export type ApplianceIconKey =
  | 'lighting'
  | 'refrigerator'
  | 'tv'
  | 'ac'
  | 'cooler'
  | 'computer'
  | 'kettle'
  | 'microwave'
  | 'pump'
  | 'washing_machine'
  | 'fan'
  | 'generic';

export type BuildingZoneKey = 'living' | 'kitchen' | 'climate' | 'utility' | 'rooftop';

export interface SelectedAppliance {
  id: string;
  catalogId?: string;
  variantId?: string;
  name: string;
  variantName?: string;
  categorySlug: string;
  categoryName: string;
  icon: ApplianceIconKey;
  power_w: number;
  quantity: number;
  usage_hours: number;
  default_hours?: number;
  min_hours?: number;
  max_hours?: number;
  isActive?: boolean;
  custom_power_allowed?: boolean;
  isLegacySnapshot?: boolean;
  zone: BuildingZoneKey;
}

export interface CategoryBreakdown {
  slug: string;
  name: string;
  totalWh: number;
  totalKwh: number;
  percentage: number;
  applianceCount: number;
  color: string;
}

export interface LiveConsumptionMetrics {
  totalTypesCount: number;
  totalPhysicalCount: number;
  totalWh: number;
  totalKwh: number;
  categoryBreakdowns: CategoryBreakdown[];
  topConsumers: Array<{
    name: string;
    wh: number;
    kwh: number;
    percentage: number;
    quantity: number;
  }>;
}

export { type ApplianceItem, type ApplianceVariantItem, type ApplianceCategoryItem };
