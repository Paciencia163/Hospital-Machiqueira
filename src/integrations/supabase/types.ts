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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          acao: string
          created_at: string
          detalhes: Json | null
          entidade: string | null
          entidade_id: string | null
          id: string
          user_id: string | null
        }
        Insert: {
          acao: string
          created_at?: string
          detalhes?: Json | null
          entidade?: string | null
          entidade_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          detalhes?: Json | null
          entidade?: string | null
          entidade_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      consultas: {
        Row: {
          cancelada_por: string | null
          created_at: string
          data_consulta: string
          especialidade_id: string
          estado: Database["public"]["Enums"]["estado_consulta"]
          hora_consulta: string
          id: string
          medico_id: string
          motivo: string | null
          motivo_cancelamento: string | null
          observacoes_medicas: string | null
          paciente_id: string
          updated_at: string
        }
        Insert: {
          cancelada_por?: string | null
          created_at?: string
          data_consulta: string
          especialidade_id: string
          estado?: Database["public"]["Enums"]["estado_consulta"]
          hora_consulta: string
          id?: string
          medico_id: string
          motivo?: string | null
          motivo_cancelamento?: string | null
          observacoes_medicas?: string | null
          paciente_id: string
          updated_at?: string
        }
        Update: {
          cancelada_por?: string | null
          created_at?: string
          data_consulta?: string
          especialidade_id?: string
          estado?: Database["public"]["Enums"]["estado_consulta"]
          hora_consulta?: string
          id?: string
          medico_id?: string
          motivo?: string | null
          motivo_cancelamento?: string | null
          observacoes_medicas?: string | null
          paciente_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultas_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultas_medico_id_fkey"
            columns: ["medico_id"]
            isOneToOne: false
            referencedRelation: "medicos"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos: {
        Row: {
          consulta_id: string | null
          created_at: string
          descricao: string | null
          id: string
          nome: string
          owner_id: string
          storage_path: string
          tamanho_bytes: number | null
          tipo: string | null
          uploaded_by: string
        }
        Insert: {
          consulta_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          owner_id: string
          storage_path: string
          tamanho_bytes?: number | null
          tipo?: string | null
          uploaded_by: string
        }
        Update: {
          consulta_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          owner_id?: string
          storage_path?: string
          tamanho_bytes?: number | null
          tipo?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
      especialidades: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          icone: string
          id: string
          nome: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          icone?: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          icone?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      fila_espera: {
        Row: {
          atendido_em: string | null
          chamado_em: string | null
          created_at: string
          especialidade_id: string
          estado: Database["public"]["Enums"]["estado_fila"]
          id: string
          medico_id: string | null
          motivo: string | null
          numero_senha: string | null
          paciente_id: string
          posicao: number
          prioridade: Database["public"]["Enums"]["prioridade_fila"]
        }
        Insert: {
          atendido_em?: string | null
          chamado_em?: string | null
          created_at?: string
          especialidade_id: string
          estado?: Database["public"]["Enums"]["estado_fila"]
          id?: string
          medico_id?: string | null
          motivo?: string | null
          numero_senha?: string | null
          paciente_id: string
          posicao?: number
          prioridade?: Database["public"]["Enums"]["prioridade_fila"]
        }
        Update: {
          atendido_em?: string | null
          chamado_em?: string | null
          created_at?: string
          especialidade_id?: string
          estado?: Database["public"]["Enums"]["estado_fila"]
          id?: string
          medico_id?: string | null
          motivo?: string | null
          numero_senha?: string | null
          paciente_id?: string
          posicao?: number
          prioridade?: Database["public"]["Enums"]["prioridade_fila"]
        }
        Relationships: [
          {
            foreignKeyName: "fila_espera_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fila_espera_medico_id_fkey"
            columns: ["medico_id"]
            isOneToOne: false
            referencedRelation: "medicos"
            referencedColumns: ["id"]
          },
        ]
      }
      horarios: {
        Row: {
          ativo: boolean
          created_at: string
          dia_semana: number
          duracao_consulta_min: number
          hora_fim: string
          hora_inicio: string
          id: string
          medico_id: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          dia_semana: number
          duracao_consulta_min?: number
          hora_fim: string
          hora_inicio: string
          id?: string
          medico_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          dia_semana?: number
          duracao_consulta_min?: number
          hora_fim?: string
          hora_inicio?: string
          id?: string
          medico_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "horarios_medico_id_fkey"
            columns: ["medico_id"]
            isOneToOne: false
            referencedRelation: "medicos"
            referencedColumns: ["id"]
          },
        ]
      }
      medicos: {
        Row: {
          anos_experiencia: number | null
          ativo: boolean
          biografia: string | null
          created_at: string
          especialidade_id: string
          id: string
          numero_inscricao: string
          user_id: string
        }
        Insert: {
          anos_experiencia?: number | null
          ativo?: boolean
          biografia?: string | null
          created_at?: string
          especialidade_id: string
          id?: string
          numero_inscricao: string
          user_id: string
        }
        Update: {
          anos_experiencia?: number | null
          ativo?: boolean
          biografia?: string | null
          created_at?: string
          especialidade_id?: string
          id?: string
          numero_inscricao?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medicos_especialidade_id_fkey"
            columns: ["especialidade_id"]
            isOneToOne: false
            referencedRelation: "especialidades"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bi: string | null
          created_at: string
          data_nascimento: string | null
          genero: string | null
          id: string
          idioma: string
          modo_escuro: boolean
          morada: string | null
          nome_completo: string
          telefone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bi?: string | null
          created_at?: string
          data_nascimento?: string | null
          genero?: string | null
          id: string
          idioma?: string
          modo_escuro?: boolean
          morada?: string | null
          nome_completo: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bi?: string | null
          created_at?: string
          data_nascimento?: string | null
          genero?: string | null
          id?: string
          idioma?: string
          modo_escuro?: boolean
          morada?: string | null
          nome_completo?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      app_role: "paciente" | "medico" | "admin"
      estado_consulta: "pendente" | "confirmada" | "cancelada" | "concluida"
      estado_fila: "aguardando" | "chamado" | "atendido" | "desistiu"
      prioridade_fila: "normal" | "urgente" | "emergencia"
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
      app_role: ["paciente", "medico", "admin"],
      estado_consulta: ["pendente", "confirmada", "cancelada", "concluida"],
      estado_fila: ["aguardando", "chamado", "atendido", "desistiu"],
      prioridade_fila: ["normal", "urgente", "emergencia"],
    },
  },
} as const
