import { z } from "zod";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

const finiteNumber = z.number().finite();
const uuidSchema = z.string().regex(uuidPattern, "UUID tidak valid");
const isoDateSchema = z
  .string()
  .regex(isoDatePattern, "Tanggal harus berformat YYYY-MM-DD");

export const weatherCategorySchema = z.enum([
  "cerah",
  "berawan",
  "ringan",
  "sedang",
  "deras",
]);

export const weatherRecordSchema = z.object({
  business_id: uuidSchema.nullable().optional(),
  log_date: isoDateSchema,
  forecast_datetime: z.string().nullable().optional(),
  temperature: finiteNumber.nullable().optional(),
  temperature_min: finiteNumber.nullable().optional(),
  temperature_max: finiteNumber.nullable().optional(),
  rainfall_mm: finiteNumber.min(0).nullable().optional(),
  rain_likelihood: finiteNumber.min(0).max(100).nullable().optional(),
  weather_condition: z.string().min(1),
  weather_category: weatherCategorySchema,
  source: z.string().default("provided"),
  fetched_at: z.string().optional(),
});

export const weatherForecastResponseSchema = z.object({
  latitude: finiteNumber.min(-90).max(90),
  longitude: finiteNumber.min(-180).max(180),
  timezone: z.string(),
  source: z.string(),
  daily_forecasts: z.array(weatherRecordSchema),
  cached: z.boolean().default(false),
});

export const historicalLogInputSchema = z
  .object({
    log_date: isoDateSchema,
    produced_qty: z.number().int().min(0),
    sold_qty: z.number().int().min(0),
    leftover_qty: z.number().int().min(0).default(0),
    stockout: z.boolean().default(false),
    opening_stock_qty: z.number().int().min(0).default(0),
  })
  .refine(
    (row) =>
      row.sold_qty + row.leftover_qty <=
      row.opening_stock_qty + row.produced_qty,
    {
      message: "Terjual dan sisa melebihi stok awal ditambah produksi",
    },
  );

export const menuForecastInputSchema = z
  .object({
    menu_id: uuidSchema,
    name: z.string().min(1),
    category: z.string().nullable().optional(),
    selling_price: finiteNumber.min(0),
    estimated_cost: finiteNumber.min(0).default(0),
    shelf_life: finiteNumber.min(0.5).max(7.0).default(1.0),
    batch_min: z.number().int().min(1).default(1),
    capacity_max: z.number().int().min(1).default(150),
    demand_prior: finiteNumber.min(0).nullable().optional(),
    current_inventory_qty: z.number().int().min(0).nullable().optional(),
    stockout_cost: finiteNumber.min(0).default(0),
    waste_cost_per_unit: finiteNumber.min(0).nullable().optional(),
    recent_history: z.array(historicalLogInputSchema).max(730).default([]),
  })
  .refine(
    (menu) => {
      const dates = menu.recent_history.map((h) => h.log_date);
      return new Set(dates).size === dates.length;
    },
    { message: "Riwayat harus berisi satu catatan per tanggal" },
  );

export const keyFactorSchema = z.object({
  factor: z.string().min(1),
  label: z.string().min(1),
  impact: z.string(),
  direction: z.enum(["positive", "negative", "neutral"]).default("positive"),
  impact_pct: finiteNumber.nullable().optional(),
  evidence: z.string().nullable().optional(),
});

export const weatherScenarioPlanSchema = z.object({
  cerah: z.number().int().min(0),
  ringan: z.number().int().min(0),
  deras: z.number().int().min(0),
});

export const menuForecastResultSchema = z.object({
  menu_id: uuidSchema,
  name: z.string().min(1),
  category: z.string().nullable().optional(),
  selling_price: finiteNumber.min(0),
  estimated_cost: finiteNumber.min(0),
  batch_min: z.number().int().min(1),
  capacity_max: z.number().int().min(1),
  shelf_life: finiteNumber.min(0.5),
  current_inventory_qty: z.number().int().min(0),
  predicted_sales: z.number().int().min(0),
  demand_mean: finiteNumber.min(0),
  recommended_production: z.number().int().min(0),
  order_up_to_qty: z.number().int().min(0),
  min_production: z.number().int().min(0),
  max_production: z.number().int().min(0),
  uncertainty_lower: z.number().int().min(0),
  uncertainty_upper: z.number().int().min(0),
  uncertainty_std: finiteNumber.min(0),
  waste_risk_percentage: finiteNumber.min(0).max(100),
  stockout_risk_percentage: finiteNumber.min(0).max(100),
  expected_leftover: z.number().int().min(0),
  estimated_waste_cost: finiteNumber.min(0),
  estimated_money_saved: finiteNumber.min(0),
  critical_ratio: finiteNumber.min(0).max(1),
  model_name: z.string().min(1),
  model_version: z.string().min(1),
  explanation_text: z.string().min(1),
  key_factors: z.array(keyFactorSchema).default([]),
  scenarios: weatherScenarioPlanSchema,
});

export const forecastRequestSchema = z
  .object({
    business_id: uuidSchema,
    target_date: isoDateSchema,
    weather: weatherRecordSchema.nullable().optional(),
    latitude: finiteNumber.min(-90).max(90).nullable().optional(),
    longitude: finiteNumber.min(-180).max(180).nullable().optional(),
    menus: z.array(menuForecastInputSchema).min(1).max(50),
  })
  .refine((req) => (req.latitude == null) === (req.longitude == null), {
    message: "Latitude dan longitude harus diisi bersama",
  })
  .refine(
    (req) => {
      const ids = req.menus.map((m) => m.menu_id);
      return new Set(ids).size === ids.length;
    },
    { message: "Menu tidak boleh duplikat" },
  );

export const forecastResponseSchema = z.object({
  business_id: uuidSchema,
  target_date: isoDateSchema,
  generated_at: z.string(),
  model_version: z.string().min(1),
  weather: weatherRecordSchema,
  hero_menu_id: uuidSchema.nullable().optional(),
  menu_recommendations: z.array(menuForecastResultSchema),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export type WeatherCategory = z.infer<typeof weatherCategorySchema>;
export type WeatherRecord = z.infer<typeof weatherRecordSchema>;
export type WeatherForecastResponse = z.infer<typeof weatherForecastResponseSchema>;
export type HistoricalLogInput = z.infer<typeof historicalLogInputSchema>;
export type MenuForecastInput = z.infer<typeof menuForecastInputSchema>;
export type KeyFactor = z.infer<typeof keyFactorSchema>;
export type WeatherScenarioPlan = z.infer<typeof weatherScenarioPlanSchema>;
export type MenuForecastResult = z.infer<typeof menuForecastResultSchema>;
export type ForecastRequest = z.infer<typeof forecastRequestSchema>;
export type ForecastResponse = z.infer<typeof forecastResponseSchema>;
