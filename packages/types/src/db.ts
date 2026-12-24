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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          archived_at: string | null
          city: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          lat: number | null
          line1: string
          line2: string | null
          lng: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          city: string
          created_at?: string
          id?: string
          is_default?: boolean
          label: string
          lat?: number | null
          line1: string
          line2?: string | null
          lng?: number | null
          user_id: string
        }
        Update: {
          archived_at?: string | null
          city?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          lat?: number | null
          line1?: string
          line2?: string | null
          lng?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_items: {
        Row: {
          added_at: string
          cart_id: string
          product_id: string
          qty: number
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          cart_id: string
          product_id: string
          qty: number
        }
        Update: {
          added_at?: string
          cart_id?: string
          product_id?: string
          qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          icon: string | null
          id: string
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          icon?: string | null
          id?: string
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          icon?: string | null
          id?: string
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          expires_at: string | null
          max_uses: number | null
          min_order_cents: number
          type: Database["public"]["Enums"]["coupon_type"]
          used_count: number
          value: number
        }
        ComputedFields: never
        Insert: {
          code: string
          expires_at?: string | null
          max_uses?: number | null
          min_order_cents?: number
          type: Database["public"]["Enums"]["coupon_type"]
          used_count?: number
          value: number
        }
        Update: {
          code?: string
          expires_at?: string | null
          max_uses?: number | null
          min_order_cents?: number
          type?: Database["public"]["Enums"]["coupon_type"]
          used_count?: number
          value?: number
        }
        Relationships: []
      }
      delivery_slots: {
        Row: {
          booked: number
          capacity: number
          ends_at: string
          id: string
          starts_at: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          booked?: number
          capacity: number
          ends_at: string
          id?: string
          starts_at: string
          zone?: string
        }
        Update: {
          booked?: number
          capacity?: number
          ends_at?: string
          id?: string
          starts_at?: string
          zone?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          product_id: string
          saved_price_cents: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: string
          saved_price_cents: number
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          saved_price_cents?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          product_id: string
          reserved_qty: number
          stock_qty: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          product_id: string
          reserved_qty?: number
          stock_qty?: number
          updated_at?: string
        }
        Update: {
          product_id?: string
          reserved_qty?: number
          stock_qty?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          created_at: string
          id: number
          note: string | null
          order_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          note?: string | null
          order_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          created_at?: string
          id?: never
          note?: string | null
          order_id?: string
          status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          name_snapshot: string
          order_id: string
          product_id: string
          qty: number
          unit_price_cents: number
          unit_snapshot: string
        }
        ComputedFields: never
        Insert: {
          name_snapshot: string
          order_id: string
          product_id: string
          qty: number
          unit_price_cents: number
          unit_snapshot: string
        }
        Update: {
          name_snapshot?: string
          order_id?: string
          product_id?: string
          qty?: number
          unit_price_cents?: number
          unit_snapshot?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address_id: string
          coupon_code: string | null
          created_at: string
          delivery_fee_cents: number
          discount_cents: number
          id: string
          number: string
          pay_method: Database["public"]["Enums"]["pay_method"]
          request_id: string | null
          slot_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal_cents: number
          total_cents: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_id: string
          coupon_code?: string | null
          created_at?: string
          delivery_fee_cents?: number
          discount_cents?: number
          id?: string
          number: string
          pay_method: Database["public"]["Enums"]["pay_method"]
          request_id?: string | null
          slot_id: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_cents: number
          total_cents: number
          user_id: string
        }
        Update: {
          address_id?: string
          coupon_code?: string | null
          created_at?: string
          delivery_fee_cents?: number
          discount_cents?: number
          id?: string
          number?: string
          pay_method?: Database["public"]["Enums"]["pay_method"]
          request_id?: string | null
          slot_id?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_cents?: number
          total_cents?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_coupon_code_fkey"
            columns: ["coupon_code"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "orders_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "delivery_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          order_id: string
          status: string
          stripe_intent_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          order_id: string
          status?: string
          stripe_intent_id?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          order_id?: string
          status?: string
          stripe_intent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string
          compare_at_cents: number | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          popularity: number
          price_cents: number
          search: unknown
          slug: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          compare_at_cents?: number | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          popularity?: number
          price_cents: number
          search?: never
          slug: string
          unit: string
        }
        Update: {
          category_id?: string
          compare_at_cents?: number | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          popularity?: number
          price_cents?: number
          search?: never
          slug?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          locale: string
          notify_orders: boolean
          phone: string | null
          push_token: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          locale?: string
          notify_orders?: boolean
          phone?: string | null
          push_token?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          locale?: string
          notify_orders?: boolean
          phone?: string | null
          push_token?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_summary: { Args: never; Returns: Json }
      add_address: {
        Args: {
          p_city: string
          p_label: string
          p_lat?: number
          p_line1: string
          p_line2?: string
          p_lng?: number
          p_make_default?: boolean
        }
        Returns: {
          archived_at: string | null
          city: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          lat: number | null
          line1: string
          line2: string | null
          lng: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "addresses"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      attach_payment: {
        Args: { p_amount: number; p_intent: string; p_order: string }
        Returns: undefined
      }
      cancel_unpaid_orders: { Args: { p_age?: unknown }; Returns: number }
      create_product: {
        Args: {
          p_category: string
          p_compare_at_cents?: number
          p_description?: string
          p_is_active?: boolean
          p_name: string
          p_price_cents: number
          p_unit: string
        }
        Returns: string
      }
      delete_address: { Args: { p_id: string }; Returns: undefined }
      ensure_delivery_slots: { Args: { p_days?: number }; Returns: number }
      move_order: {
        Args: {
          p_from: Database["public"]["Enums"]["order_status"]
          p_order: string
          p_to: Database["public"]["Enums"]["order_status"]
        }
        Returns: undefined
      }
      order_board: { Args: never; Returns: Json }
      place_order: {
        Args: {
          p_address_id: string
          p_coupon?: string
          p_pay: Database["public"]["Enums"]["pay_method"]
          p_request_id: string
          p_slot_id: string
        }
        Returns: {
          order_id: string
          order_number: string
          total_cents: number
        }[]
      }
      record_payment: {
        Args: { p_intent: string; p_status: string }
        Returns: string
      }
      reorder: { Args: { p_order: string }; Returns: Json }
      sales_by_hour: { Args: never; Returns: Json }
      set_cart_qty: {
        Args: { p_product: string; p_qty: number }
        Returns: number
      }
      set_default_address: { Args: { p_id: string }; Returns: undefined }
      slots_for_day: {
        Args: { p_day: string }
        Returns: {
          booked: number
          capacity: number
          ends_at: string
          id: string
          starts_at: string
          zone: string
        }[]
        SetofOptions: {
          from: "*"
          to: "delivery_slots"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      store_time_zone: { Args: never; Returns: string }
      update_address: {
        Args: {
          p_city: string
          p_id: string
          p_label: string
          p_lat?: number
          p_line1: string
          p_line2?: string
          p_lng?: number
        }
        Returns: {
          archived_at: string | null
          city: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          lat: number | null
          line1: string
          line2: string | null
          lng: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "addresses"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      validate_coupon: {
        Args: { p_code: string }
        Returns: {
          code: string
          min_order_cents: number
          type: Database["public"]["Enums"]["coupon_type"]
          value: number
        }[]
      }
      wishlist_to_cart: { Args: never; Returns: Json }
    }
    Enums: {
      coupon_type: "percent" | "fixed"
      order_status:
        | "pending_payment"
        | "paid"
        | "picking"
        | "out_for_delivery"
        | "delivered"
        | "cancelled"
      pay_method: "card" | "cash"
      user_role: "shopper" | "admin"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      coupon_type: ["percent", "fixed"],
      order_status: [
        "pending_payment",
        "paid",
        "picking",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      pay_method: ["card", "cash"],
      user_role: ["shopper", "admin"],
    },
  },
} as const
