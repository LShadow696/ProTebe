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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      albums: {
        Row: {
          author: string
          created_at: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          id?: string
          title: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      app_secrets: {
        Row: {
          name: string
          value: string
        }
        ComputedFields: never
        Insert: {
          name: string
          value: string
        }
        Update: {
          name?: string
          value?: string
        }
        Relationships: []
      }
      couple_members: {
        Row: {
          created_at: string
          partner: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          partner?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          partner?: string | null
          user_id?: string
        }
        Relationships: []
      }
      couple_settings: {
        Row: {
          id: string
          partner_a: NonNullable<Json>
          partner_b: NonNullable<Json>
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          partner_a?: NonNullable<Json>
          partner_b?: NonNullable<Json>
          start_date?: string
          updated_at?: string
        }
        Update: {
          id?: string
          partner_a?: NonNullable<Json>
          partner_b?: NonNullable<Json>
          start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_answers: {
        Row: {
          answer: string
          day: string
          partner: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          day: string
          partner: string
          updated_at?: string
        }
        Update: {
          answer?: string
          day?: string
          partner?: string
          updated_at?: string
        }
        Relationships: []
      }
      dice_lists: {
        Row: {
          hidden: boolean
          items: string[]
          key: string
          label: string | null
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          hidden?: boolean
          items?: string[]
          key: string
          label?: string | null
          position?: number
          updated_at?: string
        }
        Update: {
          hidden?: boolean
          items?: string[]
          key?: string
          label?: string | null
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          all_day: boolean
          author: string
          created_at: string
          done: boolean
          id: string
          kind: string
          notes: string | null
          remind_minutes: number
          reminded_at: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          author: string
          created_at?: string
          done?: boolean
          id?: string
          kind?: string
          notes?: string | null
          remind_minutes?: number
          reminded_at?: string | null
          starts_at: string
          title: string
        }
        Update: {
          all_day?: boolean
          author?: string
          created_at?: string
          done?: boolean
          id?: string
          kind?: string
          notes?: string | null
          remind_minutes?: number
          reminded_at?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          author: string
          created_at: string
          done_at: string | null
          due_date: string | null
          id: string
          pending_by: string | null
          progress: number
          target: number
          title: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          done_at?: string | null
          due_date?: string | null
          id?: string
          pending_by?: string | null
          progress?: number
          target?: number
          title: string
        }
        Update: {
          author?: string
          created_at?: string
          done_at?: string | null
          due_date?: string | null
          id?: string
          pending_by?: string | null
          progress?: number
          target?: number
          title?: string
        }
        Relationships: []
      }
      kisses: {
        Row: {
          author: string
          created_at: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          created_at?: string
          id?: string
          kind?: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          kind?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          author: string
          body: string | null
          created_at: string
          id: string
          image_path: string | null
          reaction: string | null
          reaction_by: string | null
          read_at: string | null
          reply_to: string | null
        }
        ComputedFields: never
        Insert: {
          author?: string
          body?: string | null
          created_at?: string
          id?: string
          image_path?: string | null
          reaction?: string | null
          reaction_by?: string | null
          read_at?: string | null
          reply_to?: string | null
        }
        Update: {
          author?: string
          body?: string | null
          created_at?: string
          id?: string
          image_path?: string | null
          reaction?: string | null
          reaction_by?: string | null
          read_at?: string | null
          reply_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      moments: {
        Row: {
          album_id: string | null
          author: string
          caption: string | null
          created_at: string
          favorite: boolean
          id: string
          location: string | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          author?: string
          caption?: string | null
          created_at?: string
          favorite?: boolean
          id?: string
          location?: string | null
          storage_path: string
        }
        Update: {
          album_id?: string | null
          author?: string
          caption?: string | null
          created_at?: string
          favorite?: boolean
          id?: string
          location?: string | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "moments_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
        ]
      }
      moods: {
        Row: {
          mood: string
          partner: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          mood: string
          partner: string
          updated_at?: string
        }
        Update: {
          mood?: string
          partner?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_prefs: {
        Row: {
          category: string
          enabled: boolean
          partner: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          enabled?: boolean
          partner: string
          updated_at?: string
        }
        Update: {
          category?: string
          enabled?: boolean
          partner?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_tasks: {
        Row: {
          author: string
          created_at: string
          done_at: string | null
          due_date: string | null
          id: string
          note: string | null
          responded_at: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          done_at?: string | null
          due_date?: string | null
          id?: string
          note?: string | null
          responded_at?: string | null
          status?: string
          title: string
        }
        Update: {
          author?: string
          created_at?: string
          done_at?: string | null
          due_date?: string | null
          id?: string
          note?: string | null
          responded_at?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      plan_items: {
        Row: {
          author: string
          created_at: string
          id: string
          kind: string
          plan_id: string
          ref_id: string | null
          text: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          id?: string
          kind?: string
          plan_id: string
          ref_id?: string | null
          text: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          kind?: string
          plan_id?: string
          ref_id?: string | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          author: string
          created_at: string
          done: boolean
          id: string
          notes: string | null
          remind_minutes: number
          reminded_at: string | null
          reminded_day_at: string | null
          reveal_at: string | null
          started_notified_at: string | null
          starts_at: string
          title: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          remind_minutes?: number
          reminded_at?: string | null
          reminded_day_at?: string | null
          reveal_at?: string | null
          started_notified_at?: string | null
          starts_at: string
          title: string
          visibility?: string
        }
        Update: {
          author?: string
          created_at?: string
          done?: boolean
          id?: string
          notes?: string | null
          remind_minutes?: number
          reminded_at?: string | null
          reminded_day_at?: string | null
          reveal_at?: string | null
          started_notified_at?: string | null
          starts_at?: string
          title?: string
          visibility?: string
        }
        Relationships: []
      }
      presence: {
        Row: {
          last_seen: string
          partner: string
        }
        ComputedFields: never
        Insert: {
          last_seen?: string
          partner: string
        }
        Update: {
          last_seen?: string
          partner?: string
        }
        Relationships: []
      }
      promises: {
        Row: {
          author: string
          claimed_at: string | null
          created_at: string
          done_at: string | null
          id: string
          note: string | null
          reveal_at: string | null
          status: string
          title: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author: string
          claimed_at?: string | null
          created_at?: string
          done_at?: string | null
          id?: string
          note?: string | null
          reveal_at?: string | null
          status?: string
          title: string
          visibility?: string
        }
        Update: {
          author?: string
          claimed_at?: string | null
          created_at?: string
          done_at?: string | null
          id?: string
          note?: string | null
          reveal_at?: string | null
          status?: string
          title?: string
          visibility?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          discreet: boolean
          endpoint: string
          last_delivered_at: string | null
          p256dh: string
          partner: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          discreet?: boolean
          endpoint: string
          last_delivered_at?: string | null
          p256dh: string
          partner: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          discreet?: boolean
          endpoint?: string
          last_delivered_at?: string | null
          p256dh?: string
          partner?: string
          user_id?: string
        }
        Relationships: []
      }
      wishes: {
        Row: {
          author: string
          created_at: string
          done: boolean
          done_at: string | null
          id: string
          note: string | null
          reveal_at: string | null
          title: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          note?: string | null
          reveal_at?: string | null
          title: string
          visibility?: string
        }
        Update: {
          author?: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          note?: string | null
          reveal_at?: string | null
          title?: string
          visibility?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_partner: { Args: Record<PropertyKey, never>; Returns: string }
      is_couple_member: { Args: { _user_id: string }; Returns: boolean }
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
