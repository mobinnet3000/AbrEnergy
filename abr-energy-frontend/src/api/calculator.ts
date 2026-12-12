import axiosInstance from './axios';

export interface ApplianceCategoryItem {
  id: string;
  name: string;
  name_en?: string;
  name_ar?: string;
  localized_name?: string;
  slug: string;
  icon?: string;
  image?: string | null;
  display_order: number;
  is_active: boolean;
  appliances_count?: number;
}

export interface ApplianceVariantItem {
  id: string;
  appliance: string;
  appliance_name?: string;
  localized_appliance_name?: string;
  category_id?: string;
  category_name?: string;
  name: string;
  name_en?: string;
  name_ar?: string;
  localized_name?: string;
  model_identifier?: string;
  power_w: number | null;
  default_daily_hours: number | null;
  default_quantity?: number;
  min_daily_hours?: number | null;
  max_daily_hours?: number | null;
  image?: string | null;
  image_url?: string;
  is_active: boolean;
  display_order: number;
  is_complete: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ApplianceItem {
  id: string;
  category?: string | null;
  category_detail?: ApplianceCategoryItem | null;
  category_name?: string;
  subcategory?: string;
  effective_category: string;
  localized_category_name?: string;
  name: string;
  name_en?: string;
  name_ar?: string;
  localized_name?: string;
  description?: string;
  image?: string | null;
  image_url?: string;
  icon?: string;
  default_power_w: number | null;
  default_daily_hours: number | null;
  default_quantity?: number;
  min_daily_hours?: number | null;
  max_daily_hours?: number | null;
  model_or_variant?: string;
  is_active: boolean;
  display_order: number;
  is_complete: boolean;
  variants: ApplianceVariantItem[];
  created_at?: string;
  updated_at?: string;
}

export interface SolarZoneItem {
  id: string;
  code: string;
  name: string;
  name_en?: string;
  name_ar?: string;
  display_name: string;
  psh_value: number;
  color: string;
  min_psh?: number | null;
  max_psh?: number | null;
  classification_rule?: string;
  description?: string;
  source_info?: string;
  is_active: boolean;
  display_order: number;
  cities_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProvinceItem {
  id: string;
  name: string;
  name_en?: string;
  slug: string;
  is_active: boolean;
  cities_count?: number;
}

export interface CityItem {
  id: string;
  province: string;
  province_name?: string;
  name: string;
  name_en?: string;
  slug?: string;
  latitude?: string;
  longitude?: string;
  psh: number;
  average_temperature?: number | null;
  optimum_tilt?: number | null;
  zone?: string | null;
  zone_code?: string | null;
  zone_name?: string | null;
  zone_name_en?: string | null;
  zone_name_ar?: string | null;
  zone_display_name?: string | null;
  zone_color?: string | null;
  zone_psh?: number | null;
  source_info?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CityImportStats {
  source_file: string;
  total_rows_scanned: number;
  provinces_created: number;
  provinces_existing: number;
  cities_created: number;
  cities_updated: number;
  rejected_rows: Array<{
    row: number;
    reason: string;
    data: Record<string, unknown>;
  }>;
  rejected_count: number;
  total_provinces: number;
  total_cities: number;
}

export interface SolarPanelItem {
  id: string;
  name: string;
  name_en?: string;
  name_ar?: string;
  localized_name?: string;
  model_name: string;
  brand: string;
  rated_power_w: number;
  description?: string;
  efficiency_pct?: number | null;
  product?: string | null;
  product_sku?: string;
  is_active: boolean;
  is_default: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

// ==============================================================================
// Admin API Methods
// ==============================================================================

export const adminCalculatorApi = {
  // Appliances
  listAppliances: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/appliances/', { params });
    return res.data;
  },
  getAppliance: async (id: string): Promise<ApplianceItem> => {
    const res = await axiosInstance.get(`/calculator/admin/appliances/${id}/`);
    return res.data;
  },
  createAppliance: async (data: Partial<ApplianceItem>): Promise<ApplianceItem> => {
    const res = await axiosInstance.post('/calculator/admin/appliances/', data);
    return res.data;
  },
  updateAppliance: async (id: string, data: Partial<ApplianceItem>): Promise<ApplianceItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/appliances/${id}/`, data);
    return res.data;
  },
  deleteAppliance: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/appliances/${id}/`);
  },
  toggleApplianceActive: async (id: string): Promise<{ id: string; is_active: boolean; message: string }> => {
    const res = await axiosInstance.post(`/calculator/admin/appliances/${id}/toggle-active/`);
    return res.data;
  },

  // Appliance Variants
  addVariant: async (applianceId: string, data: Partial<ApplianceVariantItem>): Promise<ApplianceVariantItem> => {
    const res = await axiosInstance.post(`/calculator/admin/appliances/${applianceId}/variants/`, data);
    return res.data;
  },
  updateVariant: async (id: string, data: Partial<ApplianceVariantItem>): Promise<ApplianceVariantItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/variants/${id}/`, data);
    return res.data;
  },
  deleteVariant: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/variants/${id}/`);
  },
  toggleVariantActive: async (id: string): Promise<{ id: string; is_active: boolean; message: string }> => {
    const res = await axiosInstance.post(`/calculator/admin/variants/${id}/toggle-active/`);
    return res.data;
  },

  // Categories
  listCategories: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/categories/', { params });
    return res.data;
  },
  createCategory: async (data: Partial<ApplianceCategoryItem>): Promise<ApplianceCategoryItem> => {
    const res = await axiosInstance.post('/calculator/admin/categories/', data);
    return res.data;
  },
  updateCategory: async (id: string, data: Partial<ApplianceCategoryItem>): Promise<ApplianceCategoryItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/categories/${id}/`, data);
    return res.data;
  },
  deleteCategory: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/categories/${id}/`);
  },

  // Solar Radiation Zones
  listZones: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/zones/', { params });
    return res.data;
  },
  getZone: async (id: string): Promise<SolarZoneItem> => {
    const res = await axiosInstance.get(`/calculator/admin/zones/${id}/`);
    return res.data;
  },
  createZone: async (data: Partial<SolarZoneItem>): Promise<SolarZoneItem> => {
    const res = await axiosInstance.post('/calculator/admin/zones/', data);
    return res.data;
  },
  updateZone: async (id: string, data: Partial<SolarZoneItem>): Promise<SolarZoneItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/zones/${id}/`, data);
    return res.data;
  },
  deleteZone: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/zones/${id}/`);
  },

  // Provinces & Cities
  listProvinces: async (): Promise<ProvinceItem[]> => {
    const res = await axiosInstance.get('/calculator/admin/provinces/');
    return res.data;
  },
  listCities: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/cities/', { params });
    return res.data;
  },
  getCity: async (id: string): Promise<CityItem> => {
    const res = await axiosInstance.get(`/calculator/admin/cities/${id}/`);
    return res.data;
  },
  createCity: async (data: Partial<CityItem>): Promise<CityItem> => {
    const res = await axiosInstance.post('/calculator/admin/cities/', data);
    return res.data;
  },
  updateCity: async (id: string, data: Partial<CityItem>): Promise<CityItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/cities/${id}/`, data);
    return res.data;
  },
  deleteCity: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/cities/${id}/`);
  },
  bulkAssignZone: async (cityIds: string[], zoneId: string | null): Promise<{ success: boolean; updated_count: number; message: string }> => {
    const res = await axiosInstance.post('/calculator/admin/cities/bulk-assign-zone/', {
      city_ids: cityIds,
      zone_id: zoneId,
    });
    return res.data;
  },
  triggerExcelImport: async (options?: { file_path?: string; assign_zones?: boolean }): Promise<{ success: boolean; stats: CityImportStats; message: string }> => {
    const res = await axiosInstance.post('/calculator/admin/cities/import-excel/', options || {});
    return res.data;
  },

  // Solar Panels (Phase 16)
  listPanels: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/panels/', { params });
    return res.data;
  },
  getPanel: async (id: string): Promise<SolarPanelItem> => {
    const res = await axiosInstance.get(`/calculator/admin/panels/${id}/`);
    return res.data;
  },
  createPanel: async (data: Partial<SolarPanelItem>): Promise<SolarPanelItem> => {
    const res = await axiosInstance.post('/calculator/admin/panels/', data);
    return res.data;
  },
  updatePanel: async (id: string, data: Partial<SolarPanelItem>): Promise<SolarPanelItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/panels/${id}/`, data);
    return res.data;
  },
  deletePanel: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/panels/${id}/`);
  },
  togglePanelActive: async (id: string): Promise<{ id: string; is_active: boolean; message: string }> => {
    const res = await axiosInstance.post(`/calculator/admin/panels/${id}/toggle-active/`);
    return res.data;
  },
  setPanelDefault: async (id: string): Promise<{ id: string; is_default: boolean; is_active: boolean; message: string }> => {
    const res = await axiosInstance.post(`/calculator/admin/panels/${id}/set-default/`);
    return res.data;
  },
};

// ==============================================================================
// Public Calculator Catalog API Methods
// ==============================================================================

export const publicCalculatorCatalogApi = {
  getAppliances: async (): Promise<{ count: number; results: ApplianceItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/appliances/');
    return res.data;
  },
  getCategories: async (): Promise<{ count: number; results: ApplianceCategoryItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/categories/');
    return res.data;
  },
  getProvinces: async (): Promise<{ count: number; results: ProvinceItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/provinces/');
    return res.data;
  },
  getCities: async (params?: { province_id?: string; province?: string }): Promise<{ count: number; results: CityItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/cities/', { params });
    return res.data;
  },
  getZones: async (): Promise<{ count: number; results: SolarZoneItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/zones/');
    return res.data;
  },
  getPanels: async (): Promise<{ count: number; results: SolarPanelItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/panels/');
    return res.data;
  },
};

// ==============================================================================
// Phase 18: Energy Card & Gamification Types and API Methods
// ==============================================================================

export interface AchievementItem {
  id: string;
  code: string;
  title_fa: string;
  title_en: string;
  title_ar: string;
  description_fa: string;
  description_en: string;
  description_ar: string;
  icon: string;
  category: string;
  points: number;
  display_order: number;
  is_active?: boolean;
  unlocked?: boolean;
  unlocked_at?: string | null;
}

export interface EnvironmentalMetricsStatus {
  available: boolean;
  status?: 'VERIFIED' | 'PROVISIONAL' | 'UNAVAILABLE' | string;
  is_verified?: boolean;
  reference_tree_species?: string;
  reference_tree_age_years?: number;
  annual_co2_avoided_kg?: number | null;
  tree_equivalent_annual?: number | null;
  co2_emission_factor_kg_per_kwh?: number | null;
  annual_co2_absorption_kg?: number | null;
  source_title?: string;
  doi?: string;
  methodology?: string;
  geographical_scope?: string;
  valid_from?: string | null;
  version?: string;
  uncertainty?: Record<string, unknown>;
  reason?: string | null;
}

export interface DocumentedEnvironmentalImpact {
  available: boolean;
  daily_energy_kwh?: number;
  annual_displaced_kwh?: number;
  annual_co2_avoided_kg?: number;
  annual_co2_avoided_tonnes?: number;
  urban_tree_equivalent_annual?: number;
  grid_factor?: {
    region: string;
    value: number;
    unit: string;
    reference_year: number;
    source: string;
    source_url: string;
    last_reviewed: string;
    methodology: string;
  };
  tree_factor?: {
    value_metric_tons: number;
    unit: string;
    source: string;
    source_url: string;
    last_reviewed: string;
    methodology: string;
  };
}

export interface PublicPshZone {
  code: string;
  zone_number: number;
  name_fa: string;
  name_en: string;
  name_ar: string;
  name: string;
  color: string;
  description: string;
}

export interface BrandContext {
  brand_en: string;
  brand_local: string;
  site_url: string;
  site_display: string;
}

export interface CalculationHistoryDetail {
  id: string;
  city: string;
  system_type: string;
  daily_consumption: number | string;
  daily_consumption_wh?: number | null;
  irradiation: number | string;
  battery_type: 'lithium' | 'lead_acid' | string;
  nominal_voltage_v?: number | null;
  panel_capacity: number | string;
  actual_array_capacity_kw?: number | null;
  actual_array_capacity_w?: number | null;
  panel_count: number;
  battery_capacity: number | string;
  battery_energy_kwh?: number | null;
  autonomy_days: number | string;
  appliances: Array<{
    is_custom?: boolean;
    appliance_id?: string;
    variant_id?: string | null;
    name: string;
    power_w: number;
    quantity: number;
    usage_hours: number;
    icon?: string;
    category_slug?: string;
    category_name?: string;
    category_name_en?: string;
    category_name_ar?: string;
    appliance_name?: string;
    appliance_name_en?: string;
    appliance_name_ar?: string;
    variant_name?: string;
    variant_name_en?: string;
    variant_name_ar?: string;
    catalog_is_active?: boolean;
    variant_is_active?: boolean;
    min_daily_hours?: number | null;
    max_daily_hours?: number | null;
  }>;
  has_pdf: boolean;
  energy_card?: {
    id: string;
    is_public: boolean;
    display_name: string;
  } | null;
  calculation_details?: {
    energy?: {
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
    solar?: {
      psh: number;
      required_panel_power_w: number;
      required_panel_power_kw: number;
      panel_count: number;
      actual_array_capacity_w: number;
      actual_array_capacity_kw: number;
    };
    battery?: {
      battery_type: string;
      nominal_voltage_v: number;
      autonomy_days: number;
      battery_capacity_ah: number;
      battery_energy_wh: number;
      battery_energy_kwh: number;
    };
  };
  environmental_impact?: DocumentedEnvironmentalImpact;
  psh_zone?: PublicPshZone | null;
  visual_panel_count?: number;
  brand?: BrandContext;
  created_at: string;
}

export interface GamificationProgress {
  total_points: number;
  level: number;
  level_key: string;
  next_level_points: number | null;
  progress_pct: number;
  calculations_count: number;
  cards_created_count: number;
  cards_shared_count: number;
  explored_categories_count: number;
  unlocked_count: number;
  total_achievements: number;
  achievements: AchievementItem[];
  newly_unlocked?: AchievementItem[];
  level_up?: {
    leveled_up: boolean;
    previous_level: number;
    new_level: number;
    level_key: string;
  };
  environmental_metrics: EnvironmentalMetricsStatus;
}

export interface EnergyCardOwner {
  id: string;
  display_name: string;
  city: string;
  province: string;
  panel_count: number;
  visual_panel_count?: number;
  panel_model_name: string;
  panel_rated_power_w: number | string;
  actual_array_capacity_w: number | string;
  actual_array_capacity_kw: number | string;
  battery_type: 'lithium' | 'lead_acid' | string;
  battery_capacity_ah: number | string;
  battery_energy_kwh: number | string;
  daily_consumption_wh: number | string;
  daily_consumption_kwh: number | string;
  psh: number | string;
  psh_zone?: PublicPshZone | null;
  autonomy_days: number | string;
  calculated_at: string;
  unlocked_achievement_codes: string[];
  is_public: boolean;
  has_active_share_token?: boolean;
  active_share_token?: string | null;
  phone_collected: boolean;
  phone_verified: boolean;
  phone_consent: boolean;
  sharing_consent: boolean;
  environmental_metrics: EnvironmentalMetricsStatus;
  environmental_impact?: DocumentedEnvironmentalImpact;
  brand?: BrandContext;
  created_at: string;
  updated_at: string;
}

export interface PublicEnergyCard {
  display_name: string;
  city: string;
  province: string;
  panel_count: number;
  visual_panel_count?: number;
  panel_model_name: string;
  panel_rated_power_w: number | string;
  actual_array_capacity_w: number | string;
  actual_array_capacity_kw: number | string;
  battery_type: 'lithium' | 'lead_acid' | string;
  battery_capacity_ah: number | string;
  battery_energy_kwh: number | string;
  daily_consumption_wh: number | string;
  daily_consumption_kwh: number | string;
  psh: number | string;
  psh_zone?: PublicPshZone | null;
  autonomy_days: number | string;
  calculated_at: string;
  unlocked_achievement_codes: string[];
  unlocked_achievements: Array<{
    code: string;
    title_fa: string;
    title_en: string;
    title_ar: string;
    icon: string;
    points: number;
  }>;
  environmental_metrics: EnvironmentalMetricsStatus;
  environmental_impact?: DocumentedEnvironmentalImpact;
  brand?: BrandContext;
}

export const energyCardApi = {
  createCard: async (payload: {
    history_id: string;
    display_name?: string;
    province?: string;
  }): Promise<{
    card: EnergyCardOwner;
    newly_unlocked: AchievementItem[];
    gamification: GamificationProgress;
  }> => {
    const res = await axiosInstance.post('/calculator/cards/', payload);
    return res.data;
  },

  getCard: async (id: string): Promise<EnergyCardOwner> => {
    const res = await axiosInstance.get(`/calculator/cards/${id}/`);
    return res.data;
  },

  publishCard: async (
    id: string,
    payload: {
      phone_number: string;
      phone_consent: boolean;
      sharing_consent: boolean;
      display_name?: string;
    },
  ): Promise<{
    card: EnergyCardOwner;
    share_token: string;
    newly_unlocked: AchievementItem[];
    gamification: GamificationProgress;
  }> => {
    const res = await axiosInstance.post(`/calculator/cards/${id}/publish/`, payload);
    return res.data;
  },

  revokeCard: async (id: string): Promise<{ card: EnergyCardOwner }> => {
    const res = await axiosInstance.post(`/calculator/cards/${id}/revoke/`);
    return res.data;
  },

  regenerateToken: async (id: string): Promise<{ card: EnergyCardOwner; share_token: string }> => {
    const res = await axiosInstance.post(`/calculator/cards/${id}/regenerate-token/`);
    return res.data;
  },

  downloadPng: async (
    id: string,
    payload: { lang?: 'fa' | 'en' | 'ar'; share_token?: string } = {},
  ): Promise<Blob> => {
    const res = await axiosInstance.post(`/calculator/cards/${id}/download/`, payload, {
      responseType: 'blob',
    });
    return res.data;
  },

  getPublicCard: async (token: string): Promise<PublicEnergyCard> => {
    const res = await axiosInstance.get(`/calculator/cards/public/${encodeURIComponent(token)}/`);
    return res.data;
  },

  getGamificationProgress: async (): Promise<GamificationProgress> => {
    const res = await axiosInstance.get('/calculator/gamification/progress/');
    return res.data;
  },

  getHistoryDetail: async (id: string): Promise<CalculationHistoryDetail> => {
    const res = await axiosInstance.get(`/calculator/history/${encodeURIComponent(id)}/`);
    return res.data;
  },
};

export const adminAchievementsApi = {
  list: async (): Promise<{ results?: AchievementItem[] } | AchievementItem[]> => {
    const res = await axiosInstance.get('/calculator/admin/achievements/');
    return res.data;
  },
  create: async (data: Omit<AchievementItem, 'id' | 'unlocked' | 'unlocked_at'>): Promise<AchievementItem> => {
    const res = await axiosInstance.post('/calculator/admin/achievements/', data);
    return res.data;
  },
  update: async (id: string, data: Partial<AchievementItem>): Promise<AchievementItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/achievements/${id}/`, data);
    return res.data;
  },
  remove: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/achievements/${id}/`);
  },
};
