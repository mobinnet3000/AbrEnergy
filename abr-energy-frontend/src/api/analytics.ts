import axiosInstance from './axios';

export interface AnalyticsFilterQuery {
  start_date?: string;
  end_date?: string;
  province_id?: string;
  city_id?: string;
  zone_id?: string;
  category_id?: string;
  appliance_id?: string;
  panel_model?: string;
  system_type?: string;
  battery_type?: string;
  status?: string;
}

export interface KpiEntry {
  status: 'AVAILABLE' | 'UNAVAILABLE';
  value: number | null;
  unit: string;
  previous_value?: number | null;
  delta_pct?: number | null;
  reason?: string;
  anonymous_sessions_count?: number;
}

export interface AnalyticsOverviewResponse {
  kpis: {
    total_calculations: KpiEntry;
    successful_calculations: KpiEntry;
    failed_calculations: KpiEntry;
    completion_rate: KpiEntry;
    registered_calculator_users: KpiEntry;
    active_calculator_users: KpiEntry;
    avg_daily_consumption_wh: KpiEntry;
    avg_pv_capacity_kw: KpiEntry;
    avg_panel_count: KpiEntry;
    avg_battery_capacity_ah: KpiEntry;
    energy_cards_created: KpiEntry;
    energy_cards_public: KpiEntry;
  };
  comparison_period: { start_date: string; end_date: string } | null;
  timezone: string;
}

export interface TrendPoint {
  date: string;
  calculations: number;
  successful_calculations: number;
  new_calculator_users: number;
  energy_cards_created: number;
}

export interface AnalyticsTrendsResponse {
  granularity: 'daily' | 'weekly' | 'monthly';
  timezone: string;
  series: TrendPoint[];
  failed_calculations_series: { status: 'UNAVAILABLE'; reason: string };
}

export interface ApplianceUsageItem {
  appliance_id: string | null;
  name: string;
  is_custom: boolean;
  usage_count: number;
  total_quantity: number;
  avg_daily_hours: number;
  total_energy_wh: number;
  energy_share_pct: number;
}

export interface VariantUsageItem {
  variant_id: string;
  appliance_id: string | null;
  appliance_name: string;
  variant_name: string;
  usage_count: number;
  total_energy_wh: number;
}

export interface CategoryShareItem {
  category_id: string;
  category_name: string;
  calculation_count: number;
  item_count: number;
  total_energy_wh: number;
  energy_share_pct: number;
}

export interface AnalyticsAppliancesResponse {
  snapshot_coverage: {
    records_with_snapshot: number;
    records_without_snapshot: number;
    total_energy_wh: number;
  };
  top_appliances: ApplianceUsageItem[];
  variant_usage: VariantUsageItem[];
  category_share: CategoryShareItem[];
}

export interface GeoBucket {
  province?: string;
  city?: string;
  zone_code?: string | null;
  zone_name?: string;
  zone_status?: 'VERIFIED' | 'UNRESOLVED';
  is_unknown?: boolean;
  calculations_count: number;
  avg_daily_consumption_wh: number | null;
  avg_pv_capacity_kw: number | null;
  avg_panel_count: number | null;
}

export interface AnalyticsGeographyResponse {
  by_province: GeoBucket[];
  by_city: GeoBucket[];
  by_zone: GeoBucket[];
}

export interface DistributionBucket {
  label: string;
  count: number;
}

export interface AnalyticsCapacityResponse {
  pv_capacity_distribution: DistributionBucket[];
  panel_count_distribution: DistributionBucket[];
  battery_capacity_distribution: DistributionBucket[];
  system_voltage_distribution: DistributionBucket[];
  panel_model_distribution: DistributionBucket[];
  system_type_distribution: DistributionBucket[];
  battery_type_distribution: DistributionBucket[];
}

export interface AnalyticsCalculationRow {
  id: string;
  created_at: string;
  city: string;
  province: string;
  zone_name: string;
  appliance_count: number;
  daily_consumption_wh: number;
  daily_consumption_kwh: number;
  panel_capacity_kw: number;
  panel_count: number;
  panel_model: string | null;
  battery_capacity_ah: number;
  battery_type: string;
  system_type: string;
  status: string;
}

export interface AnalyticsCalculationsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AnalyticsCalculationRow[];
}

export interface AnalyticsFilterOptionsResponse {
  provinces: Array<{ id: string; name: string; name_en: string }>;
  cities: Array<{ id: string; name: string; name_en: string; province_id: string; zone_id: string | null }>;
  zones: Array<{ id: string; code: string; display_name: string }>;
  categories: Array<{ id: string; name: string; name_en: string }>;
  appliances: Array<{ id: string; name: string; name_en: string; category_id: string | null }>;
  panel_models: string[];
  system_types: Array<{ value: string; label: string }>;
  battery_types: Array<{ value: string; label: string }>;
}

function cleanParams(params: object) {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && (typeof v === 'string' || typeof v === 'number')) {
      out[k] = v;
    }
  }
  return out;
}

export const analyticsApi = {
  getFilters: () =>
    axiosInstance.get<AnalyticsFilterOptionsResponse>('/admin/analytics/filters/').then((r) => r.data),

  getOverview: (params: AnalyticsFilterQuery) =>
    axiosInstance
      .get<AnalyticsOverviewResponse>('/admin/analytics/overview/', { params: cleanParams(params) })
      .then((r) => r.data),

  getTrends: (params: AnalyticsFilterQuery & { granularity: 'daily' | 'weekly' | 'monthly' }) =>
    axiosInstance
      .get<AnalyticsTrendsResponse>('/admin/analytics/trends/', { params: cleanParams(params) })
      .then((r) => r.data),

  getAppliances: (params: AnalyticsFilterQuery) =>
    axiosInstance
      .get<AnalyticsAppliancesResponse>('/admin/analytics/appliances/', { params: cleanParams(params) })
      .then((r) => r.data),

  getGeography: (params: AnalyticsFilterQuery) =>
    axiosInstance
      .get<AnalyticsGeographyResponse>('/admin/analytics/geography/', { params: cleanParams(params) })
      .then((r) => r.data),

  getCapacity: (params: AnalyticsFilterQuery) =>
    axiosInstance
      .get<AnalyticsCapacityResponse>('/admin/analytics/capacity/', { params: cleanParams(params) })
      .then((r) => r.data),

  getCalculations: (params: AnalyticsFilterQuery & { page?: number; page_size?: number; ordering?: string }) =>
    axiosInstance
      .get<AnalyticsCalculationsResponse>('/admin/analytics/calculations/', {
        params: cleanParams(params),
      })
      .then((r) => r.data),

  downloadExcel: async (
    params: AnalyticsFilterQuery,
    onProgress?: (pct: number) => void,
  ): Promise<void> => {
    const res = await axiosInstance.get<Blob>('/admin/analytics/export/', {
      params: cleanParams(params),
      responseType: 'blob',
      onDownloadProgress: (evt) => {
        if (onProgress && evt.total && evt.total > 0) {
          onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
    });
    const disposition = res.headers['content-disposition'] as string | undefined;
    let filename = 'abarenergy_analytics.xlsx';
    if (disposition) {
      const match = /filename="?([^"]+)"?/i.exec(disposition);
      if (match?.[1]) filename = match[1];
    }
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
