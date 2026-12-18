export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          id: string
          metric_type: string | null
          metric_value: number | null
          title: string
          unlocked_at: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          id?: string
          metric_type?: string | null
          metric_value?: number | null
          title: string
          unlocked_at?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          id?: string
          metric_type?: string | null
          metric_value?: number | null
          title?: string
          unlocked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "achievements_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          address: string | null
          category: string | null
          close_time: string | null
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          open_time: string | null
          owner_id: string
          timezone: string | null
          updated_at: string
          usage_purpose: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string | null
          close_time?: string | null
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          open_time?: string | null
          owner_id: string
          timezone?: string | null
          updated_at?: string
          usage_purpose?: string | null
        }
        Update: {
          address?: string | null
          category?: string | null
          close_time?: string | null
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          open_time?: string | null
          owner_id?: string
          timezone?: string | null
          updated_at?: string
          usage_purpose?: string | null
        }
        Relationships: []
      }
      daily_logs: {
        Row: {
          business_id: string
          created_at: string
          id: string
          inventory_after: Json | null
          inventory_before: Json | null
          kept_qty: number | null
          leftover_qty: number
          log_date: string
          menu_id: string
          opening_stock_qty: number
          plan_snapshot: Json | null
          portion_made: number
          portion_sold: number
          portion_wasted: number
          produced_qty: number
          production_sell_through: string | null
          recommended_qty: number | null
          removal_reason: string | null
          removed_qty: number | null
          sold_qty: number
          stockout: boolean
          updated_at: string
          waste_reason: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          inventory_after?: Json | null
          inventory_before?: Json | null
          kept_qty?: number | null
          leftover_qty?: number
          log_date: string
          menu_id: string
          opening_stock_qty?: number
          plan_snapshot?: Json | null
          portion_made?: number
          portion_sold?: number
          portion_wasted?: number
          produced_qty?: number
          production_sell_through?: string | null
          recommended_qty?: number | null
          removal_reason?: string | null
          removed_qty?: number | null
          sold_qty?: number
          stockout?: boolean
          updated_at?: string
          waste_reason?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          inventory_after?: Json | null
          inventory_before?: Json | null
          kept_qty?: number | null
          leftover_qty?: number
          log_date?: string
          menu_id?: string
          opening_stock_qty?: number
          plan_snapshot?: Json | null
          portion_made?: number
          portion_sold?: number
          portion_wasted?: number
          produced_qty?: number
          production_sell_through?: string | null
          recommended_qty?: number | null
          removal_reason?: string | null
          removed_qty?: number | null
          sold_qty?: number
          stockout?: boolean
          updated_at?: string
          waste_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_log_menu_business_fk"
            columns: ["menu_id", "business_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "daily_logs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_logs_menu_id_fkey"
            columns: ["menu_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id"]
          },
        ]
      }
      forecasts: {
        Row: {
          business_id: string
          created_at: string
          estimated_money_saved: number | null
          forecast_date: string
          id: string
          max_production: number
          menu_id: string
          min_production: number
          model_metadata: Json | null
          predicted_sales: number
          recommended_production: number
          uncertainty_lower: number | null
          uncertainty_upper: number | null
          waste_risk_percentage: number | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          estimated_money_saved?: number | null
          forecast_date: string
          id?: string
          max_production?: number
          menu_id: string
          min_production?: number
          model_metadata?: Json | null
          predicted_sales?: number
          recommended_production?: number
          uncertainty_lower?: number | null
          uncertainty_upper?: number | null
          waste_risk_percentage?: number | null
        }
        Update: {
          business_id?: string
          created_at?: string
          estimated_money_saved?: number | null
          forecast_date?: string
          id?: string
          max_production?: number
          menu_id?: string
          min_production?: number
          model_metadata?: Json | null
          predicted_sales?: number
          recommended_production?: number
          uncertainty_lower?: number | null
          uncertainty_upper?: number | null
          waste_risk_percentage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "forecast_menu_business_fk"
            columns: ["menu_id", "business_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "forecasts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forecasts_menu_id_fkey"
            columns: ["menu_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          batch_min: number | null
          business_id: string
          capacity: number | null
          capacity_max: number | null
          carry_days: number | null
          category: string | null
          created_at: string
          demand_prior: number | null
          estimated_cost: number | null
          id: string
          inventory: Json | null
          is_active: boolean
          name: string
          opening_stock: number
          photo_url: string | null
          price: number
          selling_price: number
          shelf_life: number | null
          stock_updated_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_min?: number | null
          business_id: string
          capacity?: number | null
          capacity_max?: number | null
          carry_days?: number | null
          category?: string | null
          created_at?: string
          demand_prior?: number | null
          estimated_cost?: number | null
          id?: string
          inventory?: Json | null
          is_active?: boolean
          name: string
          opening_stock?: number
          photo_url?: string | null
          price?: number
          selling_price?: number
          shelf_life?: number | null
          stock_updated_at?: string | null
          updated_at?: string
        }
        Update: {
          batch_min?: number | null
          business_id?: string
          capacity?: number | null
          capacity_max?: number | null
          carry_days?: number | null
          category?: string | null
          created_at?: string
          demand_prior?: number | null
          estimated_cost?: number | null
          id?: string
          inventory?: Json | null
          is_active?: boolean
          name?: string
          opening_stock?: number
          photo_url?: string | null
          price?: number
          selling_price?: number
          shelf_life?: number | null
          stock_updated_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menus_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          business_id: string
          code: string
          created_at: string
          customer: string
          id: string
          items: NonNullable<Json>
          kind: string
          note: string
          order_type: string
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          code: string
          created_at?: string
          customer: string
          id?: string
          items?: NonNullable<Json>
          kind?: string
          note?: string
          order_type?: string
          status?: string
        }
        Update: {
          business_id?: string
          code?: string
          created_at?: string
          customer?: string
          id?: string
          items?: NonNullable<Json>
          kind?: string
          note?: string
          order_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendations: {
        Row: {
          created_at: string
          expected_leftover: number
          explanation_text: string | null
          forecast_id: string
          id: string
          key_factors: Json | null
          reasoning_text: string | null
          recommended_qty: number
          stockout_risk_percentage: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expected_leftover?: number
          explanation_text?: string | null
          forecast_id: string
          id?: string
          key_factors?: Json | null
          reasoning_text?: string | null
          recommended_qty?: number
          stockout_risk_percentage?: number | null
        }
        Update: {
          created_at?: string
          expected_leftover?: number
          explanation_text?: string | null
          forecast_id?: string
          id?: string
          key_factors?: Json | null
          reasoning_text?: string | null
          recommended_qty?: number
          stockout_risk_percentage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "recommendations_forecast_id_fkey"
            columns: ["forecast_id"]
            isOneToOne: false
            referencedRelation: "forecasts"
            referencedColumns: ["id"]
          },
        ]
      }
      weather: {
        Row: {
          business_id: string
          created_at: string
          fetched_at: string | null
          forecast_datetime: string | null
          id: string
          log_date: string
          rain_likelihood: number | null
          rainfall_mm: number | null
          source: string | null
          temperature: number | null
          weather_category: string | null
          weather_condition: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          fetched_at?: string | null
          forecast_datetime?: string | null
          id?: string
          log_date: string
          rain_likelihood?: number | null
          rainfall_mm?: number | null
          source?: string | null
          temperature?: number | null
          weather_category?: string | null
          weather_condition?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          fetched_at?: string | null
          forecast_datetime?: string | null
          id?: string
          log_date?: string
          rain_likelihood?: number | null
          rainfall_mm?: number | null
          source?: string | null
          temperature?: number | null
          weather_category?: string | null
          weather_condition?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "weather_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_imports: {
        Row: {
          business_id: string
          created_at: string
          import_id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          import_id: string
          owner_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          import_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_imports_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_daily_logs_atomic: {
        Args: { p_business_id: string; p_log_date: string; p_rows: Json }
        Returns: Json
      }
      get_dashboard_summary: {
        Args: {
          p_business_id: string
          p_days?: number
          p_target_date?: string
        }
        Returns: Json
      }
      get_today_plan: {
        Args: { p_business_id: string; p_target_date?: string }
        Returns: Json
      }
      get_waste_fingerprint: { Args: { p_business_id: string }; Returns: Json }
      import_guest_workspace: {
        Args: { p_import_id: string; p_workspace: Json }
        Returns: string
      }
      is_business_owner: {
        Args: { target_business_id: string }
        Returns: boolean
      }
      log_daily_waste_batch: {
        Args: { p_business_id: string; p_items: Json; p_log_date: string }
        Returns: Json
      }
      pas_consume_lots: {
        Args: { lots: Json; quantity: number }
        Returns: Json
      }
      pas_lot_total: { Args: { lots: Json }; Returns: number }
      pas_trading_date: { Args: { bid: string }; Returns: string }
      pas_valid_lots: { Args: { day: string; lots: Json }; Returns: Json }
      pas_validate_inventory: { Args: { state: Json }; Returns: boolean }
      review_menu_inventory: {
        Args: {
          p_date: string
          p_expected: Json
          p_lots: Json
          p_menu_id: string
          p_reason: string
          p_stock_updated_at: string
        }
        Returns: Json
      }
      save_daily_logs_atomic: {
        Args: { p_business_id: string; p_log_date: string; p_rows: Json }
        Returns: undefined
      }
      save_daily_logs_inventory: {
        Args: { p_business_id: string; p_log_date: string; p_rows: Json }
        Returns: Json
      }
      seed_demo_data_180_days: { Args: { p_owner_id: string }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
