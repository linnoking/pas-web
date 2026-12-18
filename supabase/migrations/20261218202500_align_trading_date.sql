-- Samakan batas hari laporan dan rencana dengan tanggal dagang usaha (WIB),
-- bukan CURRENT_DATE database yang memakai UTC.
-- Fungsi pas_trading_date tetap menjadi satu-satunya sumber tanggal dagang:
-- warung biasa memakai tanggal kalender setempat, warung lewat tengah malam
-- memakai tanggal mulai usahanya sampai jam tutup.

DROP FUNCTION IF EXISTS public.get_dashboard_summary(uuid, integer);

CREATE FUNCTION public.get_dashboard_summary(
  p_business_id uuid,
  p_days integer DEFAULT 7,
  p_target_date date DEFAULT NULL
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_today DATE;
    v_total_produced INT := 0;
    v_total_sold INT := 0;
    v_total_leftover INT := 0;
    v_waste_pct NUMERIC(5, 2) := 0;
    v_total_revenue NUMERIC(14, 2) := 0;
    v_money_saved NUMERIC(14, 2) := 0;
    v_money_wasted NUMERIC(14, 2) := 0;

    v_prev_leftover INT := 0;
    v_waste_reduced_pct NUMERIC(5, 2) := 0;

    v_adherence_pct NUMERIC(5, 2) := 0;
    v_total_days_with_logs INT := 0;
    v_adherent_days INT := 0;
    v_streak_days INT := 0;
    v_check_date DATE;
    v_has_log BOOLEAN;
BEGIN
    IF NOT public.is_business_owner(p_business_id) THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan pemilik bisnis ini.';
    END IF;

    IF p_days IS NULL OR p_days < 1 THEN
        RAISE EXCEPTION 'Jumlah hari harus lebih dari 0.';
    END IF;

    v_today := COALESCE(p_target_date, public.pas_trading_date(p_business_id));
    IF v_today IS NULL THEN
        RAISE EXCEPTION 'Tanggal dagang usaha tidak ditemukan.';
    END IF;

    -- 1. Periode saat ini: p_days hari sampai tanggal dagang.
    SELECT
        COALESCE(SUM(COALESCE(l.produced_qty, l.portion_made, 0)), 0),
        COALESCE(SUM(COALESCE(l.sold_qty, 0)), 0),
        COALESCE(SUM(COALESCE(l.leftover_qty, 0)), 0),
        COALESCE(SUM(COALESCE(l.sold_qty, 0) * COALESCE(m.selling_price, m.price, 0)), 0),
        COALESCE(SUM(COALESCE(l.leftover_qty, 0) * COALESCE(m.estimated_cost, 0)), 0)
    INTO
        v_total_produced,
        v_total_sold,
        v_total_leftover,
        v_total_revenue,
        v_money_wasted
    FROM public.daily_logs l
    JOIN public.menus m ON m.id = l.menu_id
    WHERE l.business_id = p_business_id
      AND l.log_date >= v_today - (p_days - 1)
      AND l.log_date <= v_today;

    IF v_total_produced > 0 THEN
        v_waste_pct := ROUND((v_total_leftover::NUMERIC / v_total_produced::NUMERIC) * 100, 1);
    END IF;

    -- 2. Periode sebelumnya: p_days hari tepat sebelum periode saat ini.
    SELECT COALESCE(SUM(COALESCE(l.leftover_qty, 0)), 0)
    INTO v_prev_leftover
    FROM public.daily_logs l
    WHERE l.business_id = p_business_id
      AND l.log_date >= v_today - ((2 * p_days) - 1)
      AND l.log_date < v_today - (p_days - 1);

    IF v_prev_leftover > 0 THEN
        v_waste_reduced_pct := ROUND(((v_prev_leftover - v_total_leftover)::NUMERIC / v_prev_leftover::NUMERIC) * 100, 1);
    ELSE
        v_waste_reduced_pct := 0.0;
    END IF;

    -- 3. Estimasi penghematan murni dari tabel forecasts pada periode saat ini.
    SELECT COALESCE(SUM(f.estimated_money_saved), 0)
    INTO v_money_saved
    FROM public.forecasts f
    WHERE f.business_id = p_business_id
      AND f.forecast_date >= v_today - (p_days - 1)
      AND f.forecast_date <= v_today;

    -- 4. Hitung Adherence Rate Dinamis (% kepatuhan produksi vs rekomendasi)
    SELECT
        COUNT(DISTINCT l.log_date),
        COUNT(DISTINCT CASE WHEN ABS(COALESCE(l.produced_qty, l.portion_made, 0) - COALESCE(f.recommended_production, 0)) <= GREATEST(5, ROUND(COALESCE(f.recommended_production, 10) * 0.15)) THEN l.log_date END)
    INTO
        v_total_days_with_logs,
        v_adherent_days
    FROM public.daily_logs l
    LEFT JOIN public.forecasts f ON f.business_id = l.business_id AND f.menu_id = l.menu_id AND f.forecast_date = l.log_date
    WHERE l.business_id = p_business_id
      AND l.log_date >= v_today - (p_days - 1)
      AND l.log_date <= v_today;

    IF v_total_days_with_logs > 0 THEN
        v_adherence_pct := ROUND((v_adherent_days::NUMERIC / v_total_days_with_logs::NUMERIC) * 100, 1);
    ELSE
        v_adherence_pct := 0.0;
    END IF;

    -- 5. Hitung Streak Harian Berurutan dari data riil, berpatokan tanggal dagang.
    v_check_date := v_today;
    LOOP
        SELECT EXISTS(
            SELECT 1 FROM public.daily_logs
            WHERE business_id = p_business_id AND log_date = v_check_date
        ) INTO v_has_log;

        IF v_has_log THEN
            v_streak_days := v_streak_days + 1;
            v_check_date := v_check_date - 1;
        ELSE
            -- Jika tanggal dagang belum punya log, toleransi cek hari sebelumnya.
            IF v_check_date = v_today THEN
                v_check_date := v_check_date - 1;
            ELSE
                EXIT;
            END IF;
        END IF;

        IF v_streak_days >= 365 THEN
            EXIT;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'period_days', p_days,
        'total_produced', v_total_produced,
        'total_sold', v_total_sold,
        'total_wasted', v_total_leftover,
        'waste_percentage', v_waste_pct,
        'total_revenue', v_total_revenue,
        'estimated_money_saved', v_money_saved,
        'money_wasted', v_money_wasted,
        'waste_reduced_vs_prev_week_pct', v_waste_reduced_pct,
        'adherence_rate_pct', v_adherence_pct,
        'streak_days', v_streak_days
    );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.get_dashboard_summary(uuid, integer, date) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_today_plan(
  p_business_id uuid,
  p_target_date date DEFAULT NULL
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_biz RECORD;
    v_weather RECORD;
    v_menu_plans JSONB := '[]'::jsonb;
    v_hero_menu JSONB;
    v_target_date DATE;
BEGIN
    IF NOT public.is_business_owner(p_business_id) THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan pemilik bisnis ini.';
    END IF;

    v_target_date := COALESCE(p_target_date, public.pas_trading_date(p_business_id));
    IF v_target_date IS NULL THEN
        RAISE EXCEPTION 'Tanggal dagang usaha tidak ditemukan.';
    END IF;

    SELECT id, name, category, address, open_time, close_time
    INTO v_biz
    FROM public.businesses
    WHERE id = p_business_id;

    -- Ambil data cuaca hari target
    SELECT
        weather_condition,
        weather_category,
        temperature,
        rain_likelihood,
        rainfall_mm
    INTO v_weather
    FROM public.weather
    WHERE business_id = p_business_id
      AND log_date = v_target_date
    LIMIT 1;

    -- Bangun daftar menu + rekomendasi skenario
    SELECT jsonb_agg(
        jsonb_build_object(
            'id', m.id,
            'name', m.name,
            'category', m.category,
            'price', COALESCE(m.selling_price, m.price, 0),
            'hpp', COALESCE(m.estimated_cost, 0),
            'shelf_life', COALESCE(m.shelf_life, 4),
            'capacity', COALESCE(m.capacity_max, m.capacity, 100),
            'batch_min', COALESCE(m.batch_min, 5),
            'photo_url', m.photo_url,
            'rec', COALESCE(f.recommended_production, 50),
            'cerah', ROUND(COALESCE(f.recommended_production, 50) * 1.08),
            'ringan', ROUND(COALESCE(f.recommended_production, 50) * 0.95),
            'deras', ROUND(COALESCE(f.recommended_production, 50) * 0.82),
            'explanation', COALESCE(r.explanation_text, '(Demo Fallback Plan: rekomendasi estimasi berbasis histori dan cuaca)'),
            'key_factors', COALESCE(r.key_factors, '[]'::jsonb)
        ) ORDER BY COALESCE(f.recommended_production, 50) DESC
    )
    INTO v_menu_plans
    FROM public.menus m
    LEFT JOIN public.forecasts f ON f.menu_id = m.id AND f.forecast_date = v_target_date
    LEFT JOIN public.recommendations r ON r.forecast_id = f.id
    WHERE m.business_id = p_business_id AND m.is_active = true;

    IF v_menu_plans IS NOT NULL AND jsonb_array_length(v_menu_plans) > 0 THEN
        v_hero_menu := v_menu_plans->0;
    END IF;

    RETURN jsonb_build_object(
        'business', row_to_json(v_biz),
        'target_date', v_target_date,
        'weather', jsonb_build_object(
            'condition', COALESCE(v_weather.weather_condition, 'Cerah Berawan'),
            'category', COALESCE(v_weather.weather_category, 'cerah'),
            'temperature', COALESCE(v_weather.temperature, 31.0),
            'rain_likelihood', COALESCE(v_weather.rain_likelihood, 20.0)
        ),
        'hero_menu', v_hero_menu,
        'menus', COALESCE(v_menu_plans, '[]'::jsonb)
    );
END;
$function$;

-- Fungsi lama ini tidak dipakai web, tetapi masih memakai tanggal kalender
-- langsung. Samakan dengan pas_trading_date agar tidak berbeda untuk warung
-- yang beroperasi lewat tengah malam.
CREATE OR REPLACE FUNCTION public.save_daily_logs_atomic(
  p_business_id uuid,
  p_log_date date,
  p_rows jsonb
)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  row_data jsonb;
  menu_row public.menus%ROWTYPE;
  existing public.daily_logs%ROWTYPE;
  opening integer;
  produced integer;
  sold integer;
  remaining integer;
  plan jsonb;
  recommendation integer;
  cutoff date;
  saved_forecast uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.businesses WHERE id=p_business_id AND owner_id=auth.uid()
  ) THEN RAISE EXCEPTION 'Usaha tidak dapat diakses' USING ERRCODE='42501'; END IF;
  cutoff := public.pas_trading_date(p_business_id);
  IF p_log_date <> cutoff THEN RAISE EXCEPTION 'Catatan hanya dapat diubah pada tanggal usaha hari ini'; END IF;
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Isi 1 sampai 50 catatan menu';
  END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(p_rows)) <>
     (SELECT count(DISTINCT value->>'menu_id') FROM jsonb_array_elements(p_rows)) THEN
    RAISE EXCEPTION 'Menu duplikat';
  END IF;
  -- Stable lock order prevents deadlocks between multi-menu edits.
  FOR row_data IN SELECT value FROM jsonb_array_elements(p_rows) ORDER BY value->>'menu_id' LOOP
    SELECT * INTO menu_row FROM public.menus
      WHERE id=(row_data->>'menu_id')::uuid AND business_id=p_business_id AND is_active FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Menu tidak ditemukan'; END IF;
    SELECT * INTO existing FROM public.daily_logs
      WHERE business_id=p_business_id AND menu_id=menu_row.id AND log_date=p_log_date FOR UPDATE;
    opening := CASE WHEN existing.id IS NOT NULL THEN existing.opening_stock_qty ELSE menu_row.opening_stock END;
    IF opening IS DISTINCT FROM (row_data->>'opening_stock_qty')::integer THEN
      RAISE EXCEPTION 'Stok berubah. Muat ulang catatan sebelum menyimpan';
    END IF;
    produced := (row_data->>'produced_qty')::integer;
    sold := (row_data->>'sold_qty')::integer;
    remaining := opening+produced-sold;
    IF produced IS NULL OR sold IS NULL OR produced<0 OR sold<0 OR remaining<0 OR produced>99999
       OR sold>99999 OR remaining IS DISTINCT FROM (row_data->>'leftover_qty')::integer THEN
      RAISE EXCEPTION 'Produksi, terjual dan sisa tidak seimbang';
    END IF;
    plan := CASE WHEN existing.id IS NOT NULL THEN existing.plan_snapshot ELSE nullif(row_data->'plan_snapshot','null') END;
    recommendation := CASE WHEN existing.id IS NOT NULL THEN existing.recommended_qty ELSE (row_data->>'recommended_qty')::integer END;
    IF plan IS NOT NULL AND ((plan->>'menuId') IS DISTINCT FROM menu_row.id::text
        OR (plan->>'targetDate') IS DISTINCT FROM p_log_date::text) THEN
      RAISE EXCEPTION 'Rencana tidak sesuai menu atau tanggal';
    END IF;
    IF plan IS NOT NULL AND existing.id IS NULL THEN
      IF (plan->>'recommendedQty')::integer IS DISTINCT FROM recommendation
          OR (plan->>'source') = 'simulation' THEN
        RAISE EXCEPTION 'Catatan harus memakai rencana aktual yang sesuai';
      END IF;
      INSERT INTO public.forecasts(business_id,menu_id,forecast_date,predicted_sales,recommended_production,min_production,max_production,uncertainty_lower,uncertainty_upper,model_metadata)
      VALUES(p_business_id,menu_row.id,p_log_date,(plan->>'baselineQty')::integer,recommendation,0,menu_row.capacity_max,(plan->>'lowerBound')::integer,(plan->>'upperBound')::integer,plan)
      ON CONFLICT(business_id,menu_id,forecast_date) DO UPDATE SET
        predicted_sales=excluded.predicted_sales,recommended_production=excluded.recommended_production,model_metadata=excluded.model_metadata,
        uncertainty_lower=excluded.uncertainty_lower,uncertainty_upper=excluded.uncertainty_upper
      RETURNING id INTO saved_forecast;
      DELETE FROM public.recommendations WHERE forecast_id=saved_forecast;
      INSERT INTO public.recommendations(forecast_id,recommended_qty,explanation_text,key_factors)
      VALUES(saved_forecast,recommendation,coalesce(plan->>'explanationText','Perkiraan tersimpan'),coalesce(plan->'whyFactors','[]'::jsonb));
    END IF;
    INSERT INTO public.daily_logs(business_id,menu_id,log_date,opening_stock_qty,produced_qty,sold_qty,leftover_qty,stockout,recommended_qty,plan_snapshot)
    VALUES(p_business_id,menu_row.id,p_log_date,opening,produced,sold,remaining,coalesce((row_data->>'stockout')::boolean,false),recommendation,plan)
    ON CONFLICT(business_id,menu_id,log_date) DO UPDATE SET
      produced_qty=excluded.produced_qty,sold_qty=excluded.sold_qty,leftover_qty=excluded.leftover_qty,stockout=excluded.stockout;
    UPDATE public.menus SET opening_stock=remaining,stock_updated_at=now() WHERE id=menu_row.id;
  END LOOP;
END;
$function$;

NOTIFY pgrst, 'reload schema';
