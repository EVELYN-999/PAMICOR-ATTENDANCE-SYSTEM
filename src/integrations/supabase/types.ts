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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      attendances: {
        Row: {
          branch_id: string | null
          check_in_time: string
          created_at: string
          department_id: string
          id: string
          is_late: boolean
          latitude: number | null
          location_accuracy: number | null
          location_address: string | null
          longitude: number | null
          meeting_id: string
          minutes_late: number | null
          name: string
          person_type: Database["public"]["Enums"]["person_type"]
          position_id: string
          signature_data: string
        }
        Insert: {
          branch_id?: string | null
          check_in_time?: string
          created_at?: string
          department_id: string
          id?: string
          is_late?: boolean
          latitude?: number | null
          location_accuracy?: number | null
          location_address?: string | null
          longitude?: number | null
          meeting_id: string
          minutes_late?: number | null
          name: string
          person_type?: Database["public"]["Enums"]["person_type"]
          position_id: string
          signature_data: string
        }
        Update: {
          branch_id?: string | null
          check_in_time?: string
          created_at?: string
          department_id?: string
          id?: string
          is_late?: boolean
          latitude?: number | null
          location_accuracy?: number | null
          location_address?: string | null
          longitude?: number | null
          meeting_id?: string
          minutes_late?: number | null
          name?: string
          person_type?: Database["public"]["Enums"]["person_type"]
          position_id?: string
          signature_data?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendances_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendances_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendances_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendances_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          code: Database["public"]["Enums"]["branch_code"]
          color_primary: string
          color_secondary: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          code: Database["public"]["Enums"]["branch_code"]
          color_primary?: string
          color_secondary?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: Database["public"]["Enums"]["branch_code"]
          color_primary?: string
          color_secondary?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      conductors: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          name: string
          position: string | null
        }
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          name: string
          position?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          name?: string
          position?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conductors_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      employees: {
        Row: {
          branch_id: string
          created_at: string
          department_id: string | null
          employee_id: string | null
          id: string
          is_active: boolean
          name: string
          position_id: string | null
          updated_at: string
        }
        Insert: {
          branch_id: string
          created_at?: string
          department_id?: string | null
          employee_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          position_id?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          department_id?: string | null
          employee_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          position_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employees_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          branch_id: string | null
          category: Database["public"]["Enums"]["meeting_category"]
          conductor_name: string
          conductor_position: string | null
          created_at: string
          duration_minutes: number
          ended_at: string | null
          grace_period_minutes: number
          id: string
          is_active: boolean
          scheduled_date: string
          scheduled_time: string
          session_type: Database["public"]["Enums"]["meeting_session"]
          title: string
          topic: string | null
          updated_at: string
        }
        Insert: {
          branch_id?: string | null
          category?: Database["public"]["Enums"]["meeting_category"]
          conductor_name: string
          conductor_position?: string | null
          created_at?: string
          duration_minutes?: number
          ended_at?: string | null
          grace_period_minutes?: number
          id?: string
          is_active?: boolean
          scheduled_date: string
          scheduled_time: string
          session_type: Database["public"]["Enums"]["meeting_session"]
          title: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string | null
          category?: Database["public"]["Enums"]["meeting_category"]
          conductor_name?: string
          conductor_position?: string | null
          created_at?: string
          duration_minutes?: number
          ended_at?: string | null
          grace_period_minutes?: number
          id?: string
          is_active?: boolean
          scheduled_date?: string
          scheduled_time?: string
          session_type?: Database["public"]["Enums"]["meeting_session"]
          title?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      positions: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      branch_code: "RO250_500" | "STP" | "POMPORA" | "CHIRANO" | "AWTP" | "NWTP"
      meeting_category: "safety" | "training" | "executive"
      meeting_session: "morning" | "afternoon" | "evening" | "executive"
      person_type: "employee" | "visitor" | "contractor"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      branch_code: ["RO250_500", "STP", "POMPORA", "CHIRANO", "AWTP", "NWTP"],
      meeting_category: ["safety", "training", "executive"],
      meeting_session: ["morning", "afternoon", "evening", "executive"],
      person_type: ["employee", "visitor", "contractor"],
    },
  },
} as const
