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
      _snap_first_ids: {
        Row: {
          id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
        }
        Update: {
          id?: string | null
        }
        Relationships: []
      }
      a010_link_mappings: {
        Row: {
          channel: string
          created_at: string
          id: string
          is_active: boolean
          match_source: string | null
          match_utm_campaign: string | null
          match_utm_medium: string | null
          match_utm_source: string | null
          name: string
          offer: string
          origin: string
          priority: number
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          id?: string
          is_active?: boolean
          match_source?: string | null
          match_utm_campaign?: string | null
          match_utm_medium?: string | null
          match_utm_source?: string | null
          name: string
          offer: string
          origin: string
          priority?: number
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          is_active?: boolean
          match_source?: string | null
          match_utm_campaign?: string | null
          match_utm_medium?: string | null
          match_utm_source?: string | null
          name?: string
          offer?: string
          origin?: string
          priority?: number
        }
        Relationships: []
      }
      a010_sales: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          id: string
          net_value: number
          sale_date: string
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          id?: string
          net_value?: number
          sale_date: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          id?: string
          net_value?: number
          sale_date?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      academia_badge_rules: {
        Row: {
          badge_id: string
          id: string
          regra: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          id?: string
          regra: NonNullable<Json>
        }
        Update: {
          badge_id?: string
          id?: string
          regra?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "academia_badge_rules_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "academia_badges"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_badges: {
        Row: {
          cor: string | null
          descricao: string | null
          icone: string | null
          id: string
          nivel: number | null
          nome: string
          ordem: number
          produto_id: string | null
          slug: string
          tipo: string
          xp_bonus: number
        }
        ComputedFields: never
        Insert: {
          cor?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          nivel?: number | null
          nome: string
          ordem?: number
          produto_id?: string | null
          slug: string
          tipo: string
          xp_bonus?: number
        }
        Update: {
          cor?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          nivel?: number | null
          nome?: string
          ordem?: number
          produto_id?: string | null
          slug?: string
          tipo?: string
          xp_bonus?: number
        }
        Relationships: [
          {
            foreignKeyName: "academia_badges_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "academia_produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_frentes: {
        Row: {
          ativo: boolean
          cor: string | null
          created_at: string
          id: string
          nome: string
          ordem: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          slug: string
        }
        Update: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          slug?: string
        }
        Relationships: []
      }
      academia_milestones: {
        Row: {
          assinatura_colaborador_em: string | null
          assinatura_gestor_em: string | null
          assinatura_padrinho_em: string | null
          codigo: string
          created_at: string
          fechado_em: string | null
          id: string
          observacoes: string | null
          user_id: string
          user_track_id: string
        }
        ComputedFields: never
        Insert: {
          assinatura_colaborador_em?: string | null
          assinatura_gestor_em?: string | null
          assinatura_padrinho_em?: string | null
          codigo: string
          created_at?: string
          fechado_em?: string | null
          id?: string
          observacoes?: string | null
          user_id: string
          user_track_id: string
        }
        Update: {
          assinatura_colaborador_em?: string | null
          assinatura_gestor_em?: string | null
          assinatura_padrinho_em?: string | null
          codigo?: string
          created_at?: string
          fechado_em?: string | null
          id?: string
          observacoes?: string | null
          user_id?: string
          user_track_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_milestones_user_track_id_fkey"
            columns: ["user_track_id"]
            isOneToOne: false
            referencedRelation: "academia_user_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_modules: {
        Row: {
          id: string
          janela_label: string | null
          numero_label: string | null
          objetivo: string | null
          ordem: number
          phase_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          janela_label?: string | null
          numero_label?: string | null
          objetivo?: string | null
          ordem?: number
          phase_id: string
          titulo: string
        }
        Update: {
          id?: string
          janela_label?: string | null
          numero_label?: string | null
          objetivo?: string | null
          ordem?: number
          phase_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_modules_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "academia_phases"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_notifications: {
        Row: {
          corpo: string | null
          criado_em: string
          id: string
          lida: boolean
          link: string | null
          tipo: string | null
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          corpo?: string | null
          criado_em?: string
          id?: string
          lida?: boolean
          link?: string | null
          tipo?: string | null
          titulo: string
          user_id: string
        }
        Update: {
          corpo?: string | null
          criado_em?: string
          id?: string
          lida?: boolean
          link?: string | null
          tipo?: string | null
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      academia_perfis: {
        Row: {
          atuacao_funil: string | null
          avatar_url: string | null
          cnpj: string | null
          created_at: string
          data_inicio: string
          email: string | null
          frente_id: string | null
          funcao: string | null
          gestor_id: string | null
          id: string
          nivel: string
          nome: string
          padrinho_id: string | null
          produto_principal_id: string | null
          status: string
          updated_at: string
          xp_total: number
        }
        ComputedFields: never
        Insert: {
          atuacao_funil?: string | null
          avatar_url?: string | null
          cnpj?: string | null
          created_at?: string
          data_inicio?: string
          email?: string | null
          frente_id?: string | null
          funcao?: string | null
          gestor_id?: string | null
          id: string
          nivel?: string
          nome: string
          padrinho_id?: string | null
          produto_principal_id?: string | null
          status?: string
          updated_at?: string
          xp_total?: number
        }
        Update: {
          atuacao_funil?: string | null
          avatar_url?: string | null
          cnpj?: string | null
          created_at?: string
          data_inicio?: string
          email?: string | null
          frente_id?: string | null
          funcao?: string | null
          gestor_id?: string | null
          id?: string
          nivel?: string
          nome?: string
          padrinho_id?: string | null
          produto_principal_id?: string | null
          status?: string
          updated_at?: string
          xp_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "academia_perfis_frente_id_fkey"
            columns: ["frente_id"]
            isOneToOne: false
            referencedRelation: "academia_frentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academia_perfis_produto_principal_id_fkey"
            columns: ["produto_principal_id"]
            isOneToOne: false
            referencedRelation: "academia_produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_phases: {
        Row: {
          bloqueante: boolean
          codigo: string
          dia_fim: number | null
          dia_inicio: number | null
          foco: string | null
          id: string
          ordem: number
          periodo_label: string | null
          quem_conduz: string | null
          titulo: string
          track_template_id: string
        }
        ComputedFields: never
        Insert: {
          bloqueante?: boolean
          codigo: string
          dia_fim?: number | null
          dia_inicio?: number | null
          foco?: string | null
          id?: string
          ordem?: number
          periodo_label?: string | null
          quem_conduz?: string | null
          titulo: string
          track_template_id: string
        }
        Update: {
          bloqueante?: boolean
          codigo?: string
          dia_fim?: number | null
          dia_inicio?: number | null
          foco?: string | null
          id?: string
          ordem?: number
          periodo_label?: string | null
          quem_conduz?: string | null
          titulo?: string
          track_template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_phases_track_template_id_fkey"
            columns: ["track_template_id"]
            isOneToOne: false
            referencedRelation: "academia_track_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_produtos: {
        Row: {
          created_at: string
          frente_id: string
          icone: string | null
          id: string
          material: string | null
          nome: string
          para_quem: string | null
          resumo: string | null
          slug: string
          voce_precisa_saber: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          frente_id: string
          icone?: string | null
          id?: string
          material?: string | null
          nome: string
          para_quem?: string | null
          resumo?: string | null
          slug: string
          voce_precisa_saber?: string | null
        }
        Update: {
          created_at?: string
          frente_id?: string
          icone?: string | null
          id?: string
          material?: string | null
          nome?: string
          para_quem?: string | null
          resumo?: string | null
          slug?: string
          voce_precisa_saber?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "academia_produtos_frente_id_fkey"
            columns: ["frente_id"]
            isOneToOne: false
            referencedRelation: "academia_frentes"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_quiz_attempts: {
        Row: {
          aprovado: boolean
          criado_em: string
          id: string
          nota: number
          quiz_id: string
          respostas: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aprovado: boolean
          criado_em?: string
          id?: string
          nota: number
          quiz_id: string
          respostas?: Json | null
          user_id: string
        }
        Update: {
          aprovado?: boolean
          criado_em?: string
          id?: string
          nota?: number
          quiz_id?: string
          respostas?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "academia_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_quiz_questions: {
        Row: {
          alternativas: NonNullable<Json>
          correta: number
          enunciado: string
          explicacao: string | null
          id: string
          ordem: number
          quiz_id: string
        }
        ComputedFields: never
        Insert: {
          alternativas?: NonNullable<Json>
          correta: number
          enunciado: string
          explicacao?: string | null
          id?: string
          ordem?: number
          quiz_id: string
        }
        Update: {
          alternativas?: NonNullable<Json>
          correta?: number
          enunciado?: string
          explicacao?: string | null
          id?: string
          ordem?: number
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "academia_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_quizzes: {
        Row: {
          created_at: string
          id: string
          nivel: number
          nota_minima: number
          produto_id: string | null
          tentativas_max: number
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nivel?: number
          nota_minima?: number
          produto_id?: string | null
          tentativas_max?: number
          titulo: string
        }
        Update: {
          created_at?: string
          id?: string
          nivel?: number
          nota_minima?: number
          produto_id?: string | null
          tentativas_max?: number
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_quizzes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "academia_produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_tasks: {
        Row: {
          badge_nivel: number | null
          detalhe: string | null
          id: string
          module_id: string
          obrigatoria: boolean
          ordem: number
          produto_id: string | null
          quiz_id: string | null
          slug: string | null
          tipo_validacao: string
          titulo: string
          variantes: Json | null
          xp: number
        }
        ComputedFields: never
        Insert: {
          badge_nivel?: number | null
          detalhe?: string | null
          id?: string
          module_id: string
          obrigatoria?: boolean
          ordem?: number
          produto_id?: string | null
          quiz_id?: string | null
          slug?: string | null
          tipo_validacao?: string
          titulo: string
          variantes?: Json | null
          xp?: number
        }
        Update: {
          badge_nivel?: number | null
          detalhe?: string | null
          id?: string
          module_id?: string
          obrigatoria?: boolean
          ordem?: number
          produto_id?: string | null
          quiz_id?: string | null
          slug?: string | null
          tipo_validacao?: string
          titulo?: string
          variantes?: Json | null
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "academia_tasks_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "academia_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academia_tasks_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "academia_produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academia_tasks_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "academia_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_track_templates: {
        Row: {
          created_at: string
          descricao: string | null
          frente_id: string | null
          id: string
          nome: string
          publicado: boolean
          versao: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          frente_id?: string | null
          id?: string
          nome: string
          publicado?: boolean
          versao?: number
        }
        Update: {
          created_at?: string
          descricao?: string | null
          frente_id?: string | null
          id?: string
          nome?: string
          publicado?: boolean
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "academia_track_templates_frente_id_fkey"
            columns: ["frente_id"]
            isOneToOne: false
            referencedRelation: "academia_frentes"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_user_badges: {
        Row: {
          badge_id: string
          conquistado_em: string
          evidencia: Json | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          conquistado_em?: string
          evidencia?: Json | null
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          conquistado_em?: string
          evidencia?: Json | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "academia_badges"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_user_tasks: {
        Row: {
          comentario_validador: string | null
          enviada_em: string | null
          evidencia_url: string | null
          id: string
          marcada_em: string | null
          reprovacoes: number
          status: string
          task_id: string
          user_id: string
          user_track_id: string
          validada_em: string | null
          validada_por: string | null
        }
        ComputedFields: never
        Insert: {
          comentario_validador?: string | null
          enviada_em?: string | null
          evidencia_url?: string | null
          id?: string
          marcada_em?: string | null
          reprovacoes?: number
          status?: string
          task_id: string
          user_id: string
          user_track_id: string
          validada_em?: string | null
          validada_por?: string | null
        }
        Update: {
          comentario_validador?: string | null
          enviada_em?: string | null
          evidencia_url?: string | null
          id?: string
          marcada_em?: string | null
          reprovacoes?: number
          status?: string
          task_id?: string
          user_id?: string
          user_track_id?: string
          validada_em?: string | null
          validada_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "academia_user_tasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "academia_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academia_user_tasks_user_track_id_fkey"
            columns: ["user_track_id"]
            isOneToOne: false
            referencedRelation: "academia_user_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_user_tracks: {
        Row: {
          concluida_em: string | null
          frente_id: string | null
          id: string
          iniciada_em: string
          status: string
          tipo: string
          track_template_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concluida_em?: string | null
          frente_id?: string | null
          id?: string
          iniciada_em?: string
          status?: string
          tipo?: string
          track_template_id: string
          user_id: string
        }
        Update: {
          concluida_em?: string | null
          frente_id?: string | null
          id?: string
          iniciada_em?: string
          status?: string
          tipo?: string
          track_template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academia_user_tracks_frente_id_fkey"
            columns: ["frente_id"]
            isOneToOne: false
            referencedRelation: "academia_frentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academia_user_tracks_track_template_id_fkey"
            columns: ["track_template_id"]
            isOneToOne: false
            referencedRelation: "academia_track_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academia_user_tracks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "academia_perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      academia_xp_events: {
        Row: {
          criado_em: string
          id: string
          origem: string
          referencia_id: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          origem: string
          referencia_id: string
          user_id: string
          xp: number
        }
        Update: {
          criado_em?: string
          id?: string
          origem?: string
          referencia_id?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      activity_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          default_due_days: number | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          order_index: number
          origin_id: string | null
          script_body: string | null
          script_title: string | null
          sla_offset_minutes: number | null
          stage_id: string | null
          type: Database["public"]["Enums"]["activity_task_type"]
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          default_due_days?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_index?: number
          origin_id?: string | null
          script_body?: string | null
          script_title?: string | null
          sla_offset_minutes?: number | null
          stage_id?: string | null
          type?: Database["public"]["Enums"]["activity_task_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          default_due_days?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_index?: number
          origin_id?: string | null
          script_body?: string | null
          script_title?: string | null
          sla_offset_minutes?: number | null
          stage_id?: string | null
          type?: Database["public"]["Enums"]["activity_task_type"]
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_templates_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_templates_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_account_bu: {
        Row: {
          account_id: string
          account_name: string
          bu: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          account_name: string
          bu: string
          tipo: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          account_name?: string
          bu?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      ads_entities: {
        Row: {
          account_id: string
          ad_id: string
          ad_name: string | null
          adset_id: string | null
          campaign_id: string | null
          created_time: string | null
          creative_id: string | null
          creative_type: string | null
          effective_status: string | null
          image_url: string | null
          platform: string
          status: string | null
          synced_at: string
          thumbnail_url: string | null
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          ad_id: string
          ad_name?: string | null
          adset_id?: string | null
          campaign_id?: string | null
          created_time?: string | null
          creative_id?: string | null
          creative_type?: string | null
          effective_status?: string | null
          image_url?: string | null
          platform?: string
          status?: string | null
          synced_at?: string
          thumbnail_url?: string | null
          video_id?: string | null
        }
        Update: {
          account_id?: string
          ad_id?: string
          ad_name?: string | null
          adset_id?: string | null
          campaign_id?: string | null
          created_time?: string | null
          creative_id?: string | null
          creative_type?: string | null
          effective_status?: string | null
          image_url?: string | null
          platform?: string
          status?: string | null
          synced_at?: string
          thumbnail_url?: string | null
          video_id?: string | null
        }
        Relationships: []
      }
      ads_insights_daily: {
        Row: {
          account_id: string
          account_name: string | null
          ad_id: string
          ad_name: string | null
          adset_id: string | null
          adset_name: string | null
          campaign_id: string | null
          campaign_name: string | null
          clicks: number
          date: string
          frequency: number | null
          impressions: number
          initiate_checkout: number
          landing_page_views: number
          leads_pixel: number
          link_clicks: number
          platform: string
          purchase_value_pixel: number
          purchases_pixel: number
          raw_actions: Json | null
          reach: number
          spend: number
          synced_at: string
          thruplays: number
          video_3s_views: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          account_name?: string | null
          ad_id: string
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          clicks?: number
          date: string
          frequency?: number | null
          impressions?: number
          initiate_checkout?: number
          landing_page_views?: number
          leads_pixel?: number
          link_clicks?: number
          platform?: string
          purchase_value_pixel?: number
          purchases_pixel?: number
          raw_actions?: Json | null
          reach?: number
          spend?: number
          synced_at?: string
          thruplays?: number
          video_3s_views?: number
        }
        Update: {
          account_id?: string
          account_name?: string | null
          ad_id?: string
          ad_name?: string | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          clicks?: number
          date?: string
          frequency?: number | null
          impressions?: number
          initiate_checkout?: number
          landing_page_views?: number
          leads_pixel?: number
          link_clicks?: number
          platform?: string
          purchase_value_pixel?: number
          purchases_pixel?: number
          raw_actions?: Json | null
          reach?: number
          spend?: number
          synced_at?: string
          thruplays?: number
          video_3s_views?: number
        }
        Relationships: []
      }
      ads_sync_runs: {
        Row: {
          ads_upserted: number | null
          details: Json | null
          error: string | null
          finished_at: string | null
          id: number
          platform: string
          rows_upserted: number | null
          since_date: string | null
          started_at: string
          status: string
          token_expires_at: string | null
          until_date: string | null
        }
        ComputedFields: never
        Insert: {
          ads_upserted?: number | null
          details?: Json | null
          error?: string | null
          finished_at?: string | null
          id?: number
          platform?: string
          rows_upserted?: number | null
          since_date?: string | null
          started_at?: string
          status?: string
          token_expires_at?: string | null
          until_date?: string | null
        }
        Update: {
          ads_upserted?: number | null
          details?: Json | null
          error?: string | null
          finished_at?: string | null
          id?: number
          platform?: string
          rows_upserted?: number | null
          since_date?: string | null
          started_at?: string
          status?: string
          token_expires_at?: string | null
          until_date?: string | null
        }
        Relationships: []
      }
      agendamento_excecoes: {
        Row: {
          attendee_id: string
          criado_em: string
          criado_por: string | null
          id: string
          motivo: string
          revogada_em: string | null
          revogada_por: string | null
          solicitado_por: string
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo: string
          revogada_em?: string | null
          revogada_por?: string | null
          solicitado_por: string
        }
        Update: {
          attendee_id?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo?: string
          revogada_em?: string | null
          revogada_por?: string | null
          solicitado_por?: string
        }
        Relationships: []
      }
      alert_rules: {
        Row: {
          alert_level: Database["public"]["Enums"]["alert_level"]
          condition: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alert_level: Database["public"]["Enums"]["alert_level"]
          condition: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          alert_level?: Database["public"]["Enums"]["alert_level"]
          condition?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      alertas: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          lido: boolean
          metadata: Json | null
          resolvido: boolean
          tipo: string
          titulo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          lido?: boolean
          metadata?: Json | null
          resolvido?: boolean
          tipo: string
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          lido?: boolean
          metadata?: Json | null
          resolvido?: boolean
          tipo?: string
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      alerts: {
        Row: {
          created_at: string | null
          description: string
          id: string
          is_resolved: boolean | null
          level: Database["public"]["Enums"]["alert_level"]
          resolved_at: string | null
          resolved_by: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description: string
          id?: string
          is_resolved?: boolean | null
          level: Database["public"]["Enums"]["alert_level"]
          resolved_at?: string | null
          resolved_by?: string | null
          title: string
        }
        Update: {
          created_at?: string | null
          description?: string
          id?: string
          is_resolved?: boolean | null
          level?: Database["public"]["Enums"]["alert_level"]
          resolved_at?: string | null
          resolved_by?: string | null
          title?: string
        }
        Relationships: []
      }
      app_telemetry: {
        Row: {
          created_at: string
          details: Json | null
          duration_ms: number | null
          event_type: string
          id: string
          last_interaction_at: string | null
          message: string | null
          route: string | null
          screen_name: string | null
          session_id: string | null
          tab_visible: boolean | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          duration_ms?: number | null
          event_type: string
          id?: string
          last_interaction_at?: string | null
          message?: string | null
          route?: string | null
          screen_name?: string | null
          session_id?: string | null
          tab_visible?: boolean | null
          user_id?: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          duration_ms?: number | null
          event_type?: string
          id?: string
          last_interaction_at?: string | null
          message?: string | null
          route?: string | null
          screen_name?: string | null
          session_id?: string | null
          tab_visible?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      ar_eventos: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      ar_gestores: {
        Row: {
          created_at: string
          created_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ar_historico: {
        Row: {
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          metadata: Json | null
          parcela_id: string | null
          tipo: string
          titulo_id: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          metadata?: Json | null
          parcela_id?: string | null
          tipo: string
          titulo_id: string
          valor?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          metadata?: Json | null
          parcela_id?: string | null
          tipo?: string
          titulo_id?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ar_historico_parcela_id_fkey"
            columns: ["parcela_id"]
            isOneToOne: false
            referencedRelation: "ar_parcelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ar_historico_titulo_id_fkey"
            columns: ["titulo_id"]
            isOneToOne: false
            referencedRelation: "ar_titulos"
            referencedColumns: ["id"]
          },
        ]
      }
      ar_metas_cobranca: {
        Row: {
          cobrador_id: string | null
          created_at: string
          created_by: string | null
          id: string
          mes: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          cobrador_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mes: string
          updated_at?: string
          valor?: number
        }
        Update: {
          cobrador_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mes?: string
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      ar_notas_gerais: {
        Row: {
          autor_id: string
          created_at: string
          id: string
          texto: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string
          created_at?: string
          id?: string
          texto: string
          updated_at?: string
        }
        Update: {
          autor_id?: string
          created_at?: string
          id?: string
          texto?: string
          updated_at?: string
        }
        Relationships: []
      }
      ar_parcelas: {
        Row: {
          cobrador_id: string | null
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          evento: string | null
          forma_pagamento: string | null
          id: string
          numero: number
          observacoes: string | null
          status: string
          tipo_parcela: string
          titulo_id: string
          updated_at: string
          valor: number
          valor_pago: number | null
        }
        ComputedFields: never
        Insert: {
          cobrador_id?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          evento?: string | null
          forma_pagamento?: string | null
          id?: string
          numero: number
          observacoes?: string | null
          status?: string
          tipo_parcela?: string
          titulo_id: string
          updated_at?: string
          valor: number
          valor_pago?: number | null
        }
        Update: {
          cobrador_id?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          evento?: string | null
          forma_pagamento?: string | null
          id?: string
          numero?: number
          observacoes?: string | null
          status?: string
          tipo_parcela?: string
          titulo_id?: string
          updated_at?: string
          valor?: number
          valor_pago?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ar_parcelas_titulo_id_fkey"
            columns: ["titulo_id"]
            isOneToOne: false
            referencedRelation: "ar_titulos"
            referencedColumns: ["id"]
          },
        ]
      }
      ar_reembolsos: {
        Row: {
          created_at: string
          created_by: string | null
          data_pagamento: string | null
          data_pedido: string
          data_prevista_pagamento: string | null
          id: string
          motivo: string | null
          status: string
          titulo_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          data_pedido?: string
          data_prevista_pagamento?: string | null
          id?: string
          motivo?: string | null
          status?: string
          titulo_id: string
          updated_at?: string
          valor: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          data_pedido?: string
          data_prevista_pagamento?: string | null
          id?: string
          motivo?: string | null
          status?: string
          titulo_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "ar_reembolsos_titulo_id_fkey"
            columns: ["titulo_id"]
            isOneToOne: false
            referencedRelation: "ar_titulos"
            referencedColumns: ["id"]
          },
        ]
      }
      ar_titulos: {
        Row: {
          cobranca_responsavel_id: string | null
          cobranca_stage: string | null
          cobranca_stage_manual: boolean
          cobranca_stage_updated_at: string | null
          cobranca_ultima_data: string | null
          cobranca_ultima_nota: string | null
          cobranca_ultimo_registro_em: string | null
          created_at: string
          created_by: string | null
          customer_document: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          hubla_transaction_id: string | null
          id: string
          negociacao: boolean
          observacoes: string | null
          payment_method: string | null
          product_code: string | null
          product_name: string
          responsavel_id: string | null
          sale_date: string | null
          status: string
          tipo: string
          total_installments_hubla: number | null
          updated_at: string
          updated_by: string | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          cobranca_responsavel_id?: string | null
          cobranca_stage?: string | null
          cobranca_stage_manual?: boolean
          cobranca_stage_updated_at?: string | null
          cobranca_ultima_data?: string | null
          cobranca_ultima_nota?: string | null
          cobranca_ultimo_registro_em?: string | null
          created_at?: string
          created_by?: string | null
          customer_document?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          hubla_transaction_id?: string | null
          id?: string
          negociacao?: boolean
          observacoes?: string | null
          payment_method?: string | null
          product_code?: string | null
          product_name: string
          responsavel_id?: string | null
          sale_date?: string | null
          status?: string
          tipo?: string
          total_installments_hubla?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_total?: number
        }
        Update: {
          cobranca_responsavel_id?: string | null
          cobranca_stage?: string | null
          cobranca_stage_manual?: boolean
          cobranca_stage_updated_at?: string | null
          cobranca_ultima_data?: string | null
          cobranca_ultima_nota?: string | null
          cobranca_ultimo_registro_em?: string | null
          created_at?: string
          created_by?: string | null
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          hubla_transaction_id?: string | null
          id?: string
          negociacao?: boolean
          observacoes?: string | null
          payment_method?: string | null
          product_code?: string | null
          product_name?: string
          responsavel_id?: string | null
          sale_date?: string | null
          status?: string
          tipo?: string
          total_installments_hubla?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "ar_titulos_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "hubla_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ar_titulos_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "mkt_sale_attribution"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "ar_titulos_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_linhas_marcadas_como_eco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ar_titulos_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_venda_dono"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "ar_titulos_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_base"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ar_titulos_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_painel"
            referencedColumns: ["id"]
          },
        ]
      }
      areas_catalogo: {
        Row: {
          ativo: boolean | null
          codigo: string | null
          created_at: string | null
          id: string
          nome: string
          ordem: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          id?: string
          nome: string
          ordem?: number | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      asaas_caucao_recon_log: {
        Row: {
          cobranca_data: string | null
          created_at: string
          data_execucao: string
          deal_id: string | null
          detalhe: string | null
          id: string
          nome: string | null
          resultado: string
          transaction_id: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          cobranca_data?: string | null
          created_at?: string
          data_execucao?: string
          deal_id?: string | null
          detalhe?: string | null
          id?: string
          nome?: string | null
          resultado: string
          transaction_id?: string | null
          valor?: number | null
        }
        Update: {
          cobranca_data?: string | null
          created_at?: string
          data_execucao?: string
          deal_id?: string | null
          detalhe?: string | null
          id?: string
          nome?: string | null
          resultado?: string
          transaction_id?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      asset_assignment_items: {
        Row: {
          assignment_id: string
          conferido_devolucao: boolean | null
          descricao: string | null
          id: string
          item_tipo: string
          observacao_devolucao: string | null
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          conferido_devolucao?: boolean | null
          descricao?: string | null
          id?: string
          item_tipo: string
          observacao_devolucao?: string | null
        }
        Update: {
          assignment_id?: string
          conferido_devolucao?: boolean | null
          descricao?: string | null
          id?: string
          item_tipo?: string
          observacao_devolucao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_assignment_items_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "asset_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_assignments: {
        Row: {
          asset_id: string
          cargo: string | null
          created_at: string
          created_by: string | null
          data_devolucao_real: string | null
          data_liberacao: string
          data_prevista_devolucao: string | null
          employee_id: string
          id: string
          setor: string | null
          status: Database["public"]["Enums"]["assignment_status"]
          termo_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          cargo?: string | null
          created_at?: string
          created_by?: string | null
          data_devolucao_real?: string | null
          data_liberacao?: string
          data_prevista_devolucao?: string | null
          employee_id: string
          id?: string
          setor?: string | null
          status?: Database["public"]["Enums"]["assignment_status"]
          termo_id?: string | null
        }
        Update: {
          asset_id?: string
          cargo?: string | null
          created_at?: string
          created_by?: string | null
          data_devolucao_real?: string | null
          data_liberacao?: string
          data_prevista_devolucao?: string | null
          employee_id?: string
          id?: string
          setor?: string | null
          status?: Database["public"]["Enums"]["assignment_status"]
          termo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_assignments_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_assignments_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "asset_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_history: {
        Row: {
          asset_id: string
          created_at: string
          created_by: string | null
          dados_anteriores: Json | null
          dados_novos: Json | null
          descricao: string | null
          id: string
          tipo_evento: Database["public"]["Enums"]["asset_event_type"]
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          created_at?: string
          created_by?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          descricao?: string | null
          id?: string
          tipo_evento: Database["public"]["Enums"]["asset_event_type"]
        }
        Update: {
          asset_id?: string
          created_at?: string
          created_by?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          descricao?: string | null
          id?: string
          tipo_evento?: Database["public"]["Enums"]["asset_event_type"]
        }
        Relationships: [
          {
            foreignKeyName: "asset_history_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_terms: {
        Row: {
          aceito: boolean | null
          asset_id: string
          assignment_id: string | null
          assinatura_digital: string | null
          bloqueado: boolean | null
          created_at: string
          data_aceite: string | null
          employee_id: string
          id: string
          ip_aceite: string | null
          storage_path: string | null
          termo_conteudo: string
          user_agent: string | null
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          aceito?: boolean | null
          asset_id: string
          assignment_id?: string | null
          assinatura_digital?: string | null
          bloqueado?: boolean | null
          created_at?: string
          data_aceite?: string | null
          employee_id: string
          id?: string
          ip_aceite?: string | null
          storage_path?: string | null
          termo_conteudo: string
          user_agent?: string | null
          versao?: number | null
        }
        Update: {
          aceito?: boolean | null
          asset_id?: string
          assignment_id?: string | null
          assinatura_digital?: string | null
          bloqueado?: boolean | null
          created_at?: string
          data_aceite?: string | null
          employee_id?: string
          id?: string
          ip_aceite?: string | null
          storage_path?: string | null
          termo_conteudo?: string
          user_agent?: string | null
          versao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_terms_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_terms_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "asset_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_terms_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          centro_custo: string | null
          created_at: string
          created_by: string | null
          data_compra: string | null
          fornecedor: string | null
          garantia_fim: string | null
          garantia_inicio: string | null
          id: string
          localizacao: string | null
          marca: string | null
          modelo: string | null
          nota_fiscal_path: string | null
          nota_fiscal_url: string | null
          numero_patrimonio: string
          numero_serie: string | null
          observacoes: string | null
          sistema_operacional: string | null
          status: Database["public"]["Enums"]["asset_status"]
          tipo: Database["public"]["Enums"]["asset_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          centro_custo?: string | null
          created_at?: string
          created_by?: string | null
          data_compra?: string | null
          fornecedor?: string | null
          garantia_fim?: string | null
          garantia_inicio?: string | null
          id?: string
          localizacao?: string | null
          marca?: string | null
          modelo?: string | null
          nota_fiscal_path?: string | null
          nota_fiscal_url?: string | null
          numero_patrimonio: string
          numero_serie?: string | null
          observacoes?: string | null
          sistema_operacional?: string | null
          status?: Database["public"]["Enums"]["asset_status"]
          tipo: Database["public"]["Enums"]["asset_type"]
          updated_at?: string
        }
        Update: {
          centro_custo?: string | null
          created_at?: string
          created_by?: string | null
          data_compra?: string | null
          fornecedor?: string | null
          garantia_fim?: string | null
          garantia_inicio?: string | null
          id?: string
          localizacao?: string | null
          marca?: string | null
          modelo?: string | null
          nota_fiscal_path?: string | null
          nota_fiscal_url?: string | null
          numero_patrimonio?: string
          numero_serie?: string | null
          observacoes?: string | null
          sistema_operacional?: string | null
          status?: Database["public"]["Enums"]["asset_status"]
          tipo?: Database["public"]["Enums"]["asset_type"]
          updated_at?: string
        }
        Relationships: []
      }
      attendee_movement_logs: {
        Row: {
          attendee_id: string
          created_at: string | null
          from_closer_id: string | null
          from_closer_name: string | null
          from_scheduled_at: string | null
          from_slot_id: string | null
          id: string
          moved_by: string | null
          moved_by_name: string | null
          moved_by_role: string | null
          movement_type: string
          previous_status: string | null
          reason: string | null
          to_closer_id: string | null
          to_closer_name: string | null
          to_scheduled_at: string
          to_slot_id: string
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          created_at?: string | null
          from_closer_id?: string | null
          from_closer_name?: string | null
          from_scheduled_at?: string | null
          from_slot_id?: string | null
          id?: string
          moved_by?: string | null
          moved_by_name?: string | null
          moved_by_role?: string | null
          movement_type: string
          previous_status?: string | null
          reason?: string | null
          to_closer_id?: string | null
          to_closer_name?: string | null
          to_scheduled_at: string
          to_slot_id: string
        }
        Update: {
          attendee_id?: string
          created_at?: string | null
          from_closer_id?: string | null
          from_closer_name?: string | null
          from_scheduled_at?: string | null
          from_slot_id?: string | null
          id?: string
          moved_by?: string | null
          moved_by_name?: string | null
          moved_by_role?: string | null
          movement_type?: string
          previous_status?: string | null
          reason?: string | null
          to_closer_id?: string | null
          to_closer_name?: string | null
          to_scheduled_at?: string
          to_slot_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendee_movement_logs_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendee_movement_logs_from_slot_id_fkey"
            columns: ["from_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendee_movement_logs_moved_by_fkey"
            columns: ["moved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendee_movement_logs_moved_by_fkey"
            columns: ["moved_by"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "attendee_movement_logs_to_slot_id_fkey"
            columns: ["to_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      attendee_notes: {
        Row: {
          attendee_id: string
          created_at: string | null
          created_by: string | null
          id: string
          note: string
          note_type: string | null
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          note: string
          note_type?: string | null
        }
        Update: {
          attendee_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          note?: string
          note_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendee_notes_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
        ]
      }
      auction_bids: {
        Row: {
          auction_id: string
          bid_amount: number
          bidder_name: string
          created_at: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          bid_amount: number
          bidder_name: string
          created_at?: string | null
          id?: string
        }
        Update: {
          auction_id?: string
          bid_amount?: number
          bidder_name?: string
          created_at?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auction_bids_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
        ]
      }
      auctions: {
        Row: {
          address: string
          created_at: string | null
          created_by: string | null
          current_bid: number | null
          end_date: string
          id: string
          image_url: string | null
          initial_value: number
          property_name: string
          start_date: string
          status: Database["public"]["Enums"]["auction_status"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string | null
          created_by?: string | null
          current_bid?: number | null
          end_date: string
          id?: string
          image_url?: string | null
          initial_value: number
          property_name: string
          start_date: string
          status?: Database["public"]["Enums"]["auction_status"] | null
          updated_at?: string | null
        }
        Update: {
          address?: string
          created_at?: string | null
          created_by?: string | null
          current_bid?: number | null
          end_date?: string
          id?: string
          image_url?: string | null
          initial_value?: number
          property_name?: string
          start_date?: string
          status?: Database["public"]["Enums"]["auction_status"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: unknown
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: unknown
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      auditoria_cron_tickets: {
        Row: {
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          token_hash: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string
        }
        Relationships: []
      }
      auditoria_destinatarios: {
        Row: {
          ativo: boolean
          created_at: string
          email: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          email: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          email?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      auditoria_envios: {
        Row: {
          created_at: string
          data_ref: string
          destinatarios: NonNullable<Json>
          enviado_em: string
          erro: string | null
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_ref: string
          destinatarios?: NonNullable<Json>
          enviado_em?: string
          erro?: string | null
          id?: string
          status: string
        }
        Update: {
          created_at?: string
          data_ref?: string
          destinatarios?: NonNullable<Json>
          enviado_em?: string
          erro?: string | null
          id?: string
          status?: string
        }
        Relationships: []
      }
      auditoria_fechamento: {
        Row: {
          acao: string
          antes_json: Json | null
          created_at: string
          depois_json: Json | null
          entidade: string
          entidade_id: string
          id: string
          motivo: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes_json?: Json | null
          created_at?: string
          depois_json?: Json | null
          entidade: string
          entidade_id: string
          id?: string
          motivo?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          antes_json?: Json | null
          created_at?: string
          depois_json?: Json | null
          entidade?: string
          entidade_id?: string
          id?: string
          motivo?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      automation_blacklist: {
        Row: {
          channel: Database["public"]["Enums"]["automation_channel"] | null
          contact_id: string | null
          created_at: string | null
          email: string | null
          id: string
          phone: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: Database["public"]["Enums"]["automation_channel"] | null
          contact_id?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          reason?: string | null
        }
        Update: {
          channel?: Database["public"]["Enums"]["automation_channel"] | null
          contact_id?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_blacklist_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_flows: {
        Row: {
          body_template: string | null
          business_hours_end: string | null
          business_hours_start: string | null
          channel: string
          created_at: string | null
          created_by: string | null
          description: string | null
          exclude_weekends: boolean | null
          id: string
          is_active: boolean | null
          name: string
          origin_id: string | null
          respect_business_hours: boolean | null
          stage_id: string | null
          subject: string | null
          template_id: string | null
          trigger_event: string | null
          trigger_on: Database["public"]["Enums"]["automation_trigger"] | null
          trigger_type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          body_template?: string | null
          business_hours_end?: string | null
          business_hours_start?: string | null
          channel?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          exclude_weekends?: boolean | null
          id?: string
          is_active?: boolean | null
          name: string
          origin_id?: string | null
          respect_business_hours?: boolean | null
          stage_id?: string | null
          subject?: string | null
          template_id?: string | null
          trigger_event?: string | null
          trigger_on?: Database["public"]["Enums"]["automation_trigger"] | null
          trigger_type?: string
          updated_at?: string | null
        }
        Update: {
          body_template?: string | null
          business_hours_end?: string | null
          business_hours_start?: string | null
          channel?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          exclude_weekends?: boolean | null
          id?: string
          is_active?: boolean | null
          name?: string
          origin_id?: string | null
          respect_business_hours?: boolean | null
          stage_id?: string | null
          subject?: string | null
          template_id?: string | null
          trigger_event?: string | null
          trigger_on?: Database["public"]["Enums"]["automation_trigger"] | null
          trigger_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_flows_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_flows_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_flows_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "automation_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_flows_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "wa_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_logs: {
        Row: {
          channel: Database["public"]["Enums"]["automation_channel"]
          contact_id: string | null
          content_sent: string | null
          created_at: string | null
          deal_id: string | null
          delivered_at: string | null
          error_message: string | null
          external_id: string | null
          external_status: string | null
          flow_id: string | null
          id: string
          metadata: Json | null
          read_at: string | null
          recipient: string
          replied_at: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["automation_status"]
          step_id: string | null
          template_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel: Database["public"]["Enums"]["automation_channel"]
          contact_id?: string | null
          content_sent?: string | null
          created_at?: string | null
          deal_id?: string | null
          delivered_at?: string | null
          error_message?: string | null
          external_id?: string | null
          external_status?: string | null
          flow_id?: string | null
          id?: string
          metadata?: Json | null
          read_at?: string | null
          recipient: string
          replied_at?: string | null
          sent_at?: string | null
          status: Database["public"]["Enums"]["automation_status"]
          step_id?: string | null
          template_id?: string | null
        }
        Update: {
          channel?: Database["public"]["Enums"]["automation_channel"]
          contact_id?: string | null
          content_sent?: string | null
          created_at?: string | null
          deal_id?: string | null
          delivered_at?: string | null
          error_message?: string | null
          external_id?: string | null
          external_status?: string | null
          flow_id?: string | null
          id?: string
          metadata?: Json | null
          read_at?: string | null
          recipient?: string
          replied_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["automation_status"]
          step_id?: string | null
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_logs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_logs_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_logs_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "automation_flows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_logs_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "automation_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_logs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "automation_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_logs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "wa_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_queue: {
        Row: {
          attempts: number | null
          contact_id: string | null
          created_at: string | null
          deal_id: string
          error_message: string | null
          flow_id: string
          id: string
          last_attempt_at: string | null
          processed_at: string | null
          scheduled_at: string
          status: Database["public"]["Enums"]["automation_status"] | null
          step_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          contact_id?: string | null
          created_at?: string | null
          deal_id: string
          error_message?: string | null
          flow_id: string
          id?: string
          last_attempt_at?: string | null
          processed_at?: string | null
          scheduled_at: string
          status?: Database["public"]["Enums"]["automation_status"] | null
          step_id: string
        }
        Update: {
          attempts?: number | null
          contact_id?: string | null
          created_at?: string | null
          deal_id?: string
          error_message?: string | null
          flow_id?: string
          id?: string
          last_attempt_at?: string | null
          processed_at?: string | null
          scheduled_at?: string
          status?: Database["public"]["Enums"]["automation_status"] | null
          step_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_queue_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_queue_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_queue_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "automation_flows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_queue_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "automation_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_routing_rules: {
        Row: {
          bu: string | null
          conditions: NonNullable<Json>
          created_at: string
          flow_id: string
          id: string
          is_active: boolean
          origin_id: string | null
          priority: number
          product_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu?: string | null
          conditions?: NonNullable<Json>
          created_at?: string
          flow_id: string
          id?: string
          is_active?: boolean
          origin_id?: string | null
          priority?: number
          product_code?: string | null
          updated_at?: string
        }
        Update: {
          bu?: string | null
          conditions?: NonNullable<Json>
          created_at?: string
          flow_id?: string
          id?: string
          is_active?: boolean
          origin_id?: string | null
          priority?: number
          product_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_routing_rules_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "automation_flows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_routing_rules_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_settings: {
        Row: {
          description: string | null
          id: string
          key: string
          updated_at: string | null
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      automation_steps: {
        Row: {
          anchor: Database["public"]["Enums"]["automation_anchor"]
          channel: Database["public"]["Enums"]["automation_channel"]
          conditions: Json | null
          created_at: string | null
          delay_days: number | null
          delay_hours: number | null
          delay_minutes: number | null
          flow_id: string
          id: string
          is_active: boolean | null
          min_lead_time_minutes: number
          offset_minutes: number
          order_index: number | null
          respect_send_window: boolean
          step_kind: Database["public"]["Enums"]["automation_step_kind"]
          template_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          anchor?: Database["public"]["Enums"]["automation_anchor"]
          channel: Database["public"]["Enums"]["automation_channel"]
          conditions?: Json | null
          created_at?: string | null
          delay_days?: number | null
          delay_hours?: number | null
          delay_minutes?: number | null
          flow_id: string
          id?: string
          is_active?: boolean | null
          min_lead_time_minutes?: number
          offset_minutes?: number
          order_index?: number | null
          respect_send_window?: boolean
          step_kind?: Database["public"]["Enums"]["automation_step_kind"]
          template_id: string
          updated_at?: string | null
        }
        Update: {
          anchor?: Database["public"]["Enums"]["automation_anchor"]
          channel?: Database["public"]["Enums"]["automation_channel"]
          conditions?: Json | null
          created_at?: string | null
          delay_days?: number | null
          delay_hours?: number | null
          delay_minutes?: number | null
          flow_id?: string
          id?: string
          is_active?: boolean | null
          min_lead_time_minutes?: number
          offset_minutes?: number
          order_index?: number | null
          respect_send_window?: boolean
          step_kind?: Database["public"]["Enums"]["automation_step_kind"]
          template_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_steps_flow_id_fkey"
            columns: ["flow_id"]
            isOneToOne: false
            referencedRelation: "automation_flows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "automation_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "wa_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_templates: {
        Row: {
          activecampaign_template_id: string | null
          approval_rejected_reason: string | null
          approval_status: string
          approval_submitted_at: string | null
          approval_updated_at: string | null
          business_units: string[]
          buttons_config: NonNullable<Json>
          category: string | null
          channel: Database["public"]["Enums"]["automation_channel"]
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          language: string | null
          meta_language: string
          meta_template_name: string | null
          name: string
          subject: string | null
          twilio_template_sid: string | null
          updated_at: string | null
          variable_count: number | null
          variables: string[] | null
        }
        ComputedFields: never
        Insert: {
          activecampaign_template_id?: string | null
          approval_rejected_reason?: string | null
          approval_status?: string
          approval_submitted_at?: string | null
          approval_updated_at?: string | null
          business_units?: string[]
          buttons_config?: NonNullable<Json>
          category?: string | null
          channel: Database["public"]["Enums"]["automation_channel"]
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          language?: string | null
          meta_language?: string
          meta_template_name?: string | null
          name: string
          subject?: string | null
          twilio_template_sid?: string | null
          updated_at?: string | null
          variable_count?: number | null
          variables?: string[] | null
        }
        Update: {
          activecampaign_template_id?: string | null
          approval_rejected_reason?: string | null
          approval_status?: string
          approval_submitted_at?: string | null
          approval_updated_at?: string | null
          business_units?: string[]
          buttons_config?: NonNullable<Json>
          category?: string | null
          channel?: Database["public"]["Enums"]["automation_channel"]
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          language?: string | null
          meta_language?: string
          meta_template_name?: string | null
          name?: string
          subject?: string | null
          twilio_template_sid?: string | null
          updated_at?: string | null
          variable_count?: number | null
          variables?: string[] | null
        }
        Relationships: []
      }
      avisos_gerais: {
        Row: {
          ativo: boolean
          created_at: string
          enviado_por: string
          id: string
          mensagem: string
          nivel: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          enviado_por?: string
          id?: string
          mensagem: string
          nivel?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          enviado_por?: string
          id?: string
          mensagem?: string
          nivel?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      avisos_gerais_ciencias: {
        Row: {
          aviso_id: string
          ciente_em: string
          id: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aviso_id: string
          ciente_em?: string
          id?: string
          user_agent?: string | null
          user_id?: string
        }
        Update: {
          aviso_id?: string
          ciente_em?: string
          id?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_gerais_ciencias_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "avisos_gerais"
            referencedColumns: ["id"]
          },
        ]
      }
      backfill_reembolso_contrato_fila: {
        Row: {
          deal_id: string
          fonte: string | null
          processado_em: string | null
          quando: string | null
          resultado: Json | null
          tx: string | null
        }
        ComputedFields: never
        Insert: {
          deal_id: string
          fonte?: string | null
          processado_em?: string | null
          quando?: string | null
          resultado?: Json | null
          tx?: string | null
        }
        Update: {
          deal_id?: string
          fonte?: string | null
          processado_em?: string | null
          quando?: string | null
          resultado?: Json | null
          tx?: string | null
        }
        Relationships: []
      }
      backup_a005_hubla_eco_restaurado: {
        Row: {
          backup_at: string | null
          count_in_dashboard: boolean | null
          customer_email: string | null
          customer_name: string | null
          dedupe_reason: string | null
          id: string | null
          net_value: number | null
          product_name: string | null
          sale_date: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          backup_at?: string | null
          count_in_dashboard?: boolean | null
          customer_email?: string | null
          customer_name?: string | null
          dedupe_reason?: string | null
          id?: string | null
          net_value?: number | null
          product_name?: string | null
          sale_date?: string | null
          source?: string | null
        }
        Update: {
          backup_at?: string | null
          count_in_dashboard?: boolean | null
          customer_email?: string | null
          customer_name?: string | null
          dedupe_reason?: string | null
          id?: string | null
          net_value?: number | null
          product_name?: string | null
          sale_date?: string | null
          source?: string | null
        }
        Relationships: []
      }
      backup_bruto_recorrencia_2026_10: {
        Row: {
          backed_at: string | null
          gross_override: number | null
          id: string
          product_price: number | null
          total_installments: number | null
        }
        ComputedFields: never
        Insert: {
          backed_at?: string | null
          gross_override?: number | null
          id: string
          product_price?: number | null
          total_installments?: number | null
        }
        Update: {
          backed_at?: string | null
          gross_override?: number | null
          id?: string
          product_price?: number | null
          total_installments?: number | null
        }
        Relationships: []
      }
      backup_caucao_venda_direta: {
        Row: {
          attendee_id: string
          contract_paid_at_antigo: string | null
          corrigido_em: string | null
          deal_id: string | null
          lead_name: string | null
          motivo: string | null
          produto: string | null
          status_antigo: string | null
          transacao_id: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          contract_paid_at_antigo?: string | null
          corrigido_em?: string | null
          deal_id?: string | null
          lead_name?: string | null
          motivo?: string | null
          produto?: string | null
          status_antigo?: string | null
          transacao_id?: string | null
          valor?: number | null
        }
        Update: {
          attendee_id?: string
          contract_paid_at_antigo?: string | null
          corrigido_em?: string | null
          deal_id?: string | null
          lead_name?: string | null
          motivo?: string | null
          produto?: string | null
          status_antigo?: string | null
          transacao_id?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      backup_contato_trocado_por_telefone: {
        Row: {
          criado_em: string
          dados_antes: NonNullable<Json>
          id: number
          motivo: string | null
          registro_id: string
          tabela: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          dados_antes: NonNullable<Json>
          id?: number
          motivo?: string | null
          registro_id: string
          tabela: string
        }
        Update: {
          criado_em?: string
          dados_antes?: NonNullable<Json>
          id?: number
          motivo?: string | null
          registro_id?: string
          tabela?: string
        }
        Relationships: []
      }
      backup_contrato_duplicado_sarah_20261014: {
        Row: {
          already_builds: boolean | null
          attendee_name: string | null
          attendee_phone: string | null
          backup_em: string | null
          boas_vindas_r2_whatsapp_enviado_em: string | null
          booked_at: string | null
          booked_by: string | null
          booked_by_ajustado_em: string | null
          booked_by_ajustado_por: string | null
          booked_by_anterior: string | null
          calendly_invitee_uri: string | null
          carrinho_status: string | null
          carrinho_updated_at: string | null
          carrinho_week_start: string | null
          closer_notes: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          contact_id: string | null
          contract_paid_at: string | null
          cpf: string | null
          created_at: string | null
          deal_id: string | null
          decision_maker_type: string | null
          id: string | null
          is_decision_maker: boolean | null
          is_partner: boolean | null
          is_reschedule: boolean | null
          lead_profile: string | null
          meeting_link: string | null
          meeting_slot_id: string | null
          notes: string | null
          notified_at: string | null
          outcome_reason: string | null
          outcome_reason_note: string | null
          outcome_set_at: string | null
          outcome_set_by: string | null
          parent_attendee_id: string | null
          partner_name: string | null
          r2_confirmation: string | null
          r2_observations: string | null
          r2_status_id: string | null
          refunded_at: string | null
          status: string | null
          thermometer_ids: string[] | null
          updated_at: string | null
          updated_by: string | null
          video_status: string | null
        }
        ComputedFields: never
        Insert: {
          already_builds?: boolean | null
          attendee_name?: string | null
          attendee_phone?: string | null
          backup_em?: string | null
          boas_vindas_r2_whatsapp_enviado_em?: string | null
          booked_at?: string | null
          booked_by?: string | null
          booked_by_ajustado_em?: string | null
          booked_by_ajustado_por?: string | null
          booked_by_anterior?: string | null
          calendly_invitee_uri?: string | null
          carrinho_status?: string | null
          carrinho_updated_at?: string | null
          carrinho_week_start?: string | null
          closer_notes?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          contact_id?: string | null
          contract_paid_at?: string | null
          cpf?: string | null
          created_at?: string | null
          deal_id?: string | null
          decision_maker_type?: string | null
          id?: string | null
          is_decision_maker?: boolean | null
          is_partner?: boolean | null
          is_reschedule?: boolean | null
          lead_profile?: string | null
          meeting_link?: string | null
          meeting_slot_id?: string | null
          notes?: string | null
          notified_at?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          outcome_set_at?: string | null
          outcome_set_by?: string | null
          parent_attendee_id?: string | null
          partner_name?: string | null
          r2_confirmation?: string | null
          r2_observations?: string | null
          r2_status_id?: string | null
          refunded_at?: string | null
          status?: string | null
          thermometer_ids?: string[] | null
          updated_at?: string | null
          updated_by?: string | null
          video_status?: string | null
        }
        Update: {
          already_builds?: boolean | null
          attendee_name?: string | null
          attendee_phone?: string | null
          backup_em?: string | null
          boas_vindas_r2_whatsapp_enviado_em?: string | null
          booked_at?: string | null
          booked_by?: string | null
          booked_by_ajustado_em?: string | null
          booked_by_ajustado_por?: string | null
          booked_by_anterior?: string | null
          calendly_invitee_uri?: string | null
          carrinho_status?: string | null
          carrinho_updated_at?: string | null
          carrinho_week_start?: string | null
          closer_notes?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          contact_id?: string | null
          contract_paid_at?: string | null
          cpf?: string | null
          created_at?: string | null
          deal_id?: string | null
          decision_maker_type?: string | null
          id?: string | null
          is_decision_maker?: boolean | null
          is_partner?: boolean | null
          is_reschedule?: boolean | null
          lead_profile?: string | null
          meeting_link?: string | null
          meeting_slot_id?: string | null
          notes?: string | null
          notified_at?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          outcome_set_at?: string | null
          outcome_set_by?: string | null
          parent_attendee_id?: string | null
          partner_name?: string | null
          r2_confirmation?: string | null
          r2_observations?: string | null
          r2_status_id?: string | null
          refunded_at?: string | null
          status?: string | null
          thermometer_ids?: string[] | null
          updated_at?: string | null
          updated_by?: string | null
          video_status?: string | null
        }
        Relationships: []
      }
      backup_contrato_duplicado_sarah_tx_20261014: {
        Row: {
          backup_em: string | null
          id: string | null
          linked_attendee_id: string | null
          linked_deal_id: string | null
        }
        ComputedFields: never
        Insert: {
          backup_em?: string | null
          id?: string | null
          linked_attendee_id?: string | null
          linked_deal_id?: string | null
        }
        Update: {
          backup_em?: string | null
          id?: string | null
          linked_attendee_id?: string | null
          linked_deal_id?: string | null
        }
        Relationships: []
      }
      backup_contrato_pago_movido: {
        Row: {
          attendee_id: string
          attendee_name: string | null
          era_is_partner: boolean | null
          id: string
          motivo: string | null
          movido_em: string
          pago_antes: string | null
          pago_depois: string | null
          status_antes: string | null
          status_depois: string | null
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          attendee_name?: string | null
          era_is_partner?: boolean | null
          id?: string
          motivo?: string | null
          movido_em?: string
          pago_antes?: string | null
          pago_depois?: string | null
          status_antes?: string | null
          status_depois?: string | null
        }
        Update: {
          attendee_id?: string
          attendee_name?: string | null
          era_is_partner?: boolean | null
          id?: string
          motivo?: string | null
          movido_em?: string
          pago_antes?: string | null
          pago_depois?: string | null
          status_antes?: string | null
          status_depois?: string | null
        }
        Relationships: []
      }
      backup_contrato_pago_wellington_20261007: {
        Row: {
          already_builds: boolean | null
          attendee_name: string | null
          attendee_phone: string | null
          backup_at: string | null
          boas_vindas_r2_whatsapp_enviado_em: string | null
          booked_at: string | null
          booked_by: string | null
          booked_by_ajustado_em: string | null
          booked_by_ajustado_por: string | null
          booked_by_anterior: string | null
          calendly_invitee_uri: string | null
          carrinho_status: string | null
          carrinho_updated_at: string | null
          carrinho_week_start: string | null
          closer_notes: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          contact_id: string | null
          contract_paid_at: string | null
          cpf: string | null
          created_at: string | null
          deal_id: string | null
          decision_maker_type: string | null
          id: string | null
          is_decision_maker: boolean | null
          is_partner: boolean | null
          is_reschedule: boolean | null
          lead_profile: string | null
          meeting_link: string | null
          meeting_slot_id: string | null
          notes: string | null
          notified_at: string | null
          outcome_reason: string | null
          outcome_reason_note: string | null
          outcome_set_at: string | null
          outcome_set_by: string | null
          parent_attendee_id: string | null
          partner_name: string | null
          r2_confirmation: string | null
          r2_observations: string | null
          r2_status_id: string | null
          refunded_at: string | null
          status: string | null
          thermometer_ids: string[] | null
          updated_at: string | null
          updated_by: string | null
          video_status: string | null
        }
        ComputedFields: never
        Insert: {
          already_builds?: boolean | null
          attendee_name?: string | null
          attendee_phone?: string | null
          backup_at?: string | null
          boas_vindas_r2_whatsapp_enviado_em?: string | null
          booked_at?: string | null
          booked_by?: string | null
          booked_by_ajustado_em?: string | null
          booked_by_ajustado_por?: string | null
          booked_by_anterior?: string | null
          calendly_invitee_uri?: string | null
          carrinho_status?: string | null
          carrinho_updated_at?: string | null
          carrinho_week_start?: string | null
          closer_notes?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          contact_id?: string | null
          contract_paid_at?: string | null
          cpf?: string | null
          created_at?: string | null
          deal_id?: string | null
          decision_maker_type?: string | null
          id?: string | null
          is_decision_maker?: boolean | null
          is_partner?: boolean | null
          is_reschedule?: boolean | null
          lead_profile?: string | null
          meeting_link?: string | null
          meeting_slot_id?: string | null
          notes?: string | null
          notified_at?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          outcome_set_at?: string | null
          outcome_set_by?: string | null
          parent_attendee_id?: string | null
          partner_name?: string | null
          r2_confirmation?: string | null
          r2_observations?: string | null
          r2_status_id?: string | null
          refunded_at?: string | null
          status?: string | null
          thermometer_ids?: string[] | null
          updated_at?: string | null
          updated_by?: string | null
          video_status?: string | null
        }
        Update: {
          already_builds?: boolean | null
          attendee_name?: string | null
          attendee_phone?: string | null
          backup_at?: string | null
          boas_vindas_r2_whatsapp_enviado_em?: string | null
          booked_at?: string | null
          booked_by?: string | null
          booked_by_ajustado_em?: string | null
          booked_by_ajustado_por?: string | null
          booked_by_anterior?: string | null
          calendly_invitee_uri?: string | null
          carrinho_status?: string | null
          carrinho_updated_at?: string | null
          carrinho_week_start?: string | null
          closer_notes?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          contact_id?: string | null
          contract_paid_at?: string | null
          cpf?: string | null
          created_at?: string | null
          deal_id?: string | null
          decision_maker_type?: string | null
          id?: string | null
          is_decision_maker?: boolean | null
          is_partner?: boolean | null
          is_reschedule?: boolean | null
          lead_profile?: string | null
          meeting_link?: string | null
          meeting_slot_id?: string | null
          notes?: string | null
          notified_at?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          outcome_set_at?: string | null
          outcome_set_by?: string | null
          parent_attendee_id?: string | null
          partner_name?: string | null
          r2_confirmation?: string | null
          r2_observations?: string | null
          r2_status_id?: string | null
          refunded_at?: string | null
          status?: string | null
          thermometer_ids?: string[] | null
          updated_at?: string | null
          updated_by?: string | null
          video_status?: string | null
        }
        Relationships: []
      }
      backup_effective_from_a001_a009: {
        Row: {
          effective_from: string | null
          id: string | null
          new_price: number | null
          old_price: number | null
          product_config_id: string | null
          snapshot_em: string | null
        }
        ComputedFields: never
        Insert: {
          effective_from?: string | null
          id?: string | null
          new_price?: number | null
          old_price?: number | null
          product_config_id?: string | null
          snapshot_em?: string | null
        }
        Update: {
          effective_from?: string | null
          id?: string | null
          new_price?: number | null
          old_price?: number | null
          product_config_id?: string | null
          snapshot_em?: string | null
        }
        Relationships: []
      }
      backup_fusao_homonimo: {
        Row: {
          created_at: string
          dados_antes: NonNullable<Json>
          id: number
          motivo: string
          registro_id: string
          tabela: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dados_antes: NonNullable<Json>
          id?: number
          motivo: string
          registro_id: string
          tabela: string
        }
        Update: {
          created_at?: string
          dados_antes?: NonNullable<Json>
          id?: number
          motivo?: string
          registro_id?: string
          tabela?: string
        }
        Relationships: []
      }
      backup_leopoldo_outside_20261019: {
        Row: {
          criado_em: string
          dados: NonNullable<Json>
          id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          dados: NonNullable<Json>
          id: string
          tipo: string
        }
        Update: {
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          tipo?: string
        }
        Relationships: []
      }
      backup_liquido_juros_carrinho: {
        Row: {
          corrigido_em: string
          customer_name: string | null
          hubla_id: string | null
          id: string
          net_value_antigo: number | null
          net_value_novo: number | null
          papel: string | null
          parent_hubla_id: string | null
          product_name: string | null
          sale_date: string | null
        }
        ComputedFields: never
        Insert: {
          corrigido_em?: string
          customer_name?: string | null
          hubla_id?: string | null
          id: string
          net_value_antigo?: number | null
          net_value_novo?: number | null
          papel?: string | null
          parent_hubla_id?: string | null
          product_name?: string | null
          sale_date?: string | null
        }
        Update: {
          corrigido_em?: string
          customer_name?: string | null
          hubla_id?: string | null
          id?: string
          net_value_antigo?: number | null
          net_value_novo?: number | null
          papel?: string | null
          parent_hubla_id?: string | null
          product_name?: string | null
          sale_date?: string | null
        }
        Relationships: []
      }
      backup_liquido_juros_parcelamento: {
        Row: {
          corrigido_em: string
          customer_name: string | null
          hubla_id: string | null
          id: string
          juros_parcelamento: number | null
          net_value_antigo: number | null
          net_value_novo: number | null
          product_name: string | null
          sale_date: string | null
        }
        ComputedFields: never
        Insert: {
          corrigido_em?: string
          customer_name?: string | null
          hubla_id?: string | null
          id: string
          juros_parcelamento?: number | null
          net_value_antigo?: number | null
          net_value_novo?: number | null
          product_name?: string | null
          sale_date?: string | null
        }
        Update: {
          corrigido_em?: string
          customer_name?: string | null
          hubla_id?: string | null
          id?: string
          juros_parcelamento?: number | null
          net_value_antigo?: number | null
          net_value_novo?: number | null
          product_name?: string | null
          sale_date?: string | null
        }
        Relationships: []
      }
      backup_liquido_x100_nov2025: {
        Row: {
          corrigido_em: string
          hubla_id: string | null
          id: string
          net_value_antigo: number | null
          net_value_novo: number | null
          product_name: string | null
          sale_date: string | null
        }
        ComputedFields: never
        Insert: {
          corrigido_em?: string
          hubla_id?: string | null
          id: string
          net_value_antigo?: number | null
          net_value_novo?: number | null
          product_name?: string | null
          sale_date?: string | null
        }
        Update: {
          corrigido_em?: string
          hubla_id?: string | null
          id?: string
          net_value_antigo?: number | null
          net_value_novo?: number | null
          product_name?: string | null
          sale_date?: string | null
        }
        Relationships: []
      }
      backup_mkt_funnel_events_def: {
        Row: {
          def: string | null
          nome: string | null
          salvo_em: string | null
        }
        ComputedFields: never
        Insert: {
          def?: string | null
          nome?: string | null
          salvo_em?: string | null
        }
        Update: {
          def?: string | null
          nome?: string | null
          salvo_em?: string | null
        }
        Relationships: []
      }
      backup_nome_produto_normalizado: {
        Row: {
          corrigido_em: string
          hubla_id: string | null
          id: string
          nome_antigo: string | null
          nome_novo: string | null
          sale_date: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          corrigido_em?: string
          hubla_id?: string | null
          id: string
          nome_antigo?: string | null
          nome_novo?: string | null
          sale_date?: string | null
          source?: string | null
        }
        Update: {
          corrigido_em?: string
          hubla_id?: string | null
          id?: string
          nome_antigo?: string | null
          nome_novo?: string | null
          sale_date?: string | null
          source?: string | null
        }
        Relationships: []
      }
      backup_nome_renomeado_por_comprador: {
        Row: {
          id: string
          nome_antes: string | null
          nome_restaurado: string | null
          registro_id: string
          restaurado_em: string
          tabela: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          nome_antes?: string | null
          nome_restaurado?: string | null
          registro_id: string
          restaurado_em?: string
          tabela: string
        }
        Update: {
          id?: string
          nome_antes?: string | null
          nome_restaurado?: string | null
          registro_id?: string
          restaurado_em?: string
          tabela?: string
        }
        Relationships: []
      }
      backup_parceria_backfill_venda_realizada: {
        Row: {
          backup_at: string | null
          deal_id: string
          owner_id: string | null
          stage_id: string | null
          stage_moved_at: string | null
          tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          backup_at?: string | null
          deal_id: string
          owner_id?: string | null
          stage_id?: string | null
          stage_moved_at?: string | null
          tags?: string[] | null
        }
        Update: {
          backup_at?: string | null
          deal_id?: string
          owner_id?: string | null
          stage_id?: string | null
          stage_moved_at?: string | null
          tags?: string[] | null
        }
        Relationships: []
      }
      backup_pos_venda_backlog_20261126: {
        Row: {
          created_at: string
          deal_id: string
          stage_id_anterior: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deal_id: string
          stage_id_anterior: string
        }
        Update: {
          created_at?: string
          deal_id?: string
          stage_id_anterior?: string
        }
        Relationships: []
      }
      backup_r2_andre_20261015: {
        Row: {
          dados: Json | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          dados?: Json | null
          tipo?: string | null
        }
        Update: {
          dados?: Json | null
          tipo?: string | null
        }
        Relationships: []
      }
      backup_recompra_a010_reativada: {
        Row: {
          backup_at: string | null
          deal_id: string | null
          owner_id: string | null
          owner_profile_id: string | null
          stage_id: string | null
          stage_moved_at: string | null
          ultima_compra: string | null
        }
        ComputedFields: never
        Insert: {
          backup_at?: string | null
          deal_id?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
          stage_id?: string | null
          stage_moved_at?: string | null
          ultima_compra?: string | null
        }
        Update: {
          backup_at?: string | null
          deal_id?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
          stage_id?: string | null
          stage_moved_at?: string | null
          ultima_compra?: string | null
        }
        Relationships: []
      }
      backup_reembolso_contrato_deals: {
        Row: {
          backup_at: string | null
          custom_fields: Json | null
          deal_id: string
        }
        ComputedFields: never
        Insert: {
          backup_at?: string | null
          custom_fields?: Json | null
          deal_id: string
        }
        Update: {
          backup_at?: string | null
          custom_fields?: Json | null
          deal_id?: string
        }
        Relationships: []
      }
      backup_reembolso_contrato_msa: {
        Row: {
          attendee_id: string
          backup_at: string | null
          deal_id: string | null
          refunded_at: string | null
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          backup_at?: string | null
          deal_id?: string | null
          refunded_at?: string | null
        }
        Update: {
          attendee_id?: string
          backup_at?: string | null
          deal_id?: string | null
          refunded_at?: string | null
        }
        Relationships: []
      }
      backup_reembolso_novo_ciclo_20261019: {
        Row: {
          criado_em: string
          dados: NonNullable<Json>
          id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          dados: NonNullable<Json>
          id: string
          tipo: string
        }
        Update: {
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          tipo?: string
        }
        Relationships: []
      }
      backup_venda_direta_backfill_set2026: {
        Row: {
          backup_at: string | null
          customer_name: string | null
          linked_at: string | null
          linked_attendee_id: string | null
          linked_by_user_id: string | null
          linked_method: string | null
          sale_date: string | null
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          backup_at?: string | null
          customer_name?: string | null
          linked_at?: string | null
          linked_attendee_id?: string | null
          linked_by_user_id?: string | null
          linked_method?: string | null
          sale_date?: string | null
          transaction_id?: string | null
        }
        Update: {
          backup_at?: string | null
          customer_name?: string | null
          linked_at?: string | null
          linked_attendee_id?: string | null
          linked_by_user_id?: string | null
          linked_method?: string | null
          sale_date?: string | null
          transaction_id?: string | null
        }
        Relationships: []
      }
      bi_public_tokens: {
        Row: {
          active: boolean
          bu: string
          created_at: string
          created_by: string | null
          note: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bu: string
          created_at?: string
          created_by?: string | null
          note?: string | null
          token: string
        }
        Update: {
          active?: boolean
          bu?: string
          created_at?: string
          created_by?: string | null
          note?: string | null
          token?: string
        }
        Relationships: []
      }
      billing_agreement_installments: {
        Row: {
          agreement_id: string
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          id: string
          numero_parcela: number
          status: Database["public"]["Enums"]["billing_installment_status"]
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          id?: string
          numero_parcela: number
          status?: Database["public"]["Enums"]["billing_installment_status"]
          updated_at?: string
          valor?: number
        }
        Update: {
          agreement_id?: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          id?: string
          numero_parcela?: number
          status?: Database["public"]["Enums"]["billing_installment_status"]
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "billing_agreement_installments_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "billing_agreements"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_agreements: {
        Row: {
          created_at: string
          created_by: string | null
          data_negociacao: string
          data_primeiro_vencimento: string | null
          forma_pagamento:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id: string
          motivo_negociacao: string | null
          novo_valor_negociado: number
          observacoes: string | null
          quantidade_parcelas: number
          responsavel: string
          status: Database["public"]["Enums"]["billing_agreement_status"]
          subscription_id: string
          updated_at: string
          valor_original_divida: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_negociacao?: string
          data_primeiro_vencimento?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          motivo_negociacao?: string | null
          novo_valor_negociado?: number
          observacoes?: string | null
          quantidade_parcelas?: number
          responsavel: string
          status?: Database["public"]["Enums"]["billing_agreement_status"]
          subscription_id: string
          updated_at?: string
          valor_original_divida?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_negociacao?: string
          data_primeiro_vencimento?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          motivo_negociacao?: string | null
          novo_valor_negociado?: number
          observacoes?: string | null
          quantidade_parcelas?: number
          responsavel?: string
          status?: Database["public"]["Enums"]["billing_agreement_status"]
          subscription_id?: string
          updated_at?: string
          valor_original_divida?: number
        }
        Relationships: [
          {
            foreignKeyName: "billing_agreements_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "billing_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_history: {
        Row: {
          created_at: string
          descricao: string | null
          forma_pagamento:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id: string
          metadata: Json | null
          responsavel: string | null
          status: string | null
          subscription_id: string
          tipo: Database["public"]["Enums"]["billing_history_type"]
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          metadata?: Json | null
          responsavel?: string | null
          status?: string | null
          subscription_id: string
          tipo: Database["public"]["Enums"]["billing_history_type"]
          valor?: number | null
        }
        Update: {
          created_at?: string
          descricao?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          metadata?: Json | null
          responsavel?: string | null
          status?: string | null
          subscription_id?: string
          tipo?: Database["public"]["Enums"]["billing_history_type"]
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_history_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "billing_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_installments: {
        Row: {
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          exclusao_motivo: string | null
          forma_pagamento:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          hubla_transaction_id: string | null
          id: string
          numero_parcela: number
          observacoes: string | null
          status: Database["public"]["Enums"]["billing_installment_status"]
          subscription_id: string
          updated_at: string
          valor_liquido: number | null
          valor_original: number
          valor_pago: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          exclusao_motivo?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          hubla_transaction_id?: string | null
          id?: string
          numero_parcela: number
          observacoes?: string | null
          status?: Database["public"]["Enums"]["billing_installment_status"]
          subscription_id: string
          updated_at?: string
          valor_liquido?: number | null
          valor_original?: number
          valor_pago?: number | null
        }
        Update: {
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          exclusao_motivo?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          hubla_transaction_id?: string | null
          id?: string
          numero_parcela?: number
          observacoes?: string | null
          status?: Database["public"]["Enums"]["billing_installment_status"]
          subscription_id?: string
          updated_at?: string
          valor_liquido?: number | null
          valor_original?: number
          valor_pago?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_installments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "billing_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_payment_receivables: {
        Row: {
          created_at: string
          data_prevista: string
          data_recebimento: string | null
          forma_pagamento:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id: string
          installment_id: string
          numero: number
          observacoes: string | null
          status: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_prevista: string
          data_recebimento?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          installment_id: string
          numero: number
          observacoes?: string | null
          status?: string
          updated_at?: string
          valor?: number
        }
        Update: {
          created_at?: string
          data_prevista?: string
          data_recebimento?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          installment_id?: string
          numero?: number
          observacoes?: string | null
          status?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "billing_payment_receivables_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "billing_installments"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_subscriptions: {
        Row: {
          contact_id: string | null
          created_at: string
          created_by: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          data_fim_prevista: string | null
          data_inicio: string | null
          deal_id: string | null
          forma_pagamento:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id: string
          link_assinatura_enviado: boolean | null
          observacoes: string | null
          product_category: string | null
          product_name: string
          responsavel_financeiro: string | null
          status: Database["public"]["Enums"]["billing_subscription_status"]
          status_quitacao: Database["public"]["Enums"]["billing_quitacao_status"]
          total_parcelas: number
          updated_at: string
          updated_by: string | null
          valor_entrada: number | null
          valor_total_contrato: number
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          data_fim_prevista?: string | null
          data_inicio?: string | null
          deal_id?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          link_assinatura_enviado?: boolean | null
          observacoes?: string | null
          product_category?: string | null
          product_name: string
          responsavel_financeiro?: string | null
          status?: Database["public"]["Enums"]["billing_subscription_status"]
          status_quitacao?: Database["public"]["Enums"]["billing_quitacao_status"]
          total_parcelas?: number
          updated_at?: string
          updated_by?: string | null
          valor_entrada?: number | null
          valor_total_contrato?: number
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          data_fim_prevista?: string | null
          data_inicio?: string | null
          deal_id?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["billing_payment_method"]
            | null
          id?: string
          link_assinatura_enviado?: boolean | null
          observacoes?: string | null
          product_category?: string | null
          product_name?: string
          responsavel_financeiro?: string | null
          status?: Database["public"]["Enums"]["billing_subscription_status"]
          status_quitacao?: Database["public"]["Enums"]["billing_quitacao_status"]
          total_parcelas?: number
          updated_at?: string
          updated_by?: string | null
          valor_entrada?: number | null
          valor_total_contrato?: number
        }
        Relationships: [
          {
            foreignKeyName: "billing_subscriptions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_subscriptions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      bkp_academia_data_inicio_20261014: {
        Row: {
          created_at: string
          data_inicio: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_inicio?: string | null
          id: string
        }
        Update: {
          created_at?: string
          data_inicio?: string | null
          id?: string
        }
        Relationships: []
      }
      bkp_cota_contratada_backfill: {
        Row: {
          deal_id: string
          feito_em: string | null
          origem: string | null
          stage_id_anterior: string | null
        }
        ComputedFields: never
        Insert: {
          deal_id: string
          feito_em?: string | null
          origem?: string | null
          stage_id_anterior?: string | null
        }
        Update: {
          deal_id?: string
          feito_em?: string | null
          origem?: string | null
          stage_id_anterior?: string | null
        }
        Relationships: []
      }
      bkp_cotas_duplicadas_20260821: {
        Row: {
          created_at: string
          dados: NonNullable<Json>
          id: string
          registro_id: string | null
          tabela: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dados: NonNullable<Json>
          id?: string
          registro_id?: string | null
          tabela: string
        }
        Update: {
          created_at?: string
          dados?: NonNullable<Json>
          id?: string
          registro_id?: string | null
          tabela?: string
        }
        Relationships: []
      }
      bkp_cotas_fatiadas_20260820: {
        Row: {
          bkp_at: string
          bkp_id: string
          bkp_motivo: string
          registro: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          bkp_at?: string
          bkp_id?: string
          bkp_motivo: string
          registro: NonNullable<Json>
        }
        Update: {
          bkp_at?: string
          bkp_id?: string
          bkp_motivo?: string
          registro?: NonNullable<Json>
        }
        Relationships: []
      }
      bkp_dia_vencimento_20260821: {
        Row: {
          backup_em: string
          dia_vencimento_antigo: number | null
          id: string
          nome_completo: string | null
          tabela: string
        }
        ComputedFields: never
        Insert: {
          backup_em?: string
          dia_vencimento_antigo?: number | null
          id: string
          nome_completo?: string | null
          tabela: string
        }
        Update: {
          backup_em?: string
          dia_vencimento_antigo?: number | null
          id?: string
          nome_completo?: string | null
          tabela?: string
        }
        Relationships: []
      }
      bkp_profiles_squad_20260819: {
        Row: {
          backup_em: string | null
          email: string | null
          full_name: string | null
          id: string | null
          squad: string[] | null
        }
        ComputedFields: never
        Insert: {
          backup_em?: string | null
          email?: string | null
          full_name?: string | null
          id?: string | null
          squad?: string[] | null
        }
        Update: {
          backup_em?: string | null
          email?: string | null
          full_name?: string | null
          id?: string | null
          squad?: string[] | null
        }
        Relationships: []
      }
      bkp_redistribuicao_a010_20260820: {
        Row: {
          backup_em: string | null
          clint_id: string | null
          created_at: string | null
          id: string | null
          origin_id: string | null
          owner_id: string | null
          owner_profile_id: string | null
          stage_id: string | null
        }
        ComputedFields: never
        Insert: {
          backup_em?: string | null
          clint_id?: string | null
          created_at?: string | null
          id?: string | null
          origin_id?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
          stage_id?: string | null
        }
        Update: {
          backup_em?: string | null
          clint_id?: string | null
          created_at?: string | null
          id?: string | null
          origin_id?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
          stage_id?: string | null
        }
        Relationships: []
      }
      bkp_redistribuicao_consorcio_20260819: {
        Row: {
          backup_em: string | null
          clint_id: string | null
          created_at: string | null
          id: string | null
          owner_id: string | null
          owner_profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          backup_em?: string | null
          clint_id?: string | null
          created_at?: string | null
          id?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
        }
        Update: {
          backup_em?: string | null
          clint_id?: string | null
          created_at?: string | null
          id?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
        }
        Relationships: []
      }
      bkp_sdr_karen_20261014: {
        Row: {
          allowed_origin_ids: string[] | null
          backup_em: string | null
          id: string | null
        }
        ComputedFields: never
        Insert: {
          allowed_origin_ids?: string[] | null
          backup_em?: string | null
          id?: string | null
        }
        Update: {
          allowed_origin_ids?: string[] | null
          backup_em?: string | null
          id?: string | null
        }
        Relationships: []
      }
      bkp_selo_aporte_valido_20261206: {
        Row: {
          contact_id: string
          nome: string | null
          selo_antes: string | null
          selo_depois: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          nome?: string | null
          selo_antes?: string | null
          selo_depois?: string | null
        }
        Update: {
          contact_id?: string
          nome?: string | null
          selo_antes?: string | null
          selo_depois?: string | null
        }
        Relationships: []
      }
      bkp_vinculo_deal_20260821: {
        Row: {
          consortium_card_id: string | null
          created_at: string
          deal_id_antes: string | null
          deal_id_depois: string | null
          id: string
          motivo: string | null
          nome_completo: string | null
          registration_id: string
        }
        ComputedFields: never
        Insert: {
          consortium_card_id?: string | null
          created_at?: string
          deal_id_antes?: string | null
          deal_id_depois?: string | null
          id?: string
          motivo?: string | null
          nome_completo?: string | null
          registration_id: string
        }
        Update: {
          consortium_card_id?: string | null
          created_at?: string
          deal_id_antes?: string | null
          deal_id_depois?: string | null
          id?: string
          motivo?: string | null
          nome_completo?: string | null
          registration_id?: string
        }
        Relationships: []
      }
      bu_catalog: {
        Row: {
          code: string
          created_at: string
          is_active: boolean
          label: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          is_active?: boolean
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          is_active?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      bu_origin_mapping: {
        Row: {
          bu: string
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          is_default: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bu: string
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
        }
        Update: {
          bu?: string
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      bu_strategic_documents: {
        Row: {
          ano: number
          bu: string
          created_at: string
          id: string
          mes: number
          nome_arquivo: string
          semana: number
          storage_path: string
          uploaded_by: string | null
          uploaded_by_name: string | null
          uploaded_by_role: string | null
        }
        ComputedFields: never
        Insert: {
          ano: number
          bu: string
          created_at?: string
          id?: string
          mes: number
          nome_arquivo: string
          semana: number
          storage_path: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
          uploaded_by_role?: string | null
        }
        Update: {
          ano?: number
          bu?: string
          created_at?: string
          id?: string
          mes?: number
          nome_arquivo?: string
          semana?: number
          storage_path?: string
          uploaded_by?: string | null
          uploaded_by_name?: string | null
          uploaded_by_role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bu_strategic_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bu_strategic_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      bu_webhook_logs: {
        Row: {
          bu_type: string
          created_at: string | null
          error_message: string | null
          event_type: string | null
          id: string
          payload: NonNullable<Json>
          processed_at: string | null
          record_id: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          bu_type: string
          created_at?: string | null
          error_message?: string | null
          event_type?: string | null
          id?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          record_id?: string | null
          status?: string | null
        }
        Update: {
          bu_type?: string
          created_at?: string | null
          error_message?: string | null
          event_type?: string | null
          id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          record_id?: string | null
          status?: string | null
        }
        Relationships: []
      }
      call_classification_thresholds: {
        Row: {
          created_at: string
          effective_max: number
          id: string
          ring_drop_max: number
          squad: string
          updated_at: string
          updated_by: string | null
          voicemail_max: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_max?: number
          id?: string
          ring_drop_max?: number
          squad: string
          updated_at?: string
          updated_by?: string | null
          voicemail_max?: number
        }
        Update: {
          created_at?: string
          effective_max?: number
          id?: string
          ring_drop_max?: number
          squad?: string
          updated_at?: string
          updated_by?: string | null
          voicemail_max?: number
        }
        Relationships: []
      }
      calls: {
        Row: {
          ai_processed_at: string | null
          ai_summary: Json | null
          answered_by: string | null
          contact_id: string | null
          created_at: string | null
          deal_id: string | null
          direction: string | null
          duration_seconds: number | null
          ended_at: string | null
          follow_up_action: string | null
          follow_up_at: string | null
          from_number: string | null
          id: string
          notes: string | null
          origin_id: string | null
          outcome: string | null
          recording_url: string | null
          started_at: string | null
          status: string | null
          summary: string | null
          to_number: string
          transcript_sid: string | null
          transcript_status: string | null
          twilio_call_sid: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_processed_at?: string | null
          ai_summary?: Json | null
          answered_by?: string | null
          contact_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          direction?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          follow_up_action?: string | null
          follow_up_at?: string | null
          from_number?: string | null
          id?: string
          notes?: string | null
          origin_id?: string | null
          outcome?: string | null
          recording_url?: string | null
          started_at?: string | null
          status?: string | null
          summary?: string | null
          to_number: string
          transcript_sid?: string | null
          transcript_status?: string | null
          twilio_call_sid?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          ai_processed_at?: string | null
          ai_summary?: Json | null
          answered_by?: string | null
          contact_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          direction?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          follow_up_action?: string | null
          follow_up_at?: string | null
          from_number?: string | null
          id?: string
          notes?: string | null
          origin_id?: string | null
          outcome?: string | null
          recording_url?: string | null
          started_at?: string | null
          status?: string | null
          summary?: string | null
          to_number?: string
          transcript_sid?: string | null
          transcript_status?: string | null
          twilio_call_sid?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calls_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_participants: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          name: string
          photo_path: string | null
          role: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          name: string
          photo_path?: string | null
          role: string
          sort_order?: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          name?: string
          photo_path?: string | null
          role?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_participants_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          active: boolean
          closer_prize: string | null
          closer_question: string | null
          created_at: string
          id: string
          month_ref: string | null
          sdr_prize: string | null
          sdr_question: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          closer_prize?: string | null
          closer_question?: string | null
          created_at?: string
          id?: string
          month_ref?: string | null
          sdr_prize?: string | null
          sdr_question?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          closer_prize?: string | null
          closer_question?: string | null
          created_at?: string
          id?: string
          month_ref?: string | null
          sdr_prize?: string | null
          sdr_question?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      cargo_metricas_config: {
        Row: {
          ativo: boolean | null
          cargo_catalogo_id: string
          created_at: string | null
          fonte_dados: string | null
          id: string
          label_exibicao: string
          meta_padrao: number | null
          nome_metrica: string
          ordem: number | null
          peso_percentual: number | null
          squad: string | null
          tipo_calculo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cargo_catalogo_id: string
          created_at?: string | null
          fonte_dados?: string | null
          id?: string
          label_exibicao: string
          meta_padrao?: number | null
          nome_metrica: string
          ordem?: number | null
          peso_percentual?: number | null
          squad?: string | null
          tipo_calculo?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          cargo_catalogo_id?: string
          created_at?: string | null
          fonte_dados?: string | null
          id?: string
          label_exibicao?: string
          meta_padrao?: number | null
          nome_metrica?: string
          ordem?: number | null
          peso_percentual?: number | null
          squad?: string | null
          tipo_calculo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cargo_metricas_config_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      cargo_metricas_padrao: {
        Row: {
          ativo: boolean | null
          cargo_catalogo_id: string
          created_at: string | null
          id: string
          label_exibicao: string
          meta_percentual: number | null
          nome_metrica: string
          peso_percentual: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cargo_catalogo_id: string
          created_at?: string | null
          id?: string
          label_exibicao: string
          meta_percentual?: number | null
          nome_metrica: string
          peso_percentual?: number
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          cargo_catalogo_id?: string
          created_at?: string | null
          id?: string
          label_exibicao?: string
          meta_percentual?: number | null
          nome_metrica?: string
          peso_percentual?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cargo_metricas_padrao_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      cargos_catalogo: {
        Row: {
          area: string
          ativo: boolean
          cargo_base: string
          competencias_essenciais: string[] | null
          competencias_tecnicas: string[] | null
          created_at: string
          departamento_id: string | null
          descricao: string | null
          documentos_padrao: string[] | null
          faixa_salarial_max: number | null
          faixa_salarial_min: number | null
          fixo_valor: number
          id: string
          modelo_variavel: string
          nivel: number | null
          nome_exibicao: string
          ote_total: number
          reporta_a_cargo_id: string | null
          role_sistema: string | null
          trilha_pdi: string | null
          updated_at: string
          variavel_valor: number
        }
        ComputedFields: never
        Insert: {
          area: string
          ativo?: boolean
          cargo_base: string
          competencias_essenciais?: string[] | null
          competencias_tecnicas?: string[] | null
          created_at?: string
          departamento_id?: string | null
          descricao?: string | null
          documentos_padrao?: string[] | null
          faixa_salarial_max?: number | null
          faixa_salarial_min?: number | null
          fixo_valor?: number
          id?: string
          modelo_variavel?: string
          nivel?: number | null
          nome_exibicao: string
          ote_total?: number
          reporta_a_cargo_id?: string | null
          role_sistema?: string | null
          trilha_pdi?: string | null
          updated_at?: string
          variavel_valor?: number
        }
        Update: {
          area?: string
          ativo?: boolean
          cargo_base?: string
          competencias_essenciais?: string[] | null
          competencias_tecnicas?: string[] | null
          created_at?: string
          departamento_id?: string | null
          descricao?: string | null
          documentos_padrao?: string[] | null
          faixa_salarial_max?: number | null
          faixa_salarial_min?: number | null
          fixo_valor?: number
          id?: string
          modelo_variavel?: string
          nivel?: number | null
          nome_exibicao?: string
          ote_total?: number
          reporta_a_cargo_id?: string | null
          role_sistema?: string | null
          trilha_pdi?: string | null
          updated_at?: string
          variavel_valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "cargos_catalogo_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargos_catalogo_reporta_a_cargo_id_fkey"
            columns: ["reporta_a_cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      carrinho_acompanhamento: {
        Row: {
          contrato_attendee_id: string
          deal_id: string | null
          desistencia: boolean
          motivo: string | null
          observacao: string | null
          origem: string
          proximo_contato: string | null
          reembolso_solicitado: boolean
          safra_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          contrato_attendee_id: string
          deal_id?: string | null
          desistencia?: boolean
          motivo?: string | null
          observacao?: string | null
          origem?: string
          proximo_contato?: string | null
          reembolso_solicitado?: boolean
          safra_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          contrato_attendee_id?: string
          deal_id?: string | null
          desistencia?: boolean
          motivo?: string | null
          observacao?: string | null
          origem?: string
          proximo_contato?: string | null
          reembolso_solicitado?: boolean
          safra_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "carrinho_acompanhamento_safra_id_fkey"
            columns: ["safra_id"]
            isOneToOne: false
            referencedRelation: "carrinho_safras"
            referencedColumns: ["id"]
          },
        ]
      }
      carrinho_acompanhamento_log: {
        Row: {
          automatico: boolean
          autor: string | null
          campo: string
          contrato_attendee_id: string
          created_at: string
          id: number
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          automatico?: boolean
          autor?: string | null
          campo: string
          contrato_attendee_id: string
          created_at?: string
          id?: number
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          automatico?: boolean
          autor?: string | null
          campo?: string
          contrato_attendee_id?: string
          created_at?: string
          id?: number
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: []
      }
      carrinho_safras: {
        Row: {
          bu: string
          created_at: string
          created_by: string | null
          data_final: string
          data_inicial: string
          editada_manual: boolean
          fechamento_carrinho: string
          id: string
          observacao: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          bu?: string
          created_at?: string
          created_by?: string | null
          data_final: string
          data_inicial: string
          editada_manual?: boolean
          fechamento_carrinho: string
          id?: string
          observacao?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          bu?: string
          created_at?: string
          created_by?: string | null
          data_final?: string
          data_inicial?: string
          editada_manual?: boolean
          fechamento_carrinho?: string
          id?: string
          observacao?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          name: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          name: string
          type?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          name?: string
          type?: string | null
        }
        Relationships: []
      }
      ceo_metas: {
        Row: {
          atualizado_em: string
          chave: string
          descricao: string
          fonte: string
          unidade: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          chave: string
          descricao: string
          fonte: string
          unidade: string
          valor: number
        }
        Update: {
          atualizado_em?: string
          chave?: string
          descricao?: string
          fonte?: string
          unidade?: string
          valor?: number
        }
        Relationships: []
      }
      ceo_painel_snapshots: {
        Row: {
          chave: string
          dados: NonNullable<Json>
          duracao_ms: number | null
          gerado_em: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          dados: NonNullable<Json>
          duracao_ms?: number | null
          gerado_em?: string
        }
        Update: {
          chave?: string
          dados?: NonNullable<Json>
          duracao_ms?: number | null
          gerado_em?: string
        }
        Relationships: []
      }
      channels: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      checkin_messages: {
        Row: {
          body: string
          created_at: string
          delivered_at: string | null
          id: string
          read_at: string | null
          room_id: string
          sender_name: string | null
          sender_type: Database["public"]["Enums"]["checkin_sender"]
          sender_user_id: string | null
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          room_id: string
          sender_name?: string | null
          sender_type: Database["public"]["Enums"]["checkin_sender"]
          sender_user_id?: string | null
          sent_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          room_id?: string
          sender_name?: string | null
          sender_type?: Database["public"]["Enums"]["checkin_sender"]
          sender_user_id?: string | null
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "checkin_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_messages_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_messages_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      checkin_room_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          detail: Json | null
          event_type: string
          id: string
          room_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          detail?: Json | null
          event_type: string
          id?: string
          room_id: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          detail?: Json | null
          event_type?: string
          id?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_room_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_room_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "checkin_room_events_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "checkin_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_rooms: {
        Row: {
          access_token: string
          assigned_to: string | null
          attendee_id: string | null
          created_at: string
          created_by: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          deal_id: string | null
          hubla_transaction_id: string | null
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          product_name: string | null
          purchase_date: string | null
          status: Database["public"]["Enums"]["checkin_room_status"]
          unread_for_customer: number
          unread_for_team: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          assigned_to?: string | null
          attendee_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          deal_id?: string | null
          hubla_transaction_id?: string | null
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          product_name?: string | null
          purchase_date?: string | null
          status?: Database["public"]["Enums"]["checkin_room_status"]
          unread_for_customer?: number
          unread_for_team?: number
          updated_at?: string
        }
        Update: {
          access_token?: string
          assigned_to?: string | null
          attendee_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          deal_id?: string | null
          hubla_transaction_id?: string | null
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          product_name?: string | null
          purchase_date?: string | null
          status?: Database["public"]["Enums"]["checkin_room_status"]
          unread_for_customer?: number
          unread_for_team?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_rooms_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_rooms_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "checkin_rooms_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_rooms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_rooms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "checkin_rooms_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_rooms_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "hubla_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_rooms_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "mkt_sale_attribution"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "checkin_rooms_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_linhas_marcadas_como_eco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_rooms_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_venda_dono"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "checkin_rooms_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_base"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_rooms_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_painel"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_indice_pesos: {
        Row: {
          fator: string
          ordem: number
          peso: number
          rotulo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          fator: string
          ordem: number
          peso: number
          rotulo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          fator?: string
          ordem?: number
          peso?: number
          rotulo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      clima_perguntas: {
        Row: {
          created_at: string
          enunciado: string
          id: string
          obrigatoria: boolean
          ordem: number
          permite_comentario: boolean
          pesquisa_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enunciado: string
          id?: string
          obrigatoria?: boolean
          ordem?: number
          permite_comentario?: boolean
          pesquisa_id: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enunciado?: string
          id?: string
          obrigatoria?: boolean
          ordem?: number
          permite_comentario?: boolean
          pesquisa_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clima_perguntas_pesquisa_id_fkey"
            columns: ["pesquisa_id"]
            isOneToOne: false
            referencedRelation: "clima_pesquisas"
            referencedColumns: ["id"]
          },
        ]
      }
      clima_pesquisas: {
        Row: {
          ativa: boolean
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      clima_respostas: {
        Row: {
          created_at: string
          id: string
          pesquisa_id: string
          respostas: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pesquisa_id: string
          respostas?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          pesquisa_id?: string
          respostas?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clima_respostas_pesquisa_id_fkey"
            columns: ["pesquisa_id"]
            isOneToOne: false
            referencedRelation: "clima_pesquisas"
            referencedColumns: ["id"]
          },
        ]
      }
      closer_availability: {
        Row: {
          closer_id: string
          created_at: string | null
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean | null
          lead_type: string | null
          max_slots_per_hour: number | null
          slot_duration_minutes: number | null
          start_time: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          created_at?: string | null
          day_of_week: number
          end_time: string
          id?: string
          is_active?: boolean | null
          lead_type?: string | null
          max_slots_per_hour?: number | null
          slot_duration_minutes?: number | null
          start_time: string
          updated_at?: string | null
        }
        Update: {
          closer_id?: string
          created_at?: string | null
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean | null
          lead_type?: string | null
          max_slots_per_hour?: number | null
          slot_duration_minutes?: number | null
          start_time?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "closer_availability_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      closer_blocked_dates: {
        Row: {
          blocked_date: string
          blocked_end_time: string | null
          blocked_start_time: string | null
          closer_id: string
          created_at: string | null
          created_by: string | null
          id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_date: string
          blocked_end_time?: string | null
          blocked_start_time?: string | null
          closer_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          reason?: string | null
        }
        Update: {
          blocked_date?: string
          blocked_end_time?: string | null
          blocked_start_time?: string | null
          closer_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "closer_blocked_dates_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      closer_commissions: {
        Row: {
          closer_name: string
          commission_rate: number
          created_at: string | null
          fixed_salary: number | null
          id: string
          lead_type: string
          level: number
          quantity_leads: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          closer_name: string
          commission_rate: number
          created_at?: string | null
          fixed_salary?: number | null
          id?: string
          lead_type: string
          level: number
          quantity_leads?: number | null
          updated_at?: string | null
        }
        Update: {
          closer_name?: string
          commission_rate?: number
          created_at?: string | null
          fixed_salary?: number | null
          id?: string
          lead_type?: string
          level?: number
          quantity_leads?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      closer_meeting_links: {
        Row: {
          closer_id: string
          created_at: string | null
          day_of_week: number
          google_meet_link: string | null
          id: string
          max_leads: number | null
          start_time: string
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          created_at?: string | null
          day_of_week: number
          google_meet_link?: string | null
          id?: string
          max_leads?: number | null
          start_time: string
        }
        Update: {
          closer_id?: string
          created_at?: string | null
          day_of_week?: number
          google_meet_link?: string | null
          id?: string
          max_leads?: number | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "closer_meeting_links_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      closer_r1_support_days: {
        Row: {
          closer_id: string
          created_at: string
          created_by: string | null
          end_time: string | null
          id: string
          notes: string | null
          start_time: string | null
          support_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          created_at?: string
          created_by?: string | null
          end_time?: string | null
          id?: string
          notes?: string | null
          start_time?: string | null
          support_date: string
          updated_at?: string
        }
        Update: {
          closer_id?: string
          created_at?: string
          created_by?: string | null
          end_time?: string | null
          id?: string
          notes?: string | null
          start_time?: string | null
          support_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "closer_r1_support_days_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      closer_resumo_ia: {
        Row: {
          closer_id: string
          frases_sem_tema: number
          frases_total: number
          frases_usadas: number | null
          gerado_em: string
          icp_segment: string | null
          id: string
          meeting_type: string
          modelo: string | null
          periodo_ate: string
          periodo_de: string
          resumo: string | null
          reunioes: number
          reunioes_usadas: number | null
          temas_fortes: NonNullable<Json>
          temas_melhoria: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          frases_sem_tema?: number
          frases_total?: number
          frases_usadas?: number | null
          gerado_em?: string
          icp_segment?: string | null
          id?: string
          meeting_type?: string
          modelo?: string | null
          periodo_ate: string
          periodo_de: string
          resumo?: string | null
          reunioes: number
          reunioes_usadas?: number | null
          temas_fortes?: NonNullable<Json>
          temas_melhoria?: NonNullable<Json>
        }
        Update: {
          closer_id?: string
          frases_sem_tema?: number
          frases_total?: number
          frases_usadas?: number | null
          gerado_em?: string
          icp_segment?: string | null
          id?: string
          meeting_type?: string
          modelo?: string | null
          periodo_ate?: string
          periodo_de?: string
          resumo?: string | null
          reunioes?: number
          reunioes_usadas?: number | null
          temas_fortes?: NonNullable<Json>
          temas_melhoria?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "closer_resumo_ia_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      closers: {
        Row: {
          bu: string | null
          calendly_default_link: string | null
          calendly_event_type_uri: string | null
          color: string | null
          created_at: string | null
          email: string
          employee_id: string | null
          google_calendar_enabled: boolean | null
          google_calendar_id: string | null
          id: string
          is_active: boolean | null
          max_leads_per_slot: number | null
          meeting_duration_minutes: number | null
          meeting_type: string | null
          name: string
          priority: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bu?: string | null
          calendly_default_link?: string | null
          calendly_event_type_uri?: string | null
          color?: string | null
          created_at?: string | null
          email: string
          employee_id?: string | null
          google_calendar_enabled?: boolean | null
          google_calendar_id?: string | null
          id?: string
          is_active?: boolean | null
          max_leads_per_slot?: number | null
          meeting_duration_minutes?: number | null
          meeting_type?: string | null
          name: string
          priority?: number | null
          updated_at?: string | null
        }
        Update: {
          bu?: string | null
          calendly_default_link?: string | null
          calendly_event_type_uri?: string | null
          color?: string | null
          created_at?: string | null
          email?: string
          employee_id?: string | null
          google_calendar_enabled?: boolean | null
          google_calendar_id?: string | null
          id?: string
          is_active?: boolean | null
          max_leads_per_slot?: number | null
          meeting_duration_minutes?: number | null
          meeting_type?: string | null
          name?: string
          priority?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "closers_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      cobranca_acoes: {
        Row: {
          billing_installment_id: string | null
          created_at: string
          created_by: string | null
          id: string
          installment_id: string | null
          observacao: string | null
          subscription_id: string | null
          tipo_acao: Database["public"]["Enums"]["cobranca_acao_tipo"]
        }
        ComputedFields: never
        Insert: {
          billing_installment_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          installment_id?: string | null
          observacao?: string | null
          subscription_id?: string | null
          tipo_acao: Database["public"]["Enums"]["cobranca_acao_tipo"]
        }
        Update: {
          billing_installment_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          installment_id?: string | null
          observacao?: string | null
          subscription_id?: string | null
          tipo_acao?: Database["public"]["Enums"]["cobranca_acao_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "cobranca_acoes_billing_installment_id_fkey"
            columns: ["billing_installment_id"]
            isOneToOne: false
            referencedRelation: "billing_installments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranca_acoes_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "consortium_installments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranca_acoes_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "billing_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_assembleia_contemplados: {
        Row: {
          assembleia_id: string
          card_id: string | null
          cota: string
          created_at: string
          id: string
          motivo: string
          percentual_lance: number | null
        }
        ComputedFields: never
        Insert: {
          assembleia_id: string
          card_id?: string | null
          cota: string
          created_at?: string
          id?: string
          motivo: string
          percentual_lance?: number | null
        }
        Update: {
          assembleia_id?: string
          card_id?: string | null
          cota?: string
          created_at?: string
          id?: string
          motivo?: string
          percentual_lance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_assembleia_contemplados_assembleia_id_fkey"
            columns: ["assembleia_id"]
            isOneToOne: false
            referencedRelation: "consorcio_assembleias_historico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_assembleia_contemplados_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_assembleia_contemplados_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_assembleia_resultados: {
        Row: {
          assembleia_historico_id: string | null
          bem: string | null
          cota: string
          created_at: string
          data_assembleia: string | null
          dt_contemplacao: string | null
          filial: string | null
          grupo: string
          id: string
          modalidade: string | null
          numero_assembleia: number | null
          parcela: string | null
          percentual_lance: number | null
        }
        ComputedFields: never
        Insert: {
          assembleia_historico_id?: string | null
          bem?: string | null
          cota: string
          created_at?: string
          data_assembleia?: string | null
          dt_contemplacao?: string | null
          filial?: string | null
          grupo: string
          id?: string
          modalidade?: string | null
          numero_assembleia?: number | null
          parcela?: string | null
          percentual_lance?: number | null
        }
        Update: {
          assembleia_historico_id?: string | null
          bem?: string | null
          cota?: string
          created_at?: string
          data_assembleia?: string | null
          dt_contemplacao?: string | null
          filial?: string | null
          grupo?: string
          id?: string
          modalidade?: string | null
          numero_assembleia?: number | null
          parcela?: string | null
          percentual_lance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_assembleia_resultados_assembleia_historico_id_fkey"
            columns: ["assembleia_historico_id"]
            isOneToOne: false
            referencedRelation: "consorcio_assembleias_historico"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_assembleias_historico: {
        Row: {
          created_at: string
          created_by: string | null
          data_assembleia: string
          grupo: string
          id: string
          numero_loteria_aplicado: string | null
          observacao: string | null
          qtd_contemplados: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_assembleia: string
          grupo: string
          id?: string
          numero_loteria_aplicado?: string | null
          observacao?: string | null
          qtd_contemplados?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_assembleia?: string
          grupo?: string
          id?: string
          numero_loteria_aplicado?: string | null
          observacao?: string | null
          qtd_contemplados?: number
          updated_at?: string
        }
        Relationships: []
      }
      consorcio_bi_metas: {
        Row: {
          closer_targets: NonNullable<Json>
          created_at: string
          created_by: string | null
          dias_uteis_override: Json | null
          id: string
          meta_agendamento_dia: number | null
          meta_valor: number
          month_ref: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closer_targets?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          dias_uteis_override?: Json | null
          id?: string
          meta_agendamento_dia?: number | null
          meta_valor?: number
          month_ref: string
          updated_at?: string
        }
        Update: {
          closer_targets?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          dias_uteis_override?: Json | null
          id?: string
          meta_agendamento_dia?: number | null
          meta_valor?: number
          month_ref?: string
          updated_at?: string
        }
        Relationships: []
      }
      consorcio_boleto_itens: {
        Row: {
          boleto_id: string
          card_id: string | null
          created_at: string
          id: string
          installment_id: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          boleto_id: string
          card_id?: string | null
          created_at?: string
          id?: string
          installment_id?: string | null
          valor?: number | null
        }
        Update: {
          boleto_id?: string
          card_id?: string | null
          created_at?: string
          id?: string
          installment_id?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_boleto_itens_boleto_id_fkey"
            columns: ["boleto_id"]
            isOneToOne: false
            referencedRelation: "consorcio_boletos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_boleto_itens_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_boleto_itens_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_boleto_itens_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "consortium_installments"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_boletos: {
        Row: {
          agrupado: boolean
          card_id: string | null
          codigo_barras: string | null
          cota_extraida: string | null
          created_at: string
          grupo_extraido: string | null
          id: string
          installment_id: string | null
          linha_digitavel: string | null
          match_confidence: string
          nome_extraido: string | null
          nosso_numero: string | null
          origem: string | null
          pagador_documento: string | null
          pagador_nome: string | null
          qtd_itens: number | null
          sent_at: string | null
          status: string
          storage_path: string | null
          updated_at: string
          uploaded_by: string | null
          valor_extraido: number | null
          vencimento_extraido: string | null
        }
        ComputedFields: never
        Insert: {
          agrupado?: boolean
          card_id?: string | null
          codigo_barras?: string | null
          cota_extraida?: string | null
          created_at?: string
          grupo_extraido?: string | null
          id?: string
          installment_id?: string | null
          linha_digitavel?: string | null
          match_confidence?: string
          nome_extraido?: string | null
          nosso_numero?: string | null
          origem?: string | null
          pagador_documento?: string | null
          pagador_nome?: string | null
          qtd_itens?: number | null
          sent_at?: string | null
          status?: string
          storage_path?: string | null
          updated_at?: string
          uploaded_by?: string | null
          valor_extraido?: number | null
          vencimento_extraido?: string | null
        }
        Update: {
          agrupado?: boolean
          card_id?: string | null
          codigo_barras?: string | null
          cota_extraida?: string | null
          created_at?: string
          grupo_extraido?: string | null
          id?: string
          installment_id?: string | null
          linha_digitavel?: string | null
          match_confidence?: string
          nome_extraido?: string | null
          nosso_numero?: string | null
          origem?: string | null
          pagador_documento?: string | null
          pagador_nome?: string | null
          qtd_itens?: number | null
          sent_at?: string | null
          status?: string
          storage_path?: string | null
          updated_at?: string
          uploaded_by?: string | null
          valor_extraido?: number | null
          vencimento_extraido?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_boletos_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_boletos_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_boletos_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "consortium_installments"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_calendario_assembleia: {
        Row: {
          created_at: string
          data_assembleia: string
          dia_semana: string | null
          grupo: string
          horario: string | null
          id: string
          local: string | null
          numero: number
          sorteio: string | null
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_assembleia: string
          dia_semana?: string | null
          grupo: string
          horario?: string | null
          id?: string
          local?: string | null
          numero: number
          sorteio?: string | null
          vencimento?: string | null
        }
        Update: {
          created_at?: string
          data_assembleia?: string
          dia_semana?: string | null
          grupo?: string
          horario?: string | null
          id?: string
          local?: string | null
          numero?: number
          sorteio?: string | null
          vencimento?: string | null
        }
        Relationships: []
      }
      consorcio_categoria_options: {
        Row: {
          color: string | null
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          label: string
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label: string
          name: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      consorcio_closer_payout: {
        Row: {
          ajustes_json: Json | null
          ano_mes: string
          aprovado_em: string | null
          aprovado_por: string | null
          bonus_autorizado: boolean | null
          bonus_extra: number | null
          closer_id: string
          comissao_consorcio: number | null
          comissao_holding: number | null
          created_at: string | null
          dias_uteis_mes: number | null
          fixo_valor: number | null
          id: string
          meta_comissao_consorcio: number | null
          meta_comissao_holding: number | null
          meta_organizacao: number | null
          mult_comissao_consorcio: number | null
          mult_comissao_holding: number | null
          mult_organizacao: number | null
          nfse_id: string | null
          ote_total: number | null
          pct_comissao_consorcio: number | null
          pct_comissao_holding: number | null
          pct_organizacao: number | null
          score_organizacao: number | null
          status: string | null
          total_conta: number | null
          updated_at: string | null
          valor_comissao_consorcio: number | null
          valor_comissao_holding: number | null
          valor_organizacao: number | null
          valor_variavel_final: number | null
          variavel_total: number | null
        }
        ComputedFields: never
        Insert: {
          ajustes_json?: Json | null
          ano_mes: string
          aprovado_em?: string | null
          aprovado_por?: string | null
          bonus_autorizado?: boolean | null
          bonus_extra?: number | null
          closer_id: string
          comissao_consorcio?: number | null
          comissao_holding?: number | null
          created_at?: string | null
          dias_uteis_mes?: number | null
          fixo_valor?: number | null
          id?: string
          meta_comissao_consorcio?: number | null
          meta_comissao_holding?: number | null
          meta_organizacao?: number | null
          mult_comissao_consorcio?: number | null
          mult_comissao_holding?: number | null
          mult_organizacao?: number | null
          nfse_id?: string | null
          ote_total?: number | null
          pct_comissao_consorcio?: number | null
          pct_comissao_holding?: number | null
          pct_organizacao?: number | null
          score_organizacao?: number | null
          status?: string | null
          total_conta?: number | null
          updated_at?: string | null
          valor_comissao_consorcio?: number | null
          valor_comissao_holding?: number | null
          valor_organizacao?: number | null
          valor_variavel_final?: number | null
          variavel_total?: number | null
        }
        Update: {
          ajustes_json?: Json | null
          ano_mes?: string
          aprovado_em?: string | null
          aprovado_por?: string | null
          bonus_autorizado?: boolean | null
          bonus_extra?: number | null
          closer_id?: string
          comissao_consorcio?: number | null
          comissao_holding?: number | null
          created_at?: string | null
          dias_uteis_mes?: number | null
          fixo_valor?: number | null
          id?: string
          meta_comissao_consorcio?: number | null
          meta_comissao_holding?: number | null
          meta_organizacao?: number | null
          mult_comissao_consorcio?: number | null
          mult_comissao_holding?: number | null
          mult_organizacao?: number | null
          nfse_id?: string | null
          ote_total?: number | null
          pct_comissao_consorcio?: number | null
          pct_comissao_holding?: number | null
          pct_organizacao?: number | null
          score_organizacao?: number | null
          status?: string | null
          total_conta?: number | null
          updated_at?: string | null
          valor_comissao_consorcio?: number | null
          valor_comissao_holding?: number | null
          valor_organizacao?: number | null
          valor_variavel_final?: number | null
          variavel_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_closer_payout_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_cobranca_contatos: {
        Row: {
          canal: string
          card_id: string
          criado_em: string
          criado_nome: string
          criado_por: string
          data_promessa: string | null
          id: string
          installment_ids: string[]
          observacao: string | null
          proxima_acao_em: string | null
          resultado: string
          valor_prometido: number | null
        }
        ComputedFields: never
        Insert: {
          canal: string
          card_id: string
          criado_em?: string
          criado_nome?: string
          criado_por?: string
          data_promessa?: string | null
          id?: string
          installment_ids?: string[]
          observacao?: string | null
          proxima_acao_em?: string | null
          resultado: string
          valor_prometido?: number | null
        }
        Update: {
          canal?: string
          card_id?: string
          criado_em?: string
          criado_nome?: string
          criado_por?: string
          data_promessa?: string | null
          id?: string
          installment_ids?: string[]
          observacao?: string | null
          proxima_acao_em?: string | null
          resultado?: string
          valor_prometido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_cobranca_contatos_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_contatos_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_cobranca_etapa: {
        Row: {
          card_id: string
          etapa: string
          movido_em: string
          movido_por: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          etapa: string
          movido_em?: string
          movido_por: string
        }
        Update: {
          card_id?: string
          etapa?: string
          movido_em?: string
          movido_por?: string
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_cobranca_etapa_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_etapa_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_cobranca_etapa_hist: {
        Row: {
          card_id: string
          de: string | null
          em: string
          id: string
          motivo: string
          para: string
          por: string | null
        }
        ComputedFields: never
        Insert: {
          card_id: string
          de?: string | null
          em?: string
          id?: string
          motivo: string
          para: string
          por?: string | null
        }
        Update: {
          card_id?: string
          de?: string | null
          em?: string
          id?: string
          motivo?: string
          para?: string
          por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_cobranca_etapa_hist_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_etapa_hist_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_cobranca_negociacoes: {
        Row: {
          canal: string | null
          card_id: string
          conversa: string | null
          criado_em: string
          criado_nome: string
          criado_por: string
          data_restante: string | null
          houve_negociacao: boolean
          id: string
          installment_ids: string[]
          motivo_atraso: string | null
          parcelas_abertas: number | null
          parcelas_pagas: number | null
        }
        ComputedFields: never
        Insert: {
          canal?: string | null
          card_id: string
          conversa?: string | null
          criado_em?: string
          criado_nome?: string
          criado_por?: string
          data_restante?: string | null
          houve_negociacao: boolean
          id?: string
          installment_ids: string[]
          motivo_atraso?: string | null
          parcelas_abertas?: number | null
          parcelas_pagas?: number | null
        }
        Update: {
          canal?: string | null
          card_id?: string
          conversa?: string | null
          criado_em?: string
          criado_nome?: string
          criado_por?: string
          data_restante?: string | null
          houve_negociacao?: boolean
          id?: string
          installment_ids?: string[]
          motivo_atraso?: string | null
          parcelas_abertas?: number | null
          parcelas_pagas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_cobranca_negociacoes_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_negociacoes_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_cobranca_responsavel: {
        Row: {
          atribuido_em: string
          atribuido_por: string
          card_id: string
          responsavel_id: string
        }
        ComputedFields: never
        Insert: {
          atribuido_em?: string
          atribuido_por?: string
          card_id: string
          responsavel_id: string
        }
        Update: {
          atribuido_em?: string
          atribuido_por?: string
          card_id?: string
          responsavel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_cobranca_responsavel_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_responsavel_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_responsavel_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_responsavel_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      consorcio_consulta_loteria: {
        Row: {
          cotas_match: number
          cotas_zona_100: number
          cotas_zona_50: number
          created_at: string
          created_by: string | null
          grupo: string
          id: string
          numero_aplicado: string | null
          numero_base: string
          numero_loteria: string
          periodo: string
        }
        ComputedFields: never
        Insert: {
          cotas_match?: number
          cotas_zona_100?: number
          cotas_zona_50?: number
          created_at?: string
          created_by?: string | null
          grupo: string
          id?: string
          numero_aplicado?: string | null
          numero_base: string
          numero_loteria: string
          periodo: string
        }
        Update: {
          cotas_match?: number
          cotas_zona_100?: number
          cotas_zona_50?: number
          created_at?: string
          created_by?: string | null
          grupo?: string
          id?: string
          numero_aplicado?: string | null
          numero_base?: string
          numero_loteria?: string
          periodo?: string
        }
        Relationships: []
      }
      consorcio_cotas_fora_funil: {
        Row: {
          consortium_card_id: string
          created_at: string
          desfeito_em: string | null
          desfeito_por: string | null
          desfeito_por_nome: string | null
          id: string
          motivo: string
          reconhecido_por: string | null
          reconhecido_por_nome: string | null
        }
        ComputedFields: never
        Insert: {
          consortium_card_id: string
          created_at?: string
          desfeito_em?: string | null
          desfeito_por?: string | null
          desfeito_por_nome?: string | null
          id?: string
          motivo: string
          reconhecido_por?: string | null
          reconhecido_por_nome?: string | null
        }
        Update: {
          consortium_card_id?: string
          created_at?: string
          desfeito_em?: string | null
          desfeito_por?: string | null
          desfeito_por_nome?: string | null
          id?: string
          motivo?: string
          reconhecido_por?: string | null
          reconhecido_por_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_cotas_fora_funil_consortium_card_id_fkey"
            columns: ["consortium_card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_cotas_fora_funil_consortium_card_id_fkey"
            columns: ["consortium_card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_creditos: {
        Row: {
          ativo: boolean | null
          codigo_credito: string
          created_at: string | null
          id: string
          parcela_1a_12a_25_200: number | null
          parcela_1a_12a_25_220: number | null
          parcela_1a_12a_25_240: number | null
          parcela_1a_12a_50_200: number | null
          parcela_1a_12a_50_220: number | null
          parcela_1a_12a_50_240: number | null
          parcela_1a_12a_conv_200: number | null
          parcela_1a_12a_conv_220: number | null
          parcela_1a_12a_conv_240: number | null
          parcela_demais_25_200: number | null
          parcela_demais_25_220: number | null
          parcela_demais_25_240: number | null
          parcela_demais_50_200: number | null
          parcela_demais_50_220: number | null
          parcela_demais_50_240: number | null
          parcela_demais_conv_200: number | null
          parcela_demais_conv_220: number | null
          parcela_demais_conv_240: number | null
          produto_id: string | null
          valor_credito: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo_credito: string
          created_at?: string | null
          id?: string
          parcela_1a_12a_25_200?: number | null
          parcela_1a_12a_25_220?: number | null
          parcela_1a_12a_25_240?: number | null
          parcela_1a_12a_50_200?: number | null
          parcela_1a_12a_50_220?: number | null
          parcela_1a_12a_50_240?: number | null
          parcela_1a_12a_conv_200?: number | null
          parcela_1a_12a_conv_220?: number | null
          parcela_1a_12a_conv_240?: number | null
          parcela_demais_25_200?: number | null
          parcela_demais_25_220?: number | null
          parcela_demais_25_240?: number | null
          parcela_demais_50_200?: number | null
          parcela_demais_50_220?: number | null
          parcela_demais_50_240?: number | null
          parcela_demais_conv_200?: number | null
          parcela_demais_conv_220?: number | null
          parcela_demais_conv_240?: number | null
          produto_id?: string | null
          valor_credito: number
        }
        Update: {
          ativo?: boolean | null
          codigo_credito?: string
          created_at?: string | null
          id?: string
          parcela_1a_12a_25_200?: number | null
          parcela_1a_12a_25_220?: number | null
          parcela_1a_12a_25_240?: number | null
          parcela_1a_12a_50_200?: number | null
          parcela_1a_12a_50_220?: number | null
          parcela_1a_12a_50_240?: number | null
          parcela_1a_12a_conv_200?: number | null
          parcela_1a_12a_conv_220?: number | null
          parcela_1a_12a_conv_240?: number | null
          parcela_demais_25_200?: number | null
          parcela_demais_25_220?: number | null
          parcela_demais_25_240?: number | null
          parcela_demais_50_200?: number | null
          parcela_demais_50_220?: number | null
          parcela_demais_50_240?: number | null
          parcela_demais_conv_200?: number | null
          parcela_demais_conv_220?: number | null
          parcela_demais_conv_240?: number | null
          produto_id?: string | null
          valor_credito?: number
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_creditos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "consorcio_produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_faixas_recomendacao: {
        Row: {
          created_at: string
          distancia_max: number | null
          distancia_min: number
          id: string
          ordem: number
          percentual_lance: number | null
          tipo_produto: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distancia_max?: number | null
          distancia_min?: number
          id?: string
          ordem?: number
          percentual_lance?: number | null
          tipo_produto: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          distancia_max?: number | null
          distancia_min?: number
          id?: string
          ordem?: number
          percentual_lance?: number | null
          tipo_produto?: string
          updated_at?: string
        }
        Relationships: []
      }
      consorcio_funil_reversoes: {
        Row: {
          consortium_card_id: string | null
          created_at: string
          de_etapa: number
          entidade: string
          entidade_id: string
          id: string
          motivo: string
          para_etapa: number
          revertido_por: string | null
          revertido_por_nome: string | null
        }
        ComputedFields: never
        Insert: {
          consortium_card_id?: string | null
          created_at?: string
          de_etapa: number
          entidade: string
          entidade_id: string
          id?: string
          motivo: string
          para_etapa: number
          revertido_por?: string | null
          revertido_por_nome?: string | null
        }
        Update: {
          consortium_card_id?: string | null
          created_at?: string
          de_etapa?: number
          entidade?: string
          entidade_id?: string
          id?: string
          motivo?: string
          para_etapa?: number
          revertido_por?: string | null
          revertido_por_nome?: string | null
        }
        Relationships: []
      }
      consorcio_grupo_saude: {
        Row: {
          aplic_financeiras: number | null
          ativos: number | null
          atualizado_em: string
          bens_distribuidos: number | null
          bens_entregues: number | null
          bens_nao_distribuidos: number | null
          contemplados: number | null
          created_at: string
          desistentes_excluidos: number | null
          disponibilidades_total: number | null
          fonte: string | null
          grupo: string
          nao_contemplados: number | null
          observacao: string | null
          proxima_parcela_valor: number | null
          proxima_parcela_vencimento: string | null
          quitados: number | null
          referencia_mes: string | null
          valor_bens_a_entregar: number | null
        }
        ComputedFields: never
        Insert: {
          aplic_financeiras?: number | null
          ativos?: number | null
          atualizado_em?: string
          bens_distribuidos?: number | null
          bens_entregues?: number | null
          bens_nao_distribuidos?: number | null
          contemplados?: number | null
          created_at?: string
          desistentes_excluidos?: number | null
          disponibilidades_total?: number | null
          fonte?: string | null
          grupo: string
          nao_contemplados?: number | null
          observacao?: string | null
          proxima_parcela_valor?: number | null
          proxima_parcela_vencimento?: string | null
          quitados?: number | null
          referencia_mes?: string | null
          valor_bens_a_entregar?: number | null
        }
        Update: {
          aplic_financeiras?: number | null
          ativos?: number | null
          atualizado_em?: string
          bens_distribuidos?: number | null
          bens_entregues?: number | null
          bens_nao_distribuidos?: number | null
          contemplados?: number | null
          created_at?: string
          desistentes_excluidos?: number | null
          disponibilidades_total?: number | null
          fonte?: string | null
          grupo?: string
          nao_contemplados?: number | null
          observacao?: string | null
          proxima_parcela_valor?: number | null
          proxima_parcela_vencimento?: string | null
          quitados?: number | null
          referencia_mes?: string | null
          valor_bens_a_entregar?: number | null
        }
        Relationships: []
      }
      consorcio_grupos_config: {
        Row: {
          created_at: string
          grupo: string
          observacao: string | null
          updated_at: string
          vagas_padrao: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grupo: string
          observacao?: string | null
          updated_at?: string
          vagas_padrao?: number
        }
        Update: {
          created_at?: string
          grupo?: string
          observacao?: string | null
          updated_at?: string
          vagas_padrao?: number
        }
        Relationships: []
      }
      consorcio_harvey_envios: {
        Row: {
          card_id: string
          created_at: string
          enviado_por: string | null
          erro: string | null
          http_status: number | null
          id: string
          mes_referencia: string
          payload: Json | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          enviado_por?: string | null
          erro?: string | null
          http_status?: number | null
          id?: string
          mes_referencia: string
          payload?: Json | null
          status?: string
          updated_at?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          enviado_por?: string | null
          erro?: string | null
          http_status?: number | null
          id?: string
          mes_referencia?: string
          payload?: Json | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_harvey_envios_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_harvey_envios_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_indicacao_parcelas: {
        Row: {
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          id: string
          indicacao_id: string
          numero_parcela: number
          observacao: string | null
          status: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          id?: string
          indicacao_id: string
          numero_parcela: number
          observacao?: string | null
          status?: string
          updated_at?: string
          valor: number
        }
        Update: {
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          id?: string
          indicacao_id?: string
          numero_parcela?: number
          observacao?: string | null
          status?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_indicacao_parcelas_indicacao_id_fkey"
            columns: ["indicacao_id"]
            isOneToOne: false
            referencedRelation: "consorcio_indicacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_indicacoes: {
        Row: {
          card_id: string
          created_at: string
          created_by: string | null
          id: string
          indicador_id: string
          num_parcelas: number
          observacoes: string | null
          percentual: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          indicador_id: string
          num_parcelas?: number
          observacoes?: string | null
          percentual?: number
          updated_at?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          indicador_id?: string
          num_parcelas?: number
          observacoes?: string | null
          percentual?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_indicacoes_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_indicacoes_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_indicacoes_indicador_id_fkey"
            columns: ["indicador_id"]
            isOneToOne: false
            referencedRelation: "consorcio_indicadores"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_indicadores: {
        Row: {
          card_id: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          nome: string
          observacoes: string | null
          pix: string | null
          telefone: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          pix?: string | null
          telefone?: string | null
          tipo?: string
          updated_at?: string
        }
        Update: {
          card_id?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          pix?: string | null
          telefone?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_indicadores_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_indicadores_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_lance_history: {
        Row: {
          card_id: string
          chance_classificacao: string
          created_at: string
          created_by: string | null
          id: string
          observacao: string | null
          percentual_lance: number
          posicao_estimada: number | null
          salvo: boolean
          tipo_lance: string | null
          valor_lance: number
        }
        ComputedFields: never
        Insert: {
          card_id: string
          chance_classificacao?: string
          created_at?: string
          created_by?: string | null
          id?: string
          observacao?: string | null
          percentual_lance: number
          posicao_estimada?: number | null
          salvo?: boolean
          tipo_lance?: string | null
          valor_lance: number
        }
        Update: {
          card_id?: string
          chance_classificacao?: string
          created_at?: string
          created_by?: string | null
          id?: string
          observacao?: string | null
          percentual_lance?: number
          posicao_estimada?: number | null
          salvo?: boolean
          tipo_lance?: string | null
          valor_lance?: number
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_lance_history_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_lance_history_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_match_uploads: {
        Row: {
          created_at: string
          file_name: string
          id: string
          row_count: number
          rows: NonNullable<Json>
          uploaded_by: string | null
          uploaded_by_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          row_count?: number
          rows?: NonNullable<Json>
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          row_count?: number
          rows?: NonNullable<Json>
          uploaded_by?: string | null
          uploaded_by_name?: string | null
        }
        Relationships: []
      }
      consorcio_objetivo_options: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          label: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          label: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          label?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      consorcio_origem_options: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          label: string
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      consorcio_pending_registrations: {
        Row: {
          aceite_date: string | null
          boas_vindas_email_enviado_em: string | null
          boas_vindas_enviado_em: string | null
          boas_vindas_whatsapp_enviado_em: string | null
          cadastrada_at: string | null
          cadastrada_by: string | null
          categoria: string | null
          cnpj: string | null
          condicao_pagamento: string | null
          consortium_card_id: string | null
          cota: string | null
          cota_aberta_at: string | null
          cota_aberta_by: string | null
          cpf: string | null
          cpf_conjuge: string | null
          created_at: string
          created_by: string | null
          credito_id: string | null
          data_contratacao: string | null
          data_fundacao: string | null
          deal_id: string | null
          deal_vinculo_ajustado_em: string | null
          deal_vinculo_ajustado_por: string | null
          deal_vinculo_anterior: string | null
          declinada_at: string | null
          declinada_by: string | null
          dia_vencimento: number | null
          e_transferencia: boolean | null
          email: string | null
          email_comercial: string | null
          empresa_paga_parcelas: string | null
          endereco_cep: string | null
          endereco_comercial: string | null
          endereco_comercial_cep: string | null
          endereco_completo: string | null
          faturamento_mensal: number | null
          grupo: string | null
          id: string
          inclui_seguro: boolean | null
          inicio_segunda_parcela: string | null
          inscricao_estadual: string | null
          motivo_declinio: string | null
          natureza_juridica: string | null
          nome_completo: string | null
          num_funcionarios: number | null
          objetivo: string | null
          observacoes: string | null
          origem: string | null
          origem_detalhe: string | null
          parcela_1a_12a: number | null
          parcela_demais: number | null
          parcela_inicial_paga_em: string | null
          parcela_inicial_paga_por: string | null
          parcelas_mcf_numeros: number[] | null
          parcelas_pagas_empresa: number | null
          patrimonio: number | null
          pix: string | null
          prazo_meses: number | null
          produto_codigo: string | null
          profissao: string | null
          proposal_id: string | null
          razao_social: string | null
          renda: number | null
          rg: string | null
          socios: Json | null
          status: string
          telefone: string | null
          telefone_comercial: string | null
          tipo_contrato: string | null
          tipo_pessoa: string
          tipo_produto: string | null
          transferido_de: string | null
          updated_at: string
          valor_comissao: number | null
          valor_credito: number | null
          vendedor_id: string | null
          vendedor_name: string | null
          vendedor_name_cota: string | null
          vinculada_at: string | null
          vinculada_by: string | null
          webhook_carta_cadastrada_enviado_em: string | null
        }
        ComputedFields: never
        Insert: {
          aceite_date?: string | null
          boas_vindas_email_enviado_em?: string | null
          boas_vindas_enviado_em?: string | null
          boas_vindas_whatsapp_enviado_em?: string | null
          cadastrada_at?: string | null
          cadastrada_by?: string | null
          categoria?: string | null
          cnpj?: string | null
          condicao_pagamento?: string | null
          consortium_card_id?: string | null
          cota?: string | null
          cota_aberta_at?: string | null
          cota_aberta_by?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string
          created_by?: string | null
          credito_id?: string | null
          data_contratacao?: string | null
          data_fundacao?: string | null
          deal_id?: string | null
          deal_vinculo_ajustado_em?: string | null
          deal_vinculo_ajustado_por?: string | null
          deal_vinculo_anterior?: string | null
          declinada_at?: string | null
          declinada_by?: string | null
          dia_vencimento?: number | null
          e_transferencia?: boolean | null
          email?: string | null
          email_comercial?: string | null
          empresa_paga_parcelas?: string | null
          endereco_cep?: string | null
          endereco_comercial?: string | null
          endereco_comercial_cep?: string | null
          endereco_completo?: string | null
          faturamento_mensal?: number | null
          grupo?: string | null
          id?: string
          inclui_seguro?: boolean | null
          inicio_segunda_parcela?: string | null
          inscricao_estadual?: string | null
          motivo_declinio?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          num_funcionarios?: number | null
          objetivo?: string | null
          observacoes?: string | null
          origem?: string | null
          origem_detalhe?: string | null
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcela_inicial_paga_em?: string | null
          parcela_inicial_paga_por?: string | null
          parcelas_mcf_numeros?: number[] | null
          parcelas_pagas_empresa?: number | null
          patrimonio?: number | null
          pix?: string | null
          prazo_meses?: number | null
          produto_codigo?: string | null
          profissao?: string | null
          proposal_id?: string | null
          razao_social?: string | null
          renda?: number | null
          rg?: string | null
          socios?: Json | null
          status?: string
          telefone?: string | null
          telefone_comercial?: string | null
          tipo_contrato?: string | null
          tipo_pessoa: string
          tipo_produto?: string | null
          transferido_de?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_credito?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
          vendedor_name_cota?: string | null
          vinculada_at?: string | null
          vinculada_by?: string | null
          webhook_carta_cadastrada_enviado_em?: string | null
        }
        Update: {
          aceite_date?: string | null
          boas_vindas_email_enviado_em?: string | null
          boas_vindas_enviado_em?: string | null
          boas_vindas_whatsapp_enviado_em?: string | null
          cadastrada_at?: string | null
          cadastrada_by?: string | null
          categoria?: string | null
          cnpj?: string | null
          condicao_pagamento?: string | null
          consortium_card_id?: string | null
          cota?: string | null
          cota_aberta_at?: string | null
          cota_aberta_by?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string
          created_by?: string | null
          credito_id?: string | null
          data_contratacao?: string | null
          data_fundacao?: string | null
          deal_id?: string | null
          deal_vinculo_ajustado_em?: string | null
          deal_vinculo_ajustado_por?: string | null
          deal_vinculo_anterior?: string | null
          declinada_at?: string | null
          declinada_by?: string | null
          dia_vencimento?: number | null
          e_transferencia?: boolean | null
          email?: string | null
          email_comercial?: string | null
          empresa_paga_parcelas?: string | null
          endereco_cep?: string | null
          endereco_comercial?: string | null
          endereco_comercial_cep?: string | null
          endereco_completo?: string | null
          faturamento_mensal?: number | null
          grupo?: string | null
          id?: string
          inclui_seguro?: boolean | null
          inicio_segunda_parcela?: string | null
          inscricao_estadual?: string | null
          motivo_declinio?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          num_funcionarios?: number | null
          objetivo?: string | null
          observacoes?: string | null
          origem?: string | null
          origem_detalhe?: string | null
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcela_inicial_paga_em?: string | null
          parcela_inicial_paga_por?: string | null
          parcelas_mcf_numeros?: number[] | null
          parcelas_pagas_empresa?: number | null
          patrimonio?: number | null
          pix?: string | null
          prazo_meses?: number | null
          produto_codigo?: string | null
          profissao?: string | null
          proposal_id?: string | null
          razao_social?: string | null
          renda?: number | null
          rg?: string | null
          socios?: Json | null
          status?: string
          telefone?: string | null
          telefone_comercial?: string | null
          tipo_contrato?: string | null
          tipo_pessoa?: string
          tipo_produto?: string | null
          transferido_de?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_credito?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
          vendedor_name_cota?: string | null
          vinculada_at?: string | null
          vinculada_by?: string | null
          webhook_carta_cadastrada_enviado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_pending_registrations_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "consorcio_creditos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_pending_registrations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_pending_registrations_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "consorcio_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_planos_faltando_ignorados: {
        Row: {
          combinacao_key: string
          created_at: string
          id: string
          ignorado_por: string | null
        }
        ComputedFields: never
        Insert: {
          combinacao_key: string
          created_at?: string
          id?: string
          ignorado_por?: string | null
        }
        Update: {
          combinacao_key?: string
          created_at?: string
          id?: string
          ignorado_por?: string | null
        }
        Relationships: []
      }
      consorcio_produto_adquirido_options: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          label: string
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      consorcio_produtos: {
        Row: {
          ativo: boolean | null
          codigo: string
          comissao_base: string
          comissao_schedule: Json | null
          created_at: string | null
          created_by: string | null
          descricao: string | null
          faixa_credito_max: number
          faixa_credito_min: number
          fundo_reserva: number | null
          grupo_padrao: string | null
          id: string
          nome: string
          objetivo_option_id: string | null
          prazo_maximo_venda: number | null
          prazos_disponiveis: number[]
          seguro_vida_percentual: number | null
          taxa_adm_200: number | null
          taxa_adm_220: number | null
          taxa_adm_240: number | null
          taxa_antecipada_percentual: number
          taxa_antecipada_tipo: string
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo: string
          comissao_base?: string
          comissao_schedule?: Json | null
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          faixa_credito_max: number
          faixa_credito_min: number
          fundo_reserva?: number | null
          grupo_padrao?: string | null
          id?: string
          nome: string
          objetivo_option_id?: string | null
          prazo_maximo_venda?: number | null
          prazos_disponiveis: number[]
          seguro_vida_percentual?: number | null
          taxa_adm_200?: number | null
          taxa_adm_220?: number | null
          taxa_adm_240?: number | null
          taxa_antecipada_percentual: number
          taxa_antecipada_tipo: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string
          comissao_base?: string
          comissao_schedule?: Json | null
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          faixa_credito_max?: number
          faixa_credito_min?: number
          fundo_reserva?: number | null
          grupo_padrao?: string | null
          id?: string
          nome?: string
          objetivo_option_id?: string | null
          prazo_maximo_venda?: number | null
          prazos_disponiveis?: number[]
          seguro_vida_percentual?: number | null
          taxa_adm_200?: number | null
          taxa_adm_220?: number | null
          taxa_adm_240?: number | null
          taxa_antecipada_percentual?: number
          taxa_antecipada_tipo?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_produtos_objetivo_option_id_fkey"
            columns: ["objetivo_option_id"]
            isOneToOne: false
            referencedRelation: "consorcio_objetivo_options"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_proposal_cartas: {
        Row: {
          categoria: string | null
          condicao_pagamento: string | null
          consortium_card_id: string | null
          created_at: string
          created_by: string | null
          declinada_at: string | null
          declinada_by: string | null
          id: string
          motivo_declinio: string | null
          objetivo: string | null
          ordem: number
          parcela_1a_12a: number | null
          parcela_demais: number | null
          parcelas_mcf: number[] | null
          pending_registration_id: string | null
          prazo_meses: number
          proposal_id: string
          tipo_produto: string
          valor_credito: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          condicao_pagamento?: string | null
          consortium_card_id?: string | null
          created_at?: string
          created_by?: string | null
          declinada_at?: string | null
          declinada_by?: string | null
          id?: string
          motivo_declinio?: string | null
          objetivo?: string | null
          ordem?: number
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcelas_mcf?: number[] | null
          pending_registration_id?: string | null
          prazo_meses: number
          proposal_id: string
          tipo_produto: string
          valor_credito: number
        }
        Update: {
          categoria?: string | null
          condicao_pagamento?: string | null
          consortium_card_id?: string | null
          created_at?: string
          created_by?: string | null
          declinada_at?: string | null
          declinada_by?: string | null
          id?: string
          motivo_declinio?: string | null
          objetivo?: string | null
          ordem?: number
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcelas_mcf?: number[] | null
          pending_registration_id?: string | null
          prazo_meses?: number
          proposal_id?: string
          tipo_produto?: string
          valor_credito?: number
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_proposal_cartas_consortium_card_id_fkey"
            columns: ["consortium_card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_proposal_cartas_consortium_card_id_fkey"
            columns: ["consortium_card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_proposal_cartas_pending_registration_id_fkey"
            columns: ["pending_registration_id"]
            isOneToOne: false
            referencedRelation: "consorcio_pending_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_proposal_cartas_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "consorcio_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_proposal_edit_log: {
        Row: {
          alteracoes: NonNullable<Json>
          created_at: string
          deal_id: string | null
          edited_by: string | null
          edited_by_nome: string | null
          id: string
          proposal_id: string
        }
        ComputedFields: never
        Insert: {
          alteracoes?: NonNullable<Json>
          created_at?: string
          deal_id?: string | null
          edited_by?: string | null
          edited_by_nome?: string | null
          id?: string
          proposal_id: string
        }
        Update: {
          alteracoes?: NonNullable<Json>
          created_at?: string
          deal_id?: string | null
          edited_by?: string | null
          edited_by_nome?: string | null
          id?: string
          proposal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_proposal_edit_log_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "consorcio_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_proposals: {
        Row: {
          aceite_at: string | null
          aceite_by: string | null
          aceite_date: string | null
          aguardando_retorno: boolean
          aguardando_retorno_until: string | null
          carta_excluida: boolean
          carta_excluida_em: string | null
          carta_excluida_motivo: string | null
          carta_excluida_por: string | null
          carta_excluida_por_nome: string | null
          consortium_card_id: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          deletion_had_pending_registration: boolean | null
          deletion_reason: string | null
          id: string
          motivo_recusa: string | null
          origem_attendee_id: string | null
          origem_lead: string | null
          prazo_meses: number | null
          proposal_date: string | null
          proposal_details: string | null
          qtd_cartas: number
          recusada_at: string | null
          recusada_by: string | null
          status: string | null
          tipo_produto: string | null
          updated_at: string | null
          valor_credito: number | null
        }
        ComputedFields: never
        Insert: {
          aceite_at?: string | null
          aceite_by?: string | null
          aceite_date?: string | null
          aguardando_retorno?: boolean
          aguardando_retorno_until?: string | null
          carta_excluida?: boolean
          carta_excluida_em?: string | null
          carta_excluida_motivo?: string | null
          carta_excluida_por?: string | null
          carta_excluida_por_nome?: string | null
          consortium_card_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_had_pending_registration?: boolean | null
          deletion_reason?: string | null
          id?: string
          motivo_recusa?: string | null
          origem_attendee_id?: string | null
          origem_lead?: string | null
          prazo_meses?: number | null
          proposal_date?: string | null
          proposal_details?: string | null
          qtd_cartas?: number
          recusada_at?: string | null
          recusada_by?: string | null
          status?: string | null
          tipo_produto?: string | null
          updated_at?: string | null
          valor_credito?: number | null
        }
        Update: {
          aceite_at?: string | null
          aceite_by?: string | null
          aceite_date?: string | null
          aguardando_retorno?: boolean
          aguardando_retorno_until?: string | null
          carta_excluida?: boolean
          carta_excluida_em?: string | null
          carta_excluida_motivo?: string | null
          carta_excluida_por?: string | null
          carta_excluida_por_nome?: string | null
          consortium_card_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_had_pending_registration?: boolean | null
          deletion_reason?: string | null
          id?: string
          motivo_recusa?: string | null
          origem_attendee_id?: string | null
          origem_lead?: string | null
          prazo_meses?: number | null
          proposal_date?: string | null
          proposal_details?: string | null
          qtd_cartas?: number
          recusada_at?: string | null
          recusada_by?: string | null
          status?: string | null
          tipo_produto?: string | null
          updated_at?: string | null
          valor_credito?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_proposals_consortium_card_id_fkey"
            columns: ["consortium_card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_proposals_consortium_card_id_fkey"
            columns: ["consortium_card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_proposals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_proposals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "consorcio_proposals_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_proposals_origem_attendee_id_fkey"
            columns: ["origem_attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_proposals_deleted_log: {
        Row: {
          closer_email: string | null
          closer_name: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          deal_id: string | null
          deleted_by: string | null
          deleted_by_email: string | null
          deleted_by_name: string | null
          deletion_reason: string
          had_pending_registration: boolean
          id: string
          original_proposal_id: string
          pending_registration_snapshot: Json | null
          prazo_meses: number | null
          proposal_created_at: string | null
          proposal_details: string | null
          status: string | null
          tipo_produto: string | null
          valor_credito: number | null
        }
        ComputedFields: never
        Insert: {
          closer_email?: string | null
          closer_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          deleted_by?: string | null
          deleted_by_email?: string | null
          deleted_by_name?: string | null
          deletion_reason: string
          had_pending_registration?: boolean
          id?: string
          original_proposal_id: string
          pending_registration_snapshot?: Json | null
          prazo_meses?: number | null
          proposal_created_at?: string | null
          proposal_details?: string | null
          status?: string | null
          tipo_produto?: string | null
          valor_credito?: number | null
        }
        Update: {
          closer_email?: string | null
          closer_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          deleted_by?: string | null
          deleted_by_email?: string | null
          deleted_by_name?: string | null
          deletion_reason?: string
          had_pending_registration?: boolean
          id?: string
          original_proposal_id?: string
          pending_registration_snapshot?: Json | null
          prazo_meses?: number | null
          proposal_created_at?: string | null
          proposal_details?: string | null
          status?: string | null
          tipo_produto?: string | null
          valor_credito?: number | null
        }
        Relationships: []
      }
      consorcio_sorteio_history: {
        Row: {
          card_id: string
          contemplado: boolean
          created_at: string
          created_by: string | null
          data_assembleia: string
          distancia: number
          id: string
          numero_sorteado: string
          observacao: string | null
        }
        ComputedFields: never
        Insert: {
          card_id: string
          contemplado?: boolean
          created_at?: string
          created_by?: string | null
          data_assembleia: string
          distancia?: number
          id?: string
          numero_sorteado: string
          observacao?: string | null
        }
        Update: {
          card_id?: string
          contemplado?: boolean
          created_at?: string
          created_by?: string | null
          data_assembleia?: string
          distancia?: number
          id?: string
          numero_sorteado?: string
          observacao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_sorteio_history_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_sorteio_history_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_termo_modelos: {
        Row: {
          ativo: boolean
          conteudo: string
          created_at: string
          created_by: string | null
          id: string
          nome: string
          tipo: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo: string
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
          tipo?: string
          updated_at?: string
          versao?: number
        }
        Update: {
          ativo?: boolean
          conteudo?: string
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
          versao?: number
        }
        Relationships: []
      }
      consorcio_termos: {
        Row: {
          access_token: string
          assinado_em: string | null
          assinante_cpf: string | null
          assinante_ip: string | null
          assinante_nome: string | null
          assinante_user_agent: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          card_id: string | null
          conteudo_hash: string
          conteudo_renderizado: string
          created_at: string
          created_by: string | null
          dados_snapshot: NonNullable<Json>
          deal_id: string | null
          expires_at: string
          id: string
          modelo_id: string | null
          modelo_versao: number | null
          pending_registration_id: string | null
          proposal_id: string | null
          status: string
          tipo: string
          visualizado_em: string | null
          visualizado_ip: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          assinado_em?: string | null
          assinante_cpf?: string | null
          assinante_ip?: string | null
          assinante_nome?: string | null
          assinante_user_agent?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          card_id?: string | null
          conteudo_hash: string
          conteudo_renderizado: string
          created_at?: string
          created_by?: string | null
          dados_snapshot: NonNullable<Json>
          deal_id?: string | null
          expires_at?: string
          id?: string
          modelo_id?: string | null
          modelo_versao?: number | null
          pending_registration_id?: string | null
          proposal_id?: string | null
          status?: string
          tipo?: string
          visualizado_em?: string | null
          visualizado_ip?: string | null
        }
        Update: {
          access_token?: string
          assinado_em?: string | null
          assinante_cpf?: string | null
          assinante_ip?: string | null
          assinante_nome?: string | null
          assinante_user_agent?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          card_id?: string | null
          conteudo_hash?: string
          conteudo_renderizado?: string
          created_at?: string
          created_by?: string | null
          dados_snapshot?: NonNullable<Json>
          deal_id?: string | null
          expires_at?: string
          id?: string
          modelo_id?: string | null
          modelo_versao?: number | null
          pending_registration_id?: string | null
          proposal_id?: string | null
          status?: string
          tipo?: string
          visualizado_em?: string | null
          visualizado_ip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_termos_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consorcio_termos_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_termos_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "consorcio_termo_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_termos_pending_registration_id_fkey"
            columns: ["pending_registration_id"]
            isOneToOne: false
            referencedRelation: "consorcio_pending_registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_tipo_produto_options: {
        Row: {
          color: string | null
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          label: string
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label: string
          name: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      consorcio_venda_holding: {
        Row: {
          ano_mes: string
          closer_id: string
          created_at: string | null
          created_by: string | null
          data_venda: string | null
          descricao: string | null
          id: string
          valor_comissao: number
          valor_venda: number
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          closer_id: string
          created_at?: string | null
          created_by?: string | null
          data_venda?: string | null
          descricao?: string | null
          id?: string
          valor_comissao: number
          valor_venda: number
        }
        Update: {
          ano_mes?: string
          closer_id?: string
          created_at?: string | null
          created_by?: string | null
          data_venda?: string | null
          descricao?: string | null
          id?: string
          valor_comissao?: number
          valor_venda?: number
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_venda_holding_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_venda_webhook_queue: {
        Row: {
          created_at: string
          id: string
          payload: Json | null
          sent_at: string | null
          status: string
          tentativas: number
          ultimo_erro: string | null
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          payload?: Json | null
          sent_at?: string | null
          status?: string
          tentativas?: number
          ultimo_erro?: string | null
          venda_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: Json | null
          sent_at?: string | null
          status?: string
          tentativas?: number
          ultimo_erro?: string | null
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consorcio_venda_webhook_queue_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: true
            referencedRelation: "consorcio_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      consorcio_vendedor_options: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      consortium_card_activity_log: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          after_value: Json | null
          before_value: Json | null
          boleto_id: string | null
          card_id: string | null
          created_at: string
          description: string
          document_id: string | null
          event_category: Database["public"]["Enums"]["card_activity_category"]
          event_type: Database["public"]["Enums"]["card_activity_event"]
          id: string
          installment_id: string | null
          metadata: NonNullable<Json>
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          after_value?: Json | null
          before_value?: Json | null
          boleto_id?: string | null
          card_id?: string | null
          created_at?: string
          description: string
          document_id?: string | null
          event_category: Database["public"]["Enums"]["card_activity_category"]
          event_type: Database["public"]["Enums"]["card_activity_event"]
          id?: string
          installment_id?: string | null
          metadata?: NonNullable<Json>
          subscription_id?: string | null
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          after_value?: Json | null
          before_value?: Json | null
          boleto_id?: string | null
          card_id?: string | null
          created_at?: string
          description?: string
          document_id?: string | null
          event_category?: Database["public"]["Enums"]["card_activity_category"]
          event_type?: Database["public"]["Enums"]["card_activity_event"]
          id?: string
          installment_id?: string | null
          metadata?: NonNullable<Json>
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_card_activity_log_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consortium_card_activity_log_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_cards: {
        Row: {
          categoria: string
          cnpj: string | null
          condicao_pagamento: string | null
          contrato_embracon: string | null
          cota: string | null
          cpf: string | null
          cpf_conjuge: string | null
          created_at: string
          data_contemplacao: string | null
          data_contratacao: string | null
          data_decisao_pos_contemplacao: string | null
          data_fundacao: string | null
          data_nascimento: string | null
          data_reserva: string | null
          dia_vencimento: number | null
          e_transferencia: boolean | null
          email: string | null
          email_comercial: string | null
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_cidade: string | null
          endereco_comercial_bairro: string | null
          endereco_comercial_cep: string | null
          endereco_comercial_cidade: string | null
          endereco_comercial_complemento: string | null
          endereco_comercial_estado: string | null
          endereco_comercial_numero: string | null
          endereco_comercial_rua: string | null
          endereco_complemento: string | null
          endereco_estado: string | null
          endereco_numero: string | null
          endereco_rua: string | null
          estado_civil: string | null
          faturamento_mensal: number | null
          grupo: string | null
          id: string
          inclui_seguro_vida: boolean | null
          inscricao_estadual: string | null
          motivo_contemplacao: string | null
          natureza_juridica: string | null
          nome_completo: string | null
          num_funcionarios: number | null
          numero_contemplacao: string | null
          objetivo: string | null
          observacoes: string | null
          origem: string
          origem_detalhe: string | null
          parcela_1a_12a: number | null
          parcela_demais: number | null
          parcelas_mcf_numeros: number[] | null
          parcelas_pagas_empresa: number
          patrimonio: number | null
          percentual_lance: number | null
          pix: string | null
          pos_contemplacao_decisao:
            | Database["public"]["Enums"]["pos_contemplacao_decisao"]
            | null
          prazo_meses: number
          produto_embracon: string | null
          profissao: string | null
          razao_social: string | null
          renda: number | null
          revertida_em: string | null
          revertida_motivo: string | null
          revertida_por: string | null
          rg: string | null
          status: string
          telefone: string | null
          telefone_comercial: string | null
          tipo_contrato: string
          tipo_pessoa: string
          tipo_produto: string
          tipo_registro: string
          tipo_servidor: string | null
          transferido_de: string | null
          updated_at: string
          valor_comissao: number | null
          valor_credito: number
          valor_lance: number | null
          vendedor_id: string | null
          vendedor_name: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          cnpj?: string | null
          condicao_pagamento?: string | null
          contrato_embracon?: string | null
          cota?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string
          data_contemplacao?: string | null
          data_contratacao?: string | null
          data_decisao_pos_contemplacao?: string | null
          data_fundacao?: string | null
          data_nascimento?: string | null
          data_reserva?: string | null
          dia_vencimento?: number | null
          e_transferencia?: boolean | null
          email?: string | null
          email_comercial?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_comercial_bairro?: string | null
          endereco_comercial_cep?: string | null
          endereco_comercial_cidade?: string | null
          endereco_comercial_complemento?: string | null
          endereco_comercial_estado?: string | null
          endereco_comercial_numero?: string | null
          endereco_comercial_rua?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          estado_civil?: string | null
          faturamento_mensal?: number | null
          grupo?: string | null
          id?: string
          inclui_seguro_vida?: boolean | null
          inscricao_estadual?: string | null
          motivo_contemplacao?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          num_funcionarios?: number | null
          numero_contemplacao?: string | null
          objetivo?: string | null
          observacoes?: string | null
          origem: string
          origem_detalhe?: string | null
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcelas_mcf_numeros?: number[] | null
          parcelas_pagas_empresa?: number
          patrimonio?: number | null
          percentual_lance?: number | null
          pix?: string | null
          pos_contemplacao_decisao?:
            | Database["public"]["Enums"]["pos_contemplacao_decisao"]
            | null
          prazo_meses: number
          produto_embracon?: string | null
          profissao?: string | null
          razao_social?: string | null
          renda?: number | null
          revertida_em?: string | null
          revertida_motivo?: string | null
          revertida_por?: string | null
          rg?: string | null
          status?: string
          telefone?: string | null
          telefone_comercial?: string | null
          tipo_contrato?: string
          tipo_pessoa: string
          tipo_produto: string
          tipo_registro?: string
          tipo_servidor?: string | null
          transferido_de?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_credito: number
          valor_lance?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
        }
        Update: {
          categoria?: string
          cnpj?: string | null
          condicao_pagamento?: string | null
          contrato_embracon?: string | null
          cota?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string
          data_contemplacao?: string | null
          data_contratacao?: string | null
          data_decisao_pos_contemplacao?: string | null
          data_fundacao?: string | null
          data_nascimento?: string | null
          data_reserva?: string | null
          dia_vencimento?: number | null
          e_transferencia?: boolean | null
          email?: string | null
          email_comercial?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_comercial_bairro?: string | null
          endereco_comercial_cep?: string | null
          endereco_comercial_cidade?: string | null
          endereco_comercial_complemento?: string | null
          endereco_comercial_estado?: string | null
          endereco_comercial_numero?: string | null
          endereco_comercial_rua?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          estado_civil?: string | null
          faturamento_mensal?: number | null
          grupo?: string | null
          id?: string
          inclui_seguro_vida?: boolean | null
          inscricao_estadual?: string | null
          motivo_contemplacao?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          num_funcionarios?: number | null
          numero_contemplacao?: string | null
          objetivo?: string | null
          observacoes?: string | null
          origem?: string
          origem_detalhe?: string | null
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcelas_mcf_numeros?: number[] | null
          parcelas_pagas_empresa?: number
          patrimonio?: number | null
          percentual_lance?: number | null
          pix?: string | null
          pos_contemplacao_decisao?:
            | Database["public"]["Enums"]["pos_contemplacao_decisao"]
            | null
          prazo_meses?: number
          produto_embracon?: string | null
          profissao?: string | null
          razao_social?: string | null
          renda?: number | null
          revertida_em?: string | null
          revertida_motivo?: string | null
          revertida_por?: string | null
          rg?: string | null
          status?: string
          telefone?: string | null
          telefone_comercial?: string | null
          tipo_contrato?: string
          tipo_pessoa?: string
          tipo_produto?: string
          tipo_registro?: string
          tipo_servidor?: string | null
          transferido_de?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_credito?: number
          valor_lance?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_cards_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "consorcio_vendedor_options"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_cards_bkp_cadastro_20261130: {
        Row: {
          categoria: string
          cnpj: string | null
          condicao_pagamento: string | null
          contrato_embracon: string | null
          cota: string | null
          cpf: string | null
          cpf_conjuge: string | null
          created_at: string
          data_contemplacao: string | null
          data_contratacao: string | null
          data_decisao_pos_contemplacao: string | null
          data_fundacao: string | null
          data_nascimento: string | null
          data_reserva: string | null
          dia_vencimento: number | null
          e_transferencia: boolean | null
          email: string | null
          email_comercial: string | null
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_cidade: string | null
          endereco_comercial_bairro: string | null
          endereco_comercial_cep: string | null
          endereco_comercial_cidade: string | null
          endereco_comercial_complemento: string | null
          endereco_comercial_estado: string | null
          endereco_comercial_numero: string | null
          endereco_comercial_rua: string | null
          endereco_complemento: string | null
          endereco_estado: string | null
          endereco_numero: string | null
          endereco_rua: string | null
          estado_civil: string | null
          faturamento_mensal: number | null
          grupo: string | null
          id: string
          inclui_seguro_vida: boolean | null
          inscricao_estadual: string | null
          motivo_contemplacao: string | null
          natureza_juridica: string | null
          nome_completo: string | null
          num_funcionarios: number | null
          numero_contemplacao: string | null
          objetivo: string | null
          observacoes: string | null
          origem: string
          origem_detalhe: string | null
          parcela_1a_12a: number | null
          parcela_demais: number | null
          parcelas_mcf_numeros: number[] | null
          parcelas_pagas_empresa: number
          patrimonio: number | null
          percentual_lance: number | null
          pix: string | null
          pos_contemplacao_decisao:
            | Database["public"]["Enums"]["pos_contemplacao_decisao"]
            | null
          prazo_meses: number
          produto_embracon: string | null
          profissao: string | null
          razao_social: string | null
          renda: number | null
          revertida_em: string | null
          revertida_motivo: string | null
          revertida_por: string | null
          rg: string | null
          status: string
          telefone: string | null
          telefone_comercial: string | null
          tipo_contrato: string
          tipo_pessoa: string
          tipo_produto: string
          tipo_registro: string
          tipo_servidor: string | null
          transferido_de: string | null
          updated_at: string
          valor_comissao: number | null
          valor_credito: number
          valor_lance: number | null
          vendedor_id: string | null
          vendedor_name: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          cnpj?: string | null
          condicao_pagamento?: string | null
          contrato_embracon?: string | null
          cota?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string
          data_contemplacao?: string | null
          data_contratacao?: string | null
          data_decisao_pos_contemplacao?: string | null
          data_fundacao?: string | null
          data_nascimento?: string | null
          data_reserva?: string | null
          dia_vencimento?: number | null
          e_transferencia?: boolean | null
          email?: string | null
          email_comercial?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_comercial_bairro?: string | null
          endereco_comercial_cep?: string | null
          endereco_comercial_cidade?: string | null
          endereco_comercial_complemento?: string | null
          endereco_comercial_estado?: string | null
          endereco_comercial_numero?: string | null
          endereco_comercial_rua?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          estado_civil?: string | null
          faturamento_mensal?: number | null
          grupo?: string | null
          id?: string
          inclui_seguro_vida?: boolean | null
          inscricao_estadual?: string | null
          motivo_contemplacao?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          num_funcionarios?: number | null
          numero_contemplacao?: string | null
          objetivo?: string | null
          observacoes?: string | null
          origem: string
          origem_detalhe?: string | null
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcelas_mcf_numeros?: number[] | null
          parcelas_pagas_empresa?: number
          patrimonio?: number | null
          percentual_lance?: number | null
          pix?: string | null
          pos_contemplacao_decisao?:
            | Database["public"]["Enums"]["pos_contemplacao_decisao"]
            | null
          prazo_meses: number
          produto_embracon?: string | null
          profissao?: string | null
          razao_social?: string | null
          renda?: number | null
          revertida_em?: string | null
          revertida_motivo?: string | null
          revertida_por?: string | null
          rg?: string | null
          status?: string
          telefone?: string | null
          telefone_comercial?: string | null
          tipo_contrato?: string
          tipo_pessoa: string
          tipo_produto: string
          tipo_registro?: string
          tipo_servidor?: string | null
          transferido_de?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_credito: number
          valor_lance?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
        }
        Update: {
          categoria?: string
          cnpj?: string | null
          condicao_pagamento?: string | null
          contrato_embracon?: string | null
          cota?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string
          data_contemplacao?: string | null
          data_contratacao?: string | null
          data_decisao_pos_contemplacao?: string | null
          data_fundacao?: string | null
          data_nascimento?: string | null
          data_reserva?: string | null
          dia_vencimento?: number | null
          e_transferencia?: boolean | null
          email?: string | null
          email_comercial?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_comercial_bairro?: string | null
          endereco_comercial_cep?: string | null
          endereco_comercial_cidade?: string | null
          endereco_comercial_complemento?: string | null
          endereco_comercial_estado?: string | null
          endereco_comercial_numero?: string | null
          endereco_comercial_rua?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          estado_civil?: string | null
          faturamento_mensal?: number | null
          grupo?: string | null
          id?: string
          inclui_seguro_vida?: boolean | null
          inscricao_estadual?: string | null
          motivo_contemplacao?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          num_funcionarios?: number | null
          numero_contemplacao?: string | null
          objetivo?: string | null
          observacoes?: string | null
          origem?: string
          origem_detalhe?: string | null
          parcela_1a_12a?: number | null
          parcela_demais?: number | null
          parcelas_mcf_numeros?: number[] | null
          parcelas_pagas_empresa?: number
          patrimonio?: number | null
          percentual_lance?: number | null
          pix?: string | null
          pos_contemplacao_decisao?:
            | Database["public"]["Enums"]["pos_contemplacao_decisao"]
            | null
          prazo_meses?: number
          produto_embracon?: string | null
          profissao?: string | null
          razao_social?: string | null
          renda?: number | null
          revertida_em?: string | null
          revertida_motivo?: string | null
          revertida_por?: string | null
          rg?: string | null
          status?: string
          telefone?: string | null
          telefone_comercial?: string | null
          tipo_contrato?: string
          tipo_pessoa?: string
          tipo_produto?: string
          tipo_registro?: string
          tipo_servidor?: string | null
          transferido_de?: string | null
          updated_at?: string
          valor_comissao?: number | null
          valor_credito?: number
          valor_lance?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
        }
        Relationships: []
      }
      consortium_documents: {
        Row: {
          card_id: string | null
          id: string
          nome_arquivo: string
          pending_registration_id: string | null
          storage_path: string | null
          storage_url: string | null
          tipo: string
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          id?: string
          nome_arquivo: string
          pending_registration_id?: string | null
          storage_path?: string | null
          storage_url?: string | null
          tipo: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          card_id?: string | null
          id?: string
          nome_arquivo?: string
          pending_registration_id?: string | null
          storage_path?: string | null
          storage_url?: string | null
          tipo?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_documents_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consortium_documents_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consortium_documents_pending_registration_id_fkey"
            columns: ["pending_registration_id"]
            isOneToOne: false
            referencedRelation: "consorcio_pending_registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_installments: {
        Row: {
          card_id: string
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          id: string
          numero_parcela: number
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string
          tipo: string
          updated_at: string
          valor_comissao: number
          valor_estimado: boolean | null
          valor_parcela: number
        }
        ComputedFields: never
        Insert: {
          card_id: string
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          id?: string
          numero_parcela: number
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string
          tipo: string
          updated_at?: string
          valor_comissao?: number
          valor_estimado?: boolean | null
          valor_parcela: number
        }
        Update: {
          card_id?: string
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          id?: string
          numero_parcela?: number
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          valor_comissao?: number
          valor_estimado?: boolean | null
          valor_parcela?: number
        }
        Relationships: [
          {
            foreignKeyName: "consortium_installments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consortium_installments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_installments_bkp_angelo_20261130: {
        Row: {
          card_id: string | null
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          id: string | null
          numero_parcela: number | null
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_comissao: number | null
          valor_estimado: boolean | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_bkp_baixa_newcon_20261130: {
        Row: {
          card_id: string | null
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          id: string | null
          numero_parcela: number | null
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_comissao: number | null
          valor_estimado: boolean | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_bkp_cadastro_20261130: {
        Row: {
          card_id: string
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          id: string
          numero_parcela: number
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string
          tipo: string
          updated_at: string
          valor_comissao: number
          valor_estimado: boolean | null
          valor_parcela: number
        }
        ComputedFields: never
        Insert: {
          card_id: string
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          id?: string
          numero_parcela: number
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string
          tipo: string
          updated_at?: string
          valor_comissao?: number
          valor_estimado?: boolean | null
          valor_parcela: number
        }
        Update: {
          card_id?: string
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          id?: string
          numero_parcela?: number
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          valor_comissao?: number
          valor_estimado?: boolean | null
          valor_parcela?: number
        }
        Relationships: []
      }
      consortium_installments_bkp_tipo_20261128: {
        Row: {
          card_id: string | null
          data_pagamento: string | null
          id: string
          numero_parcela: number | null
          status: string | null
          tipo: string | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          data_pagamento?: string | null
          id: string
          numero_parcela?: number | null
          status?: string | null
          tipo?: string | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          data_pagamento?: string | null
          id?: string
          numero_parcela?: number | null
          status?: string | null
          tipo?: string | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_bkp_tottoli_20261130: {
        Row: {
          card_id: string | null
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          id: string | null
          numero_parcela: number | null
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_comissao: number | null
          valor_estimado: boolean | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_bkp_valor_20261129: {
        Row: {
          card_id: string | null
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          id: string | null
          numero_parcela: number | null
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_comissao: number | null
          valor_estimado: boolean | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_bkp_valor_20261129b: {
        Row: {
          card_id: string | null
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          id: string | null
          numero_parcela: number | null
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_comissao: number | null
          valor_estimado: boolean | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_bkp_valor_dif_20261130: {
        Row: {
          card_id: string | null
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          id: string | null
          numero_parcela: number | null
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_comissao: number | null
          valor_estimado: boolean | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_bkp_valor_newcon_20261130: {
        Row: {
          card_id: string | null
          cobranca_status: string | null
          cobranca_status_updated_at: string | null
          cobranca_status_updated_by: string | null
          conferido_embracon_em: string | null
          conferido_embracon_ref: string | null
          created_at: string | null
          data_pagamento: string | null
          data_vencimento: string | null
          id: string | null
          numero_parcela: number | null
          observacao: string | null
          pagamento_confirmado_em: string | null
          pagamento_confirmado_por: string | null
          pagamento_fonte: string | null
          status: string | null
          tipo: string | null
          updated_at: string | null
          valor_comissao: number | null
          valor_estimado: boolean | null
          valor_parcela: number | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Update: {
          card_id?: string | null
          cobranca_status?: string | null
          cobranca_status_updated_at?: string | null
          cobranca_status_updated_by?: string | null
          conferido_embracon_em?: string | null
          conferido_embracon_ref?: string | null
          created_at?: string | null
          data_pagamento?: string | null
          data_vencimento?: string | null
          id?: string | null
          numero_parcela?: number | null
          observacao?: string | null
          pagamento_confirmado_em?: string | null
          pagamento_confirmado_por?: string | null
          pagamento_fonte?: string | null
          status?: string | null
          tipo?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          valor_estimado?: boolean | null
          valor_parcela?: number | null
        }
        Relationships: []
      }
      consortium_installments_historico: {
        Row: {
          acao: string
          alterado_em: string
          alterado_por: string | null
          campos_alterados: string[] | null
          card_id: string | null
          dados_antes: Json | null
          dados_depois: Json | null
          id: string
          installment_id: string | null
          numero_parcela: number | null
          origem: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          alterado_em?: string
          alterado_por?: string | null
          campos_alterados?: string[] | null
          card_id?: string | null
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: string
          installment_id?: string | null
          numero_parcela?: number | null
          origem?: string | null
        }
        Update: {
          acao?: string
          alterado_em?: string
          alterado_por?: string | null
          campos_alterados?: string[] | null
          card_id?: string | null
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: string
          installment_id?: string | null
          numero_parcela?: number | null
          origem?: string | null
        }
        Relationships: []
      }
      consortium_payments: {
        Row: {
          consorciado: string
          contrato: string | null
          created_at: string | null
          data_interface: string | null
          id: string
          parcela: number | null
          status: string | null
          updated_at: string | null
          valor_comissao: number | null
          vendedor_id: string | null
          vendedor_name: string | null
        }
        ComputedFields: never
        Insert: {
          consorciado: string
          contrato?: string | null
          created_at?: string | null
          data_interface?: string | null
          id?: string
          parcela?: number | null
          status?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
        }
        Update: {
          consorciado?: string
          contrato?: string | null
          created_at?: string | null
          data_interface?: string | null
          id?: string
          parcela?: number | null
          status?: string | null
          updated_at?: string | null
          valor_comissao?: number | null
          vendedor_id?: string | null
          vendedor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_payments_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_pj_partners: {
        Row: {
          card_id: string
          cpf: string
          created_at: string
          id: string
          nome: string
          renda: number | null
        }
        ComputedFields: never
        Insert: {
          card_id: string
          cpf: string
          created_at?: string
          id?: string
          nome: string
          renda?: number | null
        }
        Update: {
          card_id?: string
          cpf?: string
          created_at?: string
          id?: string
          nome?: string
          renda?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_pj_partners_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consortium_pj_partners_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_transfer_buyers: {
        Row: {
          cnpj: string | null
          cpf: string | null
          created_at: string
          data_fundacao: string | null
          data_nascimento: string | null
          email: string | null
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_cidade: string | null
          endereco_complemento: string | null
          endereco_estado: string | null
          endereco_numero: string | null
          endereco_rua: string | null
          estado_civil: string | null
          faturamento_mensal: number | null
          id: string
          inscricao_estadual: string | null
          natureza_juridica: string | null
          nome_completo: string | null
          observacoes: string | null
          profissao: string | null
          razao_social: string | null
          renda: number | null
          rg: string | null
          telefone: string | null
          tipo_pessoa: string
          transfer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          cpf?: string | null
          created_at?: string
          data_fundacao?: string | null
          data_nascimento?: string | null
          email?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          estado_civil?: string | null
          faturamento_mensal?: number | null
          id?: string
          inscricao_estadual?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          observacoes?: string | null
          profissao?: string | null
          razao_social?: string | null
          renda?: number | null
          rg?: string | null
          telefone?: string | null
          tipo_pessoa?: string
          transfer_id: string
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          cpf?: string | null
          created_at?: string
          data_fundacao?: string | null
          data_nascimento?: string | null
          email?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_complemento?: string | null
          endereco_estado?: string | null
          endereco_numero?: string | null
          endereco_rua?: string | null
          estado_civil?: string | null
          faturamento_mensal?: number | null
          id?: string
          inscricao_estadual?: string | null
          natureza_juridica?: string | null
          nome_completo?: string | null
          observacoes?: string | null
          profissao?: string | null
          razao_social?: string | null
          renda?: number | null
          rg?: string | null
          telefone?: string | null
          tipo_pessoa?: string
          transfer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consortium_transfer_buyers_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: true
            referencedRelation: "consortium_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_transfer_documents: {
        Row: {
          id: string
          nome_arquivo: string
          storage_path: string | null
          storage_url: string | null
          tipo: string
          transfer_id: string
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          nome_arquivo: string
          storage_path?: string | null
          storage_url?: string | null
          tipo: string
          transfer_id: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          id?: string
          nome_arquivo?: string
          storage_path?: string | null
          storage_url?: string | null
          tipo?: string
          transfer_id?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_transfer_documents_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "consortium_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_transfer_financials: {
        Row: {
          created_at: string
          data_prevista: string | null
          data_realizada: string | null
          id: string
          observacao: string | null
          status: Database["public"]["Enums"]["transfer_financial_status"]
          tipo: Database["public"]["Enums"]["transfer_financial_tipo"]
          transfer_id: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_prevista?: string | null
          data_realizada?: string | null
          id?: string
          observacao?: string | null
          status?: Database["public"]["Enums"]["transfer_financial_status"]
          tipo: Database["public"]["Enums"]["transfer_financial_tipo"]
          transfer_id: string
          updated_at?: string
          valor: number
        }
        Update: {
          created_at?: string
          data_prevista?: string | null
          data_realizada?: string | null
          id?: string
          observacao?: string | null
          status?: Database["public"]["Enums"]["transfer_financial_status"]
          tipo?: Database["public"]["Enums"]["transfer_financial_tipo"]
          transfer_id?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "consortium_transfer_financials_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "consortium_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      consortium_transfers: {
        Row: {
          analise_data: string | null
          analise_observacao: string | null
          analise_status: Database["public"]["Enums"]["transfer_analise_status"]
          cancelado_em: string | null
          card_id: string
          concluido_em: string | null
          created_at: string
          created_by: string | null
          data_assembleia: string | null
          data_efetivacao: string | null
          data_envio_admin: string | null
          id: string
          iniciado_em: string
          motivo_cancelamento: string | null
          nova_cota: string | null
          observacoes_precificacao: string | null
          protocolo_admin: string | null
          status_fase: Database["public"]["Enums"]["transfer_status_fase"]
          tipo_contemplacao:
            | Database["public"]["Enums"]["transfer_tipo_contemplacao"]
            | null
          updated_at: string
          usou_capital_proprio: boolean
          valor_capital_proprio: number | null
          valor_comissao_empresa: number | null
          valor_credito_disponivel: number | null
          valor_lance: number | null
          valor_repasse_consorciado: number | null
          valor_total_comprador: number | null
        }
        ComputedFields: never
        Insert: {
          analise_data?: string | null
          analise_observacao?: string | null
          analise_status?: Database["public"]["Enums"]["transfer_analise_status"]
          cancelado_em?: string | null
          card_id: string
          concluido_em?: string | null
          created_at?: string
          created_by?: string | null
          data_assembleia?: string | null
          data_efetivacao?: string | null
          data_envio_admin?: string | null
          id?: string
          iniciado_em?: string
          motivo_cancelamento?: string | null
          nova_cota?: string | null
          observacoes_precificacao?: string | null
          protocolo_admin?: string | null
          status_fase?: Database["public"]["Enums"]["transfer_status_fase"]
          tipo_contemplacao?:
            | Database["public"]["Enums"]["transfer_tipo_contemplacao"]
            | null
          updated_at?: string
          usou_capital_proprio?: boolean
          valor_capital_proprio?: number | null
          valor_comissao_empresa?: number | null
          valor_credito_disponivel?: number | null
          valor_lance?: number | null
          valor_repasse_consorciado?: number | null
          valor_total_comprador?: number | null
        }
        Update: {
          analise_data?: string | null
          analise_observacao?: string | null
          analise_status?: Database["public"]["Enums"]["transfer_analise_status"]
          cancelado_em?: string | null
          card_id?: string
          concluido_em?: string | null
          created_at?: string
          created_by?: string | null
          data_assembleia?: string | null
          data_efetivacao?: string | null
          data_envio_admin?: string | null
          id?: string
          iniciado_em?: string
          motivo_cancelamento?: string | null
          nova_cota?: string | null
          observacoes_precificacao?: string | null
          protocolo_admin?: string | null
          status_fase?: Database["public"]["Enums"]["transfer_status_fase"]
          tipo_contemplacao?:
            | Database["public"]["Enums"]["transfer_tipo_contemplacao"]
            | null
          updated_at?: string
          usou_capital_proprio?: boolean
          valor_capital_proprio?: number | null
          valor_comissao_empresa?: number | null
          valor_credito_disponivel?: number | null
          valor_lance?: number | null
          valor_repasse_consorciado?: number | null
          valor_total_comprador?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consortium_transfers_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "consortium_transfers_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_post_sale_tracking: {
        Row: {
          created_at: string
          id: string
          status_pos_venda: Database["public"]["Enums"]["contract_pos_venda_status"]
          sub_status: string | null
          transaction_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status_pos_venda: Database["public"]["Enums"]["contract_pos_venda_status"]
          sub_status?: string | null
          transaction_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          status_pos_venda?: Database["public"]["Enums"]["contract_pos_venda_status"]
          sub_status?: string | null
          transaction_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contract_post_sale_tracking_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "hubla_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_post_sale_tracking_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "mkt_sale_attribution"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "contract_post_sale_tracking_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_linhas_marcadas_como_eco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_post_sale_tracking_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_venda_dono"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "contract_post_sale_tracking_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_vendas_base"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_post_sale_tracking_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_vendas_painel"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_video_control: {
        Row: {
          attendee_id: string
          created_at: string
          id: string
          notes: string | null
          sent_at: string | null
          sent_by: string | null
          updated_at: string
          video_sent: boolean
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          created_at?: string
          id?: string
          notes?: string | null
          sent_at?: string | null
          sent_by?: string | null
          updated_at?: string
          video_sent?: boolean
        }
        Update: {
          attendee_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          sent_at?: string | null
          sent_by?: string | null
          updated_at?: string
          video_sent?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "contract_video_control_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: true
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
        ]
      }
      cota_contratada_stage_anterior: {
        Row: {
          deal_id: string
          movido_em: string
          registration_id: string | null
          stage_id_anterior: string | null
        }
        ComputedFields: never
        Insert: {
          deal_id: string
          movido_em?: string
          registration_id?: string | null
          stage_id_anterior?: string | null
        }
        Update: {
          deal_id?: string
          movido_em?: string
          registration_id?: string | null
          stage_id_anterior?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cota_contratada_stage_anterior_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_clients: {
        Row: {
          cpf: string
          created_at: string | null
          credit_score: number | null
          email: string | null
          full_name: string
          id: string
          phone: string | null
          status: string | null
          total_credit: number | null
          total_debt: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          cpf: string
          created_at?: string | null
          credit_score?: number | null
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          status?: string | null
          total_credit?: number | null
          total_debt?: number | null
          updated_at?: string | null
        }
        Update: {
          cpf?: string
          created_at?: string | null
          credit_score?: number | null
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          status?: string | null
          total_credit?: number | null
          total_debt?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      credit_deal_activities: {
        Row: {
          activity_type: string
          created_at: string | null
          deal_id: string
          description: string | null
          from_stage_id: string | null
          id: string
          metadata: Json | null
          to_stage_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          created_at?: string | null
          deal_id: string
          description?: string | null
          from_stage_id?: string | null
          id?: string
          metadata?: Json | null
          to_stage_id?: string | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          deal_id?: string
          description?: string | null
          from_stage_id?: string | null
          id?: string
          metadata?: Json | null
          to_stage_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_deal_activities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "credit_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_deal_activities_from_stage_id_fkey"
            columns: ["from_stage_id"]
            isOneToOne: false
            referencedRelation: "credit_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_deal_activities_to_stage_id_fkey"
            columns: ["to_stage_id"]
            isOneToOne: false
            referencedRelation: "credit_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_deals: {
        Row: {
          client_id: string | null
          created_at: string | null
          custom_fields: Json | null
          data_aprovacao: string | null
          data_liberacao: string | null
          data_quitacao: string | null
          data_solicitacao: string | null
          garantia: string | null
          id: string
          observacoes: string | null
          owner_id: string | null
          partner_id: string | null
          prazo_meses: number | null
          product_id: string
          stage_id: string
          taxa_juros: number | null
          titulo: string
          updated_at: string | null
          valor_aprovado: number | null
          valor_solicitado: number | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          custom_fields?: Json | null
          data_aprovacao?: string | null
          data_liberacao?: string | null
          data_quitacao?: string | null
          data_solicitacao?: string | null
          garantia?: string | null
          id?: string
          observacoes?: string | null
          owner_id?: string | null
          partner_id?: string | null
          prazo_meses?: number | null
          product_id: string
          stage_id: string
          taxa_juros?: number | null
          titulo: string
          updated_at?: string | null
          valor_aprovado?: number | null
          valor_solicitado?: number | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          custom_fields?: Json | null
          data_aprovacao?: string | null
          data_liberacao?: string | null
          data_quitacao?: string | null
          data_solicitacao?: string | null
          garantia?: string | null
          id?: string
          observacoes?: string | null
          owner_id?: string | null
          partner_id?: string | null
          prazo_meses?: number | null
          product_id?: string
          stage_id?: string
          taxa_juros?: number | null
          titulo?: string
          updated_at?: string | null
          valor_aprovado?: number | null
          valor_solicitado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_deals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "credit_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_deals_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "credit_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_deals_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "credit_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_deals_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "credit_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_history: {
        Row: {
          amount: number
          client_id: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          type?: string | null
        }
        Update: {
          amount?: number
          client_id?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "credit_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_partner_deals: {
        Row: {
          comissao_pct: number | null
          created_at: string | null
          deal_id: string
          id: string
          partner_id: string
          valor_comissao: number | null
        }
        ComputedFields: never
        Insert: {
          comissao_pct?: number | null
          created_at?: string | null
          deal_id: string
          id?: string
          partner_id: string
          valor_comissao?: number | null
        }
        Update: {
          comissao_pct?: number | null
          created_at?: string | null
          deal_id?: string
          id?: string
          partner_id?: string
          valor_comissao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_partner_deals_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "credit_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_partner_deals_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "credit_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_partners: {
        Row: {
          consorcio_card_id: string | null
          cpf_cnpj: string
          created_at: string | null
          data_entrada: string | null
          email: string | null
          full_name: string
          id: string
          observacoes: string | null
          phone: string | null
          status: string | null
          tipo: string
          updated_at: string | null
          valor_aportado: number | null
        }
        ComputedFields: never
        Insert: {
          consorcio_card_id?: string | null
          cpf_cnpj: string
          created_at?: string | null
          data_entrada?: string | null
          email?: string | null
          full_name: string
          id?: string
          observacoes?: string | null
          phone?: string | null
          status?: string | null
          tipo: string
          updated_at?: string | null
          valor_aportado?: number | null
        }
        Update: {
          consorcio_card_id?: string | null
          cpf_cnpj?: string
          created_at?: string | null
          data_entrada?: string | null
          email?: string | null
          full_name?: string
          id?: string
          observacoes?: string | null
          phone?: string | null
          status?: string | null
          tipo?: string
          updated_at?: string | null
          valor_aportado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_partners_consorcio_card_id_fkey"
            columns: ["consorcio_card_id"]
            isOneToOne: false
            referencedRelation: "consorcio_cobranca_cotas"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "credit_partners_consorcio_card_id_fkey"
            columns: ["consorcio_card_id"]
            isOneToOne: false
            referencedRelation: "consortium_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_products: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      credit_stages: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          is_final: boolean | null
          is_won: boolean | null
          name: string
          product_id: string
          stage_order: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          is_final?: boolean | null
          is_won?: boolean | null
          name: string
          product_id: string
          stage_order?: number
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          is_final?: boolean | null
          is_won?: boolean | null
          name?: string
          product_id?: string
          stage_order?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_stages_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "credit_products"
            referencedColumns: ["id"]
          },
        ]
      }
      credito_dados_pessoais: {
        Row: {
          created_at: string
          data_nascimento: string | null
          deal_id: string
          doc_cpf: string | null
          doc_rg: string | null
          estado_civil: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_nascimento?: string | null
          deal_id: string
          doc_cpf?: string | null
          doc_rg?: string | null
          estado_civil?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          data_nascimento?: string | null
          deal_id?: string
          doc_cpf?: string | null
          doc_rg?: string | null
          estado_civil?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      credito_vendas: {
        Row: {
          banco: string
          cancelado_em: string | null
          cancelado_motivo: string | null
          closer_id: string | null
          comprovante_path: string | null
          contact_id: string | null
          created_at: string
          data_assinatura: string
          deal_id: string
          id: string
          modalidade: string
          observacoes: string | null
          registrado_por: string | null
          status: string
          updated_at: string
          valor_credito: number
        }
        ComputedFields: never
        Insert: {
          banco: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          closer_id?: string | null
          comprovante_path?: string | null
          contact_id?: string | null
          created_at?: string
          data_assinatura: string
          deal_id: string
          id?: string
          modalidade: string
          observacoes?: string | null
          registrado_por?: string | null
          status?: string
          updated_at?: string
          valor_credito: number
        }
        Update: {
          banco?: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          closer_id?: string | null
          comprovante_path?: string | null
          contact_id?: string | null
          created_at?: string
          data_assinatura?: string
          deal_id?: string
          id?: string
          modalidade?: string
          observacoes?: string | null
          registrado_por?: string | null
          status?: string
          updated_at?: string
          valor_credito?: number
        }
        Relationships: [
          {
            foreignKeyName: "credito_vendas_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_vendas_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_vendas_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_canais_entrada: {
        Row: {
          ativo: boolean
          codigo: string
          cor: string
          descricao: string | null
          ordem: number
          rotulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          cor: string
          descricao?: string | null
          ordem: number
          rotulo: string
        }
        Update: {
          ativo?: boolean
          codigo?: string
          cor?: string
          descricao?: string | null
          ordem?: number
          rotulo?: string
        }
        Relationships: []
      }
      crm_cliente_timeline: {
        Row: {
          actor_id: string | null
          contact_id: string | null
          created_at: string
          deal_destino_id: string | null
          deal_id: string | null
          evento: string
          id: string
          metadata: NonNullable<Json>
          nota: string | null
          origin_de: string | null
          origin_para: string | null
          stage_de: string | null
          stage_para: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          contact_id?: string | null
          created_at?: string
          deal_destino_id?: string | null
          deal_id?: string | null
          evento: string
          id?: string
          metadata?: NonNullable<Json>
          nota?: string | null
          origin_de?: string | null
          origin_para?: string | null
          stage_de?: string | null
          stage_para?: string | null
        }
        Update: {
          actor_id?: string | null
          contact_id?: string | null
          created_at?: string
          deal_destino_id?: string | null
          deal_id?: string | null
          evento?: string
          id?: string
          metadata?: NonNullable<Json>
          nota?: string | null
          origin_de?: string | null
          origin_para?: string | null
          stage_de?: string | null
          stage_para?: string | null
        }
        Relationships: []
      }
      crm_contact_aliases: {
        Row: {
          contact_id: string
          created_at: string
          created_by: string | null
          documento: string | null
          email: string | null
          id: string
          nome: string | null
          observacao: string | null
          origem: string
          telefone: string | null
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          id?: string
          nome?: string | null
          observacao?: string | null
          origem?: string
          telefone?: string | null
          transaction_id?: string | null
        }
        Update: {
          contact_id?: string
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          id?: string
          nome?: string | null
          observacao?: string | null
          origem?: string
          telefone?: string | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_contact_aliases_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_contacts: {
        Row: {
          aliases_busca: string | null
          clint_id: string
          created_at: string | null
          custom_fields: Json | null
          email: string | null
          id: string
          is_archived: boolean
          merged_at: string | null
          merged_into_contact_id: string | null
          name: string
          notes: string | null
          organization_name: string | null
          origin_id: string | null
          phone: string | null
          tags: string[] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          aliases_busca?: string | null
          clint_id: string
          created_at?: string | null
          custom_fields?: Json | null
          email?: string | null
          id?: string
          is_archived?: boolean
          merged_at?: string | null
          merged_into_contact_id?: string | null
          name: string
          notes?: string | null
          organization_name?: string | null
          origin_id?: string | null
          phone?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          aliases_busca?: string | null
          clint_id?: string
          created_at?: string | null
          custom_fields?: Json | null
          email?: string | null
          id?: string
          is_archived?: boolean
          merged_at?: string | null
          merged_into_contact_id?: string | null
          name?: string
          notes?: string | null
          organization_name?: string | null
          origin_id?: string | null
          phone?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_contacts_merged_into_contact_id_fkey"
            columns: ["merged_into_contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_contacts_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_deal_entregaveis: {
        Row: {
          arquivo_path: string | null
          created_at: string
          deal_id: string
          entregavel_id: string
          enviado_por: string | null
          id: string
          link_url: string | null
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo_path?: string | null
          created_at?: string
          deal_id: string
          entregavel_id: string
          enviado_por?: string | null
          id?: string
          link_url?: string | null
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          arquivo_path?: string | null
          created_at?: string
          deal_id?: string
          entregavel_id?: string
          enviado_por?: string | null
          id?: string
          link_url?: string | null
          observacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_deal_entregaveis_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_deal_entregaveis_entregavel_id_fkey"
            columns: ["entregavel_id"]
            isOneToOne: false
            referencedRelation: "crm_stage_entregaveis"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_deal_icp_historico: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          contexto: string | null
          deal_id: string
          id: string
          origem: string
          segmento_anterior: string | null
          segmento_novo: string | null
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          contexto?: string | null
          deal_id: string
          id?: string
          origem?: string
          segmento_anterior?: string | null
          segmento_novo?: string | null
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          contexto?: string | null
          deal_id?: string
          id?: string
          origem?: string
          segmento_anterior?: string | null
          segmento_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_deal_icp_historico_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_deals: {
        Row: {
          archived_at: string | null
          auto_lost_at: string | null
          call_attempts: number | null
          clint_id: string
          contact_id: string | null
          cpf: string | null
          created_at: string | null
          custom_fields: Json | null
          data_compra: string | null
          data_source: string | null
          duplicate_of_deal_id: string | null
          expected_close_date: string | null
          icp_segment: string | null
          id: string
          is_archived: boolean
          is_duplicate: boolean | null
          jornada_etapa_atual_id: string | null
          last_auto_dialer_call_at: string | null
          last_contact_at: string | null
          last_worked_at: string | null
          lead_income_estimate: number | null
          lead_temperature: string | null
          merged_at: string | null
          merged_into_deal_id: string | null
          name: string
          next_action_date: string | null
          next_action_note: string | null
          next_action_type: string | null
          origin_id: string | null
          original_sdr_email: string | null
          owner_id: string | null
          owner_profile_id: string | null
          probability: number | null
          product_name: string | null
          r1_closer_email: string | null
          r2_closer_email: string | null
          replicated_at: string | null
          replicated_from_deal_id: string | null
          resgate_em: string | null
          src: string | null
          stage_id: string | null
          stage_moved_at: string | null
          tags: string[] | null
          updated_at: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          value: number | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          auto_lost_at?: string | null
          call_attempts?: number | null
          clint_id: string
          contact_id?: string | null
          cpf?: string | null
          created_at?: string | null
          custom_fields?: Json | null
          data_compra?: string | null
          data_source?: string | null
          duplicate_of_deal_id?: string | null
          expected_close_date?: string | null
          icp_segment?: string | null
          id?: string
          is_archived?: boolean
          is_duplicate?: boolean | null
          jornada_etapa_atual_id?: string | null
          last_auto_dialer_call_at?: string | null
          last_contact_at?: string | null
          last_worked_at?: string | null
          lead_income_estimate?: number | null
          lead_temperature?: string | null
          merged_at?: string | null
          merged_into_deal_id?: string | null
          name: string
          next_action_date?: string | null
          next_action_note?: string | null
          next_action_type?: string | null
          origin_id?: string | null
          original_sdr_email?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
          probability?: number | null
          product_name?: string | null
          r1_closer_email?: string | null
          r2_closer_email?: string | null
          replicated_at?: string | null
          replicated_from_deal_id?: string | null
          resgate_em?: string | null
          src?: string | null
          stage_id?: string | null
          stage_moved_at?: string | null
          tags?: string[] | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value?: number | null
        }
        Update: {
          archived_at?: string | null
          auto_lost_at?: string | null
          call_attempts?: number | null
          clint_id?: string
          contact_id?: string | null
          cpf?: string | null
          created_at?: string | null
          custom_fields?: Json | null
          data_compra?: string | null
          data_source?: string | null
          duplicate_of_deal_id?: string | null
          expected_close_date?: string | null
          icp_segment?: string | null
          id?: string
          is_archived?: boolean
          is_duplicate?: boolean | null
          jornada_etapa_atual_id?: string | null
          last_auto_dialer_call_at?: string | null
          last_contact_at?: string | null
          last_worked_at?: string | null
          lead_income_estimate?: number | null
          lead_temperature?: string | null
          merged_at?: string | null
          merged_into_deal_id?: string | null
          name?: string
          next_action_date?: string | null
          next_action_note?: string | null
          next_action_type?: string | null
          origin_id?: string | null
          original_sdr_email?: string | null
          owner_id?: string | null
          owner_profile_id?: string | null
          probability?: number | null
          product_name?: string | null
          r1_closer_email?: string | null
          r2_closer_email?: string | null
          replicated_at?: string | null
          replicated_from_deal_id?: string | null
          resgate_em?: string | null
          src?: string | null
          stage_id?: string | null
          stage_moved_at?: string | null
          tags?: string[] | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_deals_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_deals_jornada_etapa_atual_id_fkey"
            columns: ["jornada_etapa_atual_id"]
            isOneToOne: false
            referencedRelation: "jornada_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_deals_merged_into_deal_id_fkey"
            columns: ["merged_into_deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_deals_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_deals_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_deals_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "crm_deals_replicated_from_deal_id_fkey"
            columns: ["replicated_from_deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_deals_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_externo_encaminhamentos: {
        Row: {
          anamnese: NonNullable<Json>
          anamnese_atualizada_em: string | null
          anamnese_estruturada: Json | null
          anamnese_html: string | null
          anamnese_pdf_url: string | null
          anamnese_preenchida: boolean | null
          anamnese_preenchida_em: string | null
          anamnese_resumo: string | null
          area: string
          callback_url: string | null
          cliente_documento: string | null
          cliente_email: string | null
          cliente_endereco: NonNullable<Json>
          cliente_nome: string
          cliente_perfil: NonNullable<Json>
          cliente_telefone: string | null
          contact_id: string | null
          created_at: string
          deal_id: string | null
          external_id: string
          faixa_classificacao: string | null
          gerente_email: string | null
          gerente_nome: string | null
          historico: NonNullable<Json>
          id: string
          motivo: string
          payload_original: NonNullable<Json>
          recebido_em: string
          responsavel_nome: string | null
          responsavel_profile_id: string | null
          score: number | null
          source_app: string
          status: string
          status_atualizado_em: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anamnese?: NonNullable<Json>
          anamnese_atualizada_em?: string | null
          anamnese_estruturada?: Json | null
          anamnese_html?: string | null
          anamnese_pdf_url?: string | null
          anamnese_preenchida?: boolean | null
          anamnese_preenchida_em?: string | null
          anamnese_resumo?: string | null
          area: string
          callback_url?: string | null
          cliente_documento?: string | null
          cliente_email?: string | null
          cliente_endereco?: NonNullable<Json>
          cliente_nome: string
          cliente_perfil?: NonNullable<Json>
          cliente_telefone?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          external_id: string
          faixa_classificacao?: string | null
          gerente_email?: string | null
          gerente_nome?: string | null
          historico?: NonNullable<Json>
          id?: string
          motivo: string
          payload_original?: NonNullable<Json>
          recebido_em?: string
          responsavel_nome?: string | null
          responsavel_profile_id?: string | null
          score?: number | null
          source_app?: string
          status?: string
          status_atualizado_em?: string
          updated_at?: string
        }
        Update: {
          anamnese?: NonNullable<Json>
          anamnese_atualizada_em?: string | null
          anamnese_estruturada?: Json | null
          anamnese_html?: string | null
          anamnese_pdf_url?: string | null
          anamnese_preenchida?: boolean | null
          anamnese_preenchida_em?: string | null
          anamnese_resumo?: string | null
          area?: string
          callback_url?: string | null
          cliente_documento?: string | null
          cliente_email?: string | null
          cliente_endereco?: NonNullable<Json>
          cliente_nome?: string
          cliente_perfil?: NonNullable<Json>
          cliente_telefone?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          external_id?: string
          faixa_classificacao?: string | null
          gerente_email?: string | null
          gerente_nome?: string | null
          historico?: NonNullable<Json>
          id?: string
          motivo?: string
          payload_original?: NonNullable<Json>
          recebido_em?: string
          responsavel_nome?: string | null
          responsavel_profile_id?: string | null
          score?: number | null
          source_app?: string
          status?: string
          status_atualizado_em?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_externo_encaminhamentos_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_externo_encaminhamentos_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_groups: {
        Row: {
          clint_id: string
          created_at: string | null
          description: string | null
          display_name: string | null
          id: string
          is_archived: boolean | null
          is_favorite: boolean | null
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          clint_id: string
          created_at?: string | null
          description?: string | null
          display_name?: string | null
          id?: string
          is_archived?: boolean | null
          is_favorite?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          clint_id?: string
          created_at?: string | null
          description?: string | null
          display_name?: string | null
          id?: string
          is_archived?: boolean | null
          is_favorite?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      crm_loss_reasons: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          label: string
          requires_note: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          requires_note?: boolean
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          requires_note?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      crm_origins: {
        Row: {
          clint_id: string
          contact_count: number | null
          created_at: string | null
          description: string | null
          display_name: string | null
          group_id: string | null
          id: string
          is_archived: boolean | null
          name: string
          parent_id: string | null
          pipeline_type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          clint_id: string
          contact_count?: number | null
          created_at?: string | null
          description?: string | null
          display_name?: string | null
          group_id?: string | null
          id?: string
          is_archived?: boolean | null
          name: string
          parent_id?: string | null
          pipeline_type?: string | null
          updated_at?: string | null
        }
        Update: {
          clint_id?: string
          contact_count?: number | null
          created_at?: string | null
          description?: string | null
          display_name?: string | null
          group_id?: string | null
          id?: string
          is_archived?: boolean | null
          name?: string
          parent_id?: string | null
          pipeline_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_origins_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "crm_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_origins_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_owner_fora_bu_log: {
        Row: {
          alterado_por: string | null
          bus: string[] | null
          created_at: string
          deal_id: string
          id: string
          origin_id: string | null
          owner_anterior: string | null
          owner_novo: string | null
        }
        ComputedFields: never
        Insert: {
          alterado_por?: string | null
          bus?: string[] | null
          created_at?: string
          deal_id: string
          id?: string
          origin_id?: string | null
          owner_anterior?: string | null
          owner_novo?: string | null
        }
        Update: {
          alterado_por?: string | null
          bus?: string[] | null
          created_at?: string
          deal_id?: string
          id?: string
          origin_id?: string | null
          owner_anterior?: string | null
          owner_novo?: string | null
        }
        Relationships: []
      }
      crm_stage_entregaveis: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          obrigatorio: boolean
          ordem: number
          stage_id: string
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          obrigatorio?: boolean
          ordem?: number
          stage_id: string
          tipo?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          obrigatorio?: boolean
          ordem?: number
          stage_id?: string
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_stage_entregaveis_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_stages: {
        Row: {
          clint_id: string
          color: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          is_won_stage: boolean
          origin_id: string | null
          stage_name: string
          stage_order: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          clint_id: string
          color?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_won_stage?: boolean
          origin_id?: string | null
          stage_name: string
          stage_order: number
          updated_at?: string | null
        }
        Update: {
          clint_id?: string
          color?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          is_won_stage?: boolean
          origin_id?: string | null
          stage_name?: string
          stage_order?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_stages_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_costs: {
        Row: {
          amount: number
          campaign_name: string | null
          cost_type: string
          created_at: string | null
          date: string
          id: string
          metadata: Json | null
          source: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          campaign_name?: string | null
          cost_type?: string
          created_at?: string | null
          date: string
          id?: string
          metadata?: Json | null
          source?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          campaign_name?: string | null
          cost_type?: string
          created_at?: string | null
          date?: string
          id?: string
          metadata?: Json | null
          source?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      daily_view_overrides: {
        Row: {
          bu: string
          created_at: string
          created_by: string | null
          id: string
          kind: string
          person_id: string
        }
        ComputedFields: never
        Insert: {
          bu?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          person_id: string
        }
        Update: {
          bu?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          person_id?: string
        }
        Relationships: []
      }
      dashboard_preferences: {
        Row: {
          auto_refresh: boolean
          created_at: string
          default_canal: string
          default_period: string
          font_size: string | null
          funnel_stages: string[] | null
          id: string
          notify_critical: boolean | null
          notify_daily_summary: boolean | null
          notify_email: boolean | null
          notify_push: boolean | null
          notify_sms: boolean | null
          refresh_interval: number
          theme: string | null
          updated_at: string
          user_id: string
          visible_widgets: string[]
          widgets_order: string[]
        }
        ComputedFields: never
        Insert: {
          auto_refresh?: boolean
          created_at?: string
          default_canal?: string
          default_period?: string
          font_size?: string | null
          funnel_stages?: string[] | null
          id?: string
          notify_critical?: boolean | null
          notify_daily_summary?: boolean | null
          notify_email?: boolean | null
          notify_push?: boolean | null
          notify_sms?: boolean | null
          refresh_interval?: number
          theme?: string | null
          updated_at?: string
          user_id: string
          visible_widgets?: string[]
          widgets_order?: string[]
        }
        Update: {
          auto_refresh?: boolean
          created_at?: string
          default_canal?: string
          default_period?: string
          font_size?: string | null
          funnel_stages?: string[] | null
          id?: string
          notify_critical?: boolean | null
          notify_daily_summary?: boolean | null
          notify_email?: boolean | null
          notify_push?: boolean | null
          notify_sms?: boolean | null
          refresh_interval?: number
          theme?: string | null
          updated_at?: string
          user_id?: string
          visible_widgets?: string[]
          widgets_order?: string[]
        }
        Relationships: []
      }
      deal_activities: {
        Row: {
          activity_type: string
          created_at: string | null
          deal_id: string
          description: string | null
          from_stage: string | null
          id: string
          metadata: Json | null
          to_stage: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          created_at?: string | null
          deal_id: string
          description?: string | null
          from_stage?: string | null
          id?: string
          metadata?: Json | null
          to_stage?: string | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          deal_id?: string
          description?: string | null
          from_stage?: string | null
          id?: string
          metadata?: Json | null
          to_stage?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      deal_briefing_ia: {
        Row: {
          conteudo: Json | null
          created_at: string
          deal_id: string
          erro: string | null
          fontes_hash: string | null
          gerado_em: string | null
          modelo: string | null
          momento: string | null
          motivo: string | null
          processado_em: string | null
          processando_desde: string | null
          status: string
          sujo_em: string | null
          tentativas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conteudo?: Json | null
          created_at?: string
          deal_id: string
          erro?: string | null
          fontes_hash?: string | null
          gerado_em?: string | null
          modelo?: string | null
          momento?: string | null
          motivo?: string | null
          processado_em?: string | null
          processando_desde?: string | null
          status?: string
          sujo_em?: string | null
          tentativas?: number
          updated_at?: string
        }
        Update: {
          conteudo?: Json | null
          created_at?: string
          deal_id?: string
          erro?: string | null
          fontes_hash?: string | null
          gerado_em?: string | null
          modelo?: string | null
          momento?: string | null
          motivo?: string | null
          processado_em?: string | null
          processando_desde?: string | null
          status?: string
          sujo_em?: string | null
          tentativas?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_briefing_ia_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_produtos_adquiridos: {
        Row: {
          created_at: string | null
          deal_id: string
          id: string
          produto_option_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          deal_id: string
          id?: string
          produto_option_id: string
          valor?: number
        }
        Update: {
          created_at?: string | null
          deal_id?: string
          id?: string
          produto_option_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "deal_produtos_adquiridos_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_produtos_adquiridos_produto_option_id_fkey"
            columns: ["produto_option_id"]
            isOneToOne: false
            referencedRelation: "consorcio_produto_adquirido_options"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_replication_logs: {
        Row: {
          error_message: string | null
          executed_at: string
          id: string
          metadata: Json | null
          rule_id: string
          source_deal_id: string
          status: string
          target_deal_id: string
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          executed_at?: string
          id?: string
          metadata?: Json | null
          rule_id: string
          source_deal_id: string
          status?: string
          target_deal_id: string
        }
        Update: {
          error_message?: string | null
          executed_at?: string
          id?: string
          metadata?: Json | null
          rule_id?: string
          source_deal_id?: string
          status?: string
          target_deal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_replication_logs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "deal_replication_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_replication_logs_source_deal_id_fkey"
            columns: ["source_deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_replication_logs_target_deal_id_fkey"
            columns: ["target_deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_replication_queue: {
        Row: {
          attempts: number
          created_at: string
          deal_id: string
          error_message: string | null
          id: string
          origin_id: string
          processed_at: string | null
          stage_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          deal_id: string
          error_message?: string | null
          id?: string
          origin_id: string
          processed_at?: string | null
          stage_id: string
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          deal_id?: string
          error_message?: string | null
          id?: string
          origin_id?: string
          processed_at?: string | null
          stage_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_replication_queue_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_replication_queue_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_replication_queue_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_replication_rules: {
        Row: {
          auto_distribute: boolean | null
          copy_custom_fields: boolean
          copy_tasks: boolean
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          match_condition: Json | null
          name: string
          priority: number
          source_origin_id: string
          source_stage_id: string
          target_origin_id: string
          target_stage_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_distribute?: boolean | null
          copy_custom_fields?: boolean
          copy_tasks?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          match_condition?: Json | null
          name: string
          priority?: number
          source_origin_id: string
          source_stage_id: string
          target_origin_id: string
          target_stage_id: string
          updated_at?: string
        }
        Update: {
          auto_distribute?: boolean | null
          copy_custom_fields?: boolean
          copy_tasks?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          match_condition?: Json | null
          name?: string
          priority?: number
          source_origin_id?: string
          source_stage_id?: string
          target_origin_id?: string
          target_stage_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_replication_rules_source_origin_id_fkey"
            columns: ["source_origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_replication_rules_source_stage_id_fkey"
            columns: ["source_stage_id"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_replication_rules_target_origin_id_fkey"
            columns: ["target_origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_replication_rules_target_stage_id_fkey"
            columns: ["target_stage_id"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stages: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          stage_id: string
          stage_name: string
          stage_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          stage_id: string
          stage_name: string
          stage_order: number
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          stage_id?: string
          stage_name?: string
          stage_order?: number
        }
        Relationships: []
      }
      deal_tasks: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          contact_id: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string
          description: string | null
          due_date: string | null
          id: string
          owner_id: string | null
          status: Database["public"]["Enums"]["activity_task_status"]
          template_id: string | null
          title: string
          type: Database["public"]["Enums"]["activity_task_type"]
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id: string
          description?: string | null
          due_date?: string | null
          id?: string
          owner_id?: string | null
          status?: Database["public"]["Enums"]["activity_task_status"]
          template_id?: string | null
          title: string
          type?: Database["public"]["Enums"]["activity_task_type"]
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          contact_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string
          description?: string | null
          due_date?: string | null
          id?: string
          owner_id?: string | null
          status?: Database["public"]["Enums"]["activity_task_status"]
          template_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["activity_task_type"]
        }
        Relationships: [
          {
            foreignKeyName: "deal_tasks_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_tasks_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "activity_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      departamentos: {
        Row: {
          ativo: boolean | null
          codigo: string | null
          created_at: string | null
          id: string
          is_bu: boolean | null
          nome: string
          ordem: number | null
          parent_id: string | null
          responsavel_employee_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          id?: string
          is_bu?: boolean | null
          nome: string
          ordem?: number | null
          parent_id?: string | null
          responsavel_employee_id?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          id?: string
          is_bu?: boolean | null
          nome?: string
          ordem?: number | null
          parent_id?: string | null
          responsavel_employee_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departamentos_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departamentos_responsavel_employee_id_fkey"
            columns: ["responsavel_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_internos: {
        Row: {
          arquivo_path: string | null
          arquivo_url: string | null
          ativo: boolean
          created_at: string
          descricao: string | null
          exige_aceite: boolean
          id: string
          publicado_por: string | null
          texto_aceite: string | null
          titulo: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          arquivo_path?: string | null
          arquivo_url?: string | null
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          exige_aceite?: boolean
          id?: string
          publicado_por?: string | null
          texto_aceite?: string | null
          titulo: string
          updated_at?: string
          versao?: number
        }
        Update: {
          arquivo_path?: string | null
          arquivo_url?: string | null
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          exige_aceite?: boolean
          id?: string
          publicado_por?: string | null
          texto_aceite?: string | null
          titulo?: string
          updated_at?: string
          versao?: number
        }
        Relationships: []
      }
      documentos_internos_aceites: {
        Row: {
          aceito_em: string
          documento_id: string
          employee_id: string | null
          id: string
          texto_confirmado: string
          user_agent: string | null
          user_email: string | null
          user_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          documento_id: string
          employee_id?: string | null
          id?: string
          texto_confirmado: string
          user_agent?: string | null
          user_email?: string | null
          user_id: string
          versao: number
        }
        Update: {
          aceito_em?: string
          documento_id?: string
          employee_id?: string | null
          id?: string
          texto_confirmado?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "documentos_internos_aceites_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_internos"
            referencedColumns: ["id"]
          },
        ]
      }
      email_disparos: {
        Row: {
          agendado_em: string | null
          agendado_para: string | null
          agendado_por: string | null
          assunto: string
          atualizado_em: string
          blocos: Json | null
          botao_texto: string
          brevo_campanha_id: number | null
          brevo_lista_id: number | null
          brevo_process_id: number | null
          corpo: string
          criado_em: string
          criado_por: string | null
          enviados_previstos: number | null
          erro: string | null
          fonte: string
          id: string
          lead_criado_antes: string | null
          preheader: string | null
          preparado_em: string | null
          preparado_por: string | null
          publico: NonNullable<Json>
          publico_crm_todo: boolean
          referencia_id: string | null
          remetente_nome: string
          status: string
          tema: NonNullable<Json>
          texto_whatsapp: string
          titulo: string
          whatsapp_fixo: string | null
        }
        ComputedFields: never
        Insert: {
          agendado_em?: string | null
          agendado_para?: string | null
          agendado_por?: string | null
          assunto: string
          atualizado_em?: string
          blocos?: Json | null
          botao_texto?: string
          brevo_campanha_id?: number | null
          brevo_lista_id?: number | null
          brevo_process_id?: number | null
          corpo?: string
          criado_em?: string
          criado_por?: string | null
          enviados_previstos?: number | null
          erro?: string | null
          fonte?: string
          id?: string
          lead_criado_antes?: string | null
          preheader?: string | null
          preparado_em?: string | null
          preparado_por?: string | null
          publico?: NonNullable<Json>
          publico_crm_todo?: boolean
          referencia_id?: string | null
          remetente_nome?: string
          status?: string
          tema?: NonNullable<Json>
          texto_whatsapp: string
          titulo: string
          whatsapp_fixo?: string | null
        }
        Update: {
          agendado_em?: string | null
          agendado_para?: string | null
          agendado_por?: string | null
          assunto?: string
          atualizado_em?: string
          blocos?: Json | null
          botao_texto?: string
          brevo_campanha_id?: number | null
          brevo_lista_id?: number | null
          brevo_process_id?: number | null
          corpo?: string
          criado_em?: string
          criado_por?: string | null
          enviados_previstos?: number | null
          erro?: string | null
          fonte?: string
          id?: string
          lead_criado_antes?: string | null
          preheader?: string | null
          preparado_em?: string | null
          preparado_por?: string | null
          publico?: NonNullable<Json>
          publico_crm_todo?: boolean
          referencia_id?: string | null
          remetente_nome?: string
          status?: string
          tema?: NonNullable<Json>
          texto_whatsapp?: string
          titulo?: string
          whatsapp_fixo?: string | null
        }
        Relationships: []
      }
      email_events: {
        Row: {
          campaign_id: string | null
          campaign_name: string | null
          dedupe_key: string
          email: string | null
          event: string
          event_raw: string
          id: number
          link: string | null
          message_id: string | null
          occurred_at: string
          payload: Json | null
          provider: string
          reason: string | null
          received_at: string
          source: string
          subject: string | null
          tags: string[] | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          via: string
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          campaign_name?: string | null
          dedupe_key: string
          email?: string | null
          event: string
          event_raw: string
          id?: never
          link?: string | null
          message_id?: string | null
          occurred_at: string
          payload?: Json | null
          provider?: string
          reason?: string | null
          received_at?: string
          source: string
          subject?: string | null
          tags?: string[] | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          via?: string
        }
        Update: {
          campaign_id?: string | null
          campaign_name?: string | null
          dedupe_key?: string
          email?: string | null
          event?: string
          event_raw?: string
          id?: never
          link?: string | null
          message_id?: string | null
          occurred_at?: string
          payload?: Json | null
          provider?: string
          reason?: string | null
          received_at?: string
          source?: string
          subject?: string | null
          tags?: string[] | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          via?: string
        }
        Relationships: []
      }
      email_messages: {
        Row: {
          aberto: boolean
          anchor_at: string
          bloqueado: boolean
          campaign_id: string | null
          clicado: boolean
          descadastro: boolean
          email: string | null
          entregue: boolean
          enviado: boolean
          hard_bounce: boolean
          last_event_at: string
          message_id: string | null
          mk: string
          nome: string | null
          soft_bounce: boolean
          source: string
          spam: boolean
        }
        ComputedFields: never
        Insert: {
          aberto?: boolean
          anchor_at: string
          bloqueado?: boolean
          campaign_id?: string | null
          clicado?: boolean
          descadastro?: boolean
          email?: string | null
          entregue?: boolean
          enviado?: boolean
          hard_bounce?: boolean
          last_event_at: string
          message_id?: string | null
          mk: string
          nome?: string | null
          soft_bounce?: boolean
          source: string
          spam?: boolean
        }
        Update: {
          aberto?: boolean
          anchor_at?: string
          bloqueado?: boolean
          campaign_id?: string | null
          clicado?: boolean
          descadastro?: boolean
          email?: string | null
          entregue?: boolean
          enviado?: boolean
          hard_bounce?: boolean
          last_event_at?: string
          message_id?: string | null
          mk?: string
          nome?: string | null
          soft_bounce?: boolean
          source?: string
          spam?: boolean
        }
        Relationships: []
      }
      email_modelos: {
        Row: {
          blocos: NonNullable<Json>
          criado_em: string
          criado_por: string | null
          descricao: string | null
          id: string
          nome: string
          tema: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          blocos: NonNullable<Json>
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome: string
          tema?: NonNullable<Json>
        }
        Update: {
          blocos?: NonNullable<Json>
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          nome?: string
          tema?: NonNullable<Json>
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          email: string
          first_at: string
          last_at: string
          last_event_id: number | null
          reason: string
          source: string
        }
        ComputedFields: never
        Insert: {
          email: string
          first_at: string
          last_at: string
          last_event_id?: number | null
          reason: string
          source: string
        }
        Update: {
          email?: string
          first_at?: string
          last_at?: string
          last_event_id?: number | null
          reason?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_suppressions_last_event_id_fkey"
            columns: ["last_event_id"]
            isOneToOne: false
            referencedRelation: "email_events"
            referencedColumns: ["id"]
          },
        ]
      }
      email_sync_runs: {
        Row: {
          campanha_id: number | null
          criado_em: string
          enviados: number | null
          erro: string | null
          id: number
          lista_id: number | null
          modo: string
          params: Json | null
          process_id: number | null
          publico: string
          resultado: Json | null
          sem_telefone: number | null
        }
        ComputedFields: never
        Insert: {
          campanha_id?: number | null
          criado_em?: string
          enviados?: number | null
          erro?: string | null
          id?: never
          lista_id?: number | null
          modo: string
          params?: Json | null
          process_id?: number | null
          publico: string
          resultado?: Json | null
          sem_telefone?: number | null
        }
        Update: {
          campanha_id?: number | null
          criado_em?: string
          enviados?: number | null
          erro?: string | null
          id?: never
          lista_id?: number | null
          modo?: string
          params?: Json | null
          process_id?: number | null
          publico?: string
          resultado?: Json | null
          sem_telefone?: number | null
        }
        Relationships: []
      }
      embracon_class_config: {
        Row: {
          atualizado_em: string
          bonus_pct: number
          id: boolean
          janela_126_fim: number
          janela_126_inicio: number
          janela_82_fim: number
          janela_82_inicio: number
          meta: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          bonus_pct?: number
          id?: boolean
          janela_126_fim?: number
          janela_126_inicio?: number
          janela_82_fim?: number
          janela_82_inicio?: number
          meta?: number
        }
        Update: {
          atualizado_em?: string
          bonus_pct?: number
          id?: boolean
          janela_126_fim?: number
          janela_126_inicio?: number
          janela_82_fim?: number
          janela_82_inicio?: number
          meta?: number
        }
        Relationships: []
      }
      embracon_cota_status_import: {
        Row: {
          contrato: string | null
          cota: string
          data_referencia: string
          fonte: string
          grupo: string
          id: string
          importado_em: string
          importado_por: string | null
          mes_producao: string | null
          parcelas_vencidas: number | null
          plano: string | null
          status: string
          valor_bem: number | null
        }
        ComputedFields: never
        Insert: {
          contrato?: string | null
          cota: string
          data_referencia: string
          fonte?: string
          grupo: string
          id?: string
          importado_em?: string
          importado_por?: string | null
          mes_producao?: string | null
          parcelas_vencidas?: number | null
          plano?: string | null
          status: string
          valor_bem?: number | null
        }
        Update: {
          contrato?: string | null
          cota?: string
          data_referencia?: string
          fonte?: string
          grupo?: string
          id?: string
          importado_em?: string
          importado_por?: string | null
          mes_producao?: string | null
          parcelas_vencidas?: number | null
          plano?: string | null
          status?: string
          valor_bem?: number | null
        }
        Relationships: []
      }
      embracon_indices_snapshot: {
        Row: {
          denominador: number | null
          fonte: string
          id: string
          indice: string
          mes_apuracao: string
          numerador: number | null
          qtd_cotas: number | null
          registrado_em: string
          registrado_por: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          denominador?: number | null
          fonte: string
          id?: string
          indice: string
          mes_apuracao: string
          numerador?: number | null
          qtd_cotas?: number | null
          registrado_em?: string
          registrado_por?: string | null
          valor?: number | null
        }
        Update: {
          denominador?: number | null
          fonte?: string
          id?: string
          indice?: string
          mes_apuracao?: string
          numerador?: number | null
          qtd_cotas?: number | null
          registrado_em?: string
          registrado_por?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      embracon_producao_mensal: {
        Row: {
          atualizado_em: string
          fonte: string
          mes: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          fonte?: string
          mes: string
          valor: number
        }
        Update: {
          atualizado_em?: string
          fonte?: string
          mes?: string
          valor?: number
        }
        Relationships: []
      }
      employee_cargo_historico: {
        Row: {
          cargo_catalogo_id: string
          created_at: string
          created_by: string | null
          data_fim: string | null
          data_inicio: string
          departamento_id: string | null
          employee_id: string
          id: string
          interino: boolean
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo_catalogo_id: string
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_inicio?: string
          departamento_id?: string | null
          employee_id: string
          id?: string
          interino?: boolean
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          cargo_catalogo_id?: string
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_inicio?: string
          departamento_id?: string | null
          employee_id?: string
          id?: string
          interino?: boolean
          observacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_cargo_historico_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_cargo_historico_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_cargo_historico_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_cargo_history: {
        Row: {
          cargo_catalogo_id: string | null
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          motivo: string | null
          valid_from: string
          valid_to: string | null
        }
        ComputedFields: never
        Insert: {
          cargo_catalogo_id?: string | null
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          motivo?: string | null
          valid_from: string
          valid_to?: string | null
        }
        Update: {
          cargo_catalogo_id?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          motivo?: string | null
          valid_from?: string
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_cargo_history_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_cargo_history_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_compliance: {
        Row: {
          anexo_path: string | null
          created_at: string
          created_by: string | null
          data_ocorrencia: string
          descricao: string | null
          employee_id: string
          id: string
          severidade: string
          status: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          anexo_path?: string | null
          created_at?: string
          created_by?: string | null
          data_ocorrencia: string
          descricao?: string | null
          employee_id: string
          id?: string
          severidade: string
          status?: string
          tipo: string
          titulo: string
        }
        Update: {
          anexo_path?: string | null
          created_at?: string
          created_by?: string | null
          data_ocorrencia?: string
          descricao?: string | null
          employee_id?: string
          id?: string
          severidade?: string
          status?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_compliance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_documents: {
        Row: {
          created_at: string | null
          data_emissao: string | null
          data_validade: string | null
          descricao: string | null
          employee_id: string
          id: string
          obrigatorio: boolean | null
          observacao_status: string | null
          status: string | null
          storage_path: string | null
          storage_url: string | null
          tipo_documento: string
          titulo: string
          updated_at: string | null
          uploaded_by: string | null
          visivel_colaborador: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data_emissao?: string | null
          data_validade?: string | null
          descricao?: string | null
          employee_id: string
          id?: string
          obrigatorio?: boolean | null
          observacao_status?: string | null
          status?: string | null
          storage_path?: string | null
          storage_url?: string | null
          tipo_documento: string
          titulo: string
          updated_at?: string | null
          uploaded_by?: string | null
          visivel_colaborador?: boolean | null
        }
        Update: {
          created_at?: string | null
          data_emissao?: string | null
          data_validade?: string | null
          descricao?: string | null
          employee_id?: string
          id?: string
          obrigatorio?: boolean | null
          observacao_status?: string | null
          status?: string | null
          storage_path?: string | null
          storage_url?: string | null
          tipo_documento?: string
          titulo?: string
          updated_at?: string | null
          uploaded_by?: string | null
          visivel_colaborador?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_events: {
        Row: {
          created_at: string | null
          created_by: string | null
          data_evento: string
          descricao: string | null
          employee_id: string
          id: string
          metadata: Json | null
          tipo_evento: string
          titulo: string
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data_evento?: string
          descricao?: string | null
          employee_id: string
          id?: string
          metadata?: Json | null
          tipo_evento: string
          titulo: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data_evento?: string
          descricao?: string | null
          employee_id?: string
          id?: string
          metadata?: Json | null
          tipo_evento?: string
          titulo?: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_events_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_exam_scores: {
        Row: {
          created_at: string | null
          created_by: string | null
          employee_id: string
          exam_id: string
          id: string
          nota: number
          observacao: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          employee_id: string
          exam_id: string
          id?: string
          nota: number
          observacao?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          employee_id?: string
          exam_id?: string
          id?: string
          nota?: number
          observacao?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_exam_scores_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_exam_scores_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "employee_exams"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_exams: {
        Row: {
          aplicador_id: string | null
          ativo: boolean | null
          created_at: string | null
          data_aplicacao: string | null
          descricao: string | null
          id: string
          titulo: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          aplicador_id?: string | null
          ativo?: boolean | null
          created_at?: string | null
          data_aplicacao?: string | null
          descricao?: string | null
          id?: string
          titulo: string
          updated_at?: string | null
        }
        Update: {
          aplicador_id?: string | null
          ativo?: boolean | null
          created_at?: string | null
          data_aplicacao?: string | null
          descricao?: string | null
          id?: string
          titulo?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      employee_notes: {
        Row: {
          conteudo: string
          created_at: string | null
          created_by: string | null
          employee_id: string
          id: string
          privada: boolean | null
          tipo: string | null
          titulo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          created_at?: string | null
          created_by?: string | null
          employee_id: string
          id?: string
          privada?: boolean | null
          tipo?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Update: {
          conteudo?: string
          created_at?: string | null
          created_by?: string | null
          employee_id?: string
          id?: string
          privada?: boolean | null
          tipo?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_notes_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_pdi: {
        Row: {
          categoria: string
          created_at: string
          created_by: string | null
          data_conclusao: string | null
          data_inicio: string | null
          data_prevista: string | null
          descricao: string | null
          employee_id: string
          id: string
          prioridade: string
          progresso: number
          status: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          created_by?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_prevista?: string | null
          descricao?: string | null
          employee_id: string
          id?: string
          prioridade?: string
          progresso?: number
          status?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          created_at?: string
          created_by?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_prevista?: string | null
          descricao?: string | null
          employee_id?: string
          id?: string
          prioridade?: string
          progresso?: number
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_pdi_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_pdi_comments: {
        Row: {
          autor_nome: string | null
          autor_tipo: string
          conteudo: string
          created_at: string
          created_by: string | null
          id: string
          pdi_id: string
        }
        ComputedFields: never
        Insert: {
          autor_nome?: string | null
          autor_tipo?: string
          conteudo: string
          created_at?: string
          created_by?: string | null
          id?: string
          pdi_id: string
        }
        Update: {
          autor_nome?: string | null
          autor_tipo?: string
          conteudo?: string
          created_at?: string
          created_by?: string | null
          id?: string
          pdi_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_pdi_comments_pdi_id_fkey"
            columns: ["pdi_id"]
            isOneToOne: false
            referencedRelation: "employee_pdi"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_products: {
        Row: {
          created_at: string | null
          created_by: string | null
          employee_id: string
          id: string
          product_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          employee_id: string
          id?: string
          product_code: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          employee_id?: string
          id?: string
          product_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_products_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_time_records: {
        Row: {
          anexo_path: string | null
          created_at: string
          created_by: string | null
          data_fim: string | null
          data_inicio: string
          dias: number | null
          employee_id: string
          id: string
          motivo: string | null
          observacoes: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          anexo_path?: string | null
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_inicio: string
          dias?: number | null
          employee_id: string
          id?: string
          motivo?: string | null
          observacoes?: string | null
          tipo: string
        }
        Update: {
          anexo_path?: string | null
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_inicio?: string
          dias?: number | null
          employee_id?: string
          id?: string
          motivo?: string | null
          observacoes?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_time_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          agencia: string | null
          banco: string | null
          cargo: string | null
          cargo_catalogo_id: string | null
          cep: string | null
          cidade: string | null
          conta: string | null
          cpf: string | null
          created_at: string | null
          created_by: string | null
          data_admissao: string | null
          data_demissao: string | null
          data_nascimento: string | null
          departamento: string | null
          descricao_comissao: string | null
          email_pessoal: string | null
          endereco: string | null
          estado: string | null
          estado_civil: string | null
          fechamento_manual: boolean | null
          gestor_id: string | null
          id: string
          jornada_trabalho: string | null
          modelo_fechamento: string | null
          nacionalidade: string | null
          nivel: number | null
          nome_completo: string
          observacao_geral: string | null
          ote_mensal: number | null
          pix: string | null
          profile_id: string | null
          rg: string | null
          salario_base: number | null
          sdr_id: string | null
          squad: string | null
          status: string | null
          telefone: string | null
          tipo_conta: string | null
          tipo_contrato: string | null
          tipo_variavel: string | null
          updated_at: string | null
          updated_by: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          banco?: string | null
          cargo?: string | null
          cargo_catalogo_id?: string | null
          cep?: string | null
          cidade?: string | null
          conta?: string | null
          cpf?: string | null
          created_at?: string | null
          created_by?: string | null
          data_admissao?: string | null
          data_demissao?: string | null
          data_nascimento?: string | null
          departamento?: string | null
          descricao_comissao?: string | null
          email_pessoal?: string | null
          endereco?: string | null
          estado?: string | null
          estado_civil?: string | null
          fechamento_manual?: boolean | null
          gestor_id?: string | null
          id?: string
          jornada_trabalho?: string | null
          modelo_fechamento?: string | null
          nacionalidade?: string | null
          nivel?: number | null
          nome_completo: string
          observacao_geral?: string | null
          ote_mensal?: number | null
          pix?: string | null
          profile_id?: string | null
          rg?: string | null
          salario_base?: number | null
          sdr_id?: string | null
          squad?: string | null
          status?: string | null
          telefone?: string | null
          tipo_conta?: string | null
          tipo_contrato?: string | null
          tipo_variavel?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
        }
        Update: {
          agencia?: string | null
          banco?: string | null
          cargo?: string | null
          cargo_catalogo_id?: string | null
          cep?: string | null
          cidade?: string | null
          conta?: string | null
          cpf?: string | null
          created_at?: string | null
          created_by?: string | null
          data_admissao?: string | null
          data_demissao?: string | null
          data_nascimento?: string | null
          departamento?: string | null
          descricao_comissao?: string | null
          email_pessoal?: string | null
          endereco?: string | null
          estado?: string | null
          estado_civil?: string | null
          fechamento_manual?: boolean | null
          gestor_id?: string | null
          id?: string
          jornada_trabalho?: string | null
          modelo_fechamento?: string | null
          nacionalidade?: string | null
          nivel?: number | null
          nome_completo?: string
          observacao_geral?: string | null
          ote_mensal?: number | null
          pix?: string | null
          profile_id?: string | null
          rg?: string | null
          salario_base?: number | null
          sdr_id?: string | null
          squad?: string | null
          status?: string | null
          telefone?: string | null
          tipo_conta?: string | null
          tipo_contrato?: string | null
          tipo_variavel?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_gestor_id_fkey"
            columns: ["gestor_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "employees_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      encaixe_queue: {
        Row: {
          closer_id: string
          contact_id: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string
          id: string
          lead_type: string
          notes: string | null
          notified_at: string | null
          preferred_date: string
          preferred_time_end: string | null
          preferred_time_start: string | null
          priority: number | null
          scheduled_meeting_id: string | null
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          contact_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id: string
          id?: string
          lead_type?: string
          notes?: string | null
          notified_at?: string | null
          preferred_date: string
          preferred_time_end?: string | null
          preferred_time_start?: string | null
          priority?: number | null
          scheduled_meeting_id?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          closer_id?: string
          contact_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string
          id?: string
          lead_type?: string
          notes?: string | null
          notified_at?: string | null
          preferred_date?: string
          preferred_time_end?: string | null
          preferred_time_start?: string | null
          priority?: number | null
          scheduled_meeting_id?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "encaixe_queue_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encaixe_queue_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encaixe_queue_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encaixe_queue_scheduled_meeting_id_fkey"
            columns: ["scheduled_meeting_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_componentes_realizado: {
        Row: {
          created_at: string
          fechamento_pessoa_id: string
          id: string
          meta_componente_id: string
          observacao: string | null
          percentual_realizado: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fechamento_pessoa_id: string
          id?: string
          meta_componente_id: string
          observacao?: string | null
          percentual_realizado?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          fechamento_pessoa_id?: string
          id?: string
          meta_componente_id?: string
          observacao?: string | null
          percentual_realizado?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_componentes_realizado_fechamento_pessoa_id_fkey"
            columns: ["fechamento_pessoa_id"]
            isOneToOne: false
            referencedRelation: "fechamento_pessoa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_componentes_realizado_meta_componente_id_fkey"
            columns: ["meta_componente_id"]
            isOneToOne: false
            referencedRelation: "metas_componentes"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_mes: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          competencia: string
          created_at: string
          criado_em: string
          criado_por: string | null
          id: string
          observacao_geral: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          competencia: string
          created_at?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          observacao_geral?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          competencia?: string
          created_at?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          observacao_geral?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      fechamento_metricas_mes: {
        Row: {
          ano_mes: string
          ativo: boolean | null
          cargo_catalogo_id: string | null
          created_at: string | null
          fonte_dados: string | null
          id: string
          label_exibicao: string
          meta_percentual: number | null
          meta_valor: number | null
          nome_metrica: string
          peso_percentual: number | null
          squad: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          ativo?: boolean | null
          cargo_catalogo_id?: string | null
          created_at?: string | null
          fonte_dados?: string | null
          id?: string
          label_exibicao: string
          meta_percentual?: number | null
          meta_valor?: number | null
          nome_metrica: string
          peso_percentual?: number | null
          squad?: string | null
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string
          ativo?: boolean | null
          cargo_catalogo_id?: string | null
          created_at?: string | null
          fonte_dados?: string | null
          id?: string
          label_exibicao?: string
          meta_percentual?: number | null
          meta_valor?: number | null
          nome_metrica?: string
          peso_percentual?: number | null
          squad?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_metricas_mes_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      fechamento_pessoa: {
        Row: {
          ajuste_manual_motivo: string | null
          ajuste_manual_valor: number
          cargo_catalogo_id: string | null
          created_at: string
          employee_id: string
          fechamento_mes_id: string
          fixo_valor: number
          id: string
          ifood_mensal: number | null
          ifood_pendente: number | null
          ifood_ultrameta_global: number | null
          marcado_critico: boolean
          meta_mes_id: string | null
          multiplicador: number
          ote_total: number
          percentual_global: number
          status: string
          total_conta: number
          updated_at: string
          variavel_paga: number
          variavel_valor: number
        }
        ComputedFields: never
        Insert: {
          ajuste_manual_motivo?: string | null
          ajuste_manual_valor?: number
          cargo_catalogo_id?: string | null
          created_at?: string
          employee_id: string
          fechamento_mes_id: string
          fixo_valor?: number
          id?: string
          ifood_mensal?: number | null
          ifood_pendente?: number | null
          ifood_ultrameta_global?: number | null
          marcado_critico?: boolean
          meta_mes_id?: string | null
          multiplicador?: number
          ote_total?: number
          percentual_global?: number
          status?: string
          total_conta?: number
          updated_at?: string
          variavel_paga?: number
          variavel_valor?: number
        }
        Update: {
          ajuste_manual_motivo?: string | null
          ajuste_manual_valor?: number
          cargo_catalogo_id?: string | null
          created_at?: string
          employee_id?: string
          fechamento_mes_id?: string
          fixo_valor?: number
          id?: string
          ifood_mensal?: number | null
          ifood_pendente?: number | null
          ifood_ultrameta_global?: number | null
          marcado_critico?: boolean
          meta_mes_id?: string | null
          multiplicador?: number
          ote_total?: number
          percentual_global?: number
          status?: string
          total_conta?: number
          updated_at?: string
          variavel_paga?: number
          variavel_valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "fechamento_pessoa_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pessoa_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pessoa_fechamento_mes_id_fkey"
            columns: ["fechamento_mes_id"]
            isOneToOne: false
            referencedRelation: "fechamento_mes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamento_pessoa_meta_mes_id_fkey"
            columns: ["meta_mes_id"]
            isOneToOne: false
            referencedRelation: "metas_mes"
            referencedColumns: ["id"]
          },
        ]
      }
      feriados: {
        Row: {
          data: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          data: string
          nome: string
        }
        Update: {
          data?: string
          nome?: string
        }
        Relationships: []
      }
      funnel_data: {
        Row: {
          conversion_rate: number | null
          created_at: string | null
          date: string
          id: string
          leads_count: number
          stage_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          conversion_rate?: number | null
          created_at?: string | null
          date: string
          id?: string
          leads_count?: number
          stage_id: string
          updated_at?: string | null
        }
        Update: {
          conversion_rate?: number | null
          created_at?: string | null
          date?: string
          id?: string
          leads_count?: number
          stage_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funnel_data_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "funnel_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      funnel_stages: {
        Row: {
          created_at: string | null
          funnel_id: string
          id: string
          name: string
          stage_number: number
          target_conversion_rate: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          funnel_id: string
          id?: string
          name: string
          stage_number: number
          target_conversion_rate?: number | null
        }
        Update: {
          created_at?: string | null
          funnel_id?: string
          id?: string
          name?: string
          stage_number?: number
          target_conversion_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "funnel_stages_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "funnels"
            referencedColumns: ["id"]
          },
        ]
      }
      funnels: {
        Row: {
          channel_id: string | null
          created_at: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          channel_id?: string | null
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          channel_id?: string | null
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "funnels_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      gerente_historico: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          contact_id: string | null
          created_at: string
          deal_id: string
          gerente_anterior_id: string | null
          gerente_novo_id: string | null
          id: string
          origem: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id: string
          gerente_anterior_id?: string | null
          gerente_novo_id?: string | null
          id?: string
          origem?: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string
          gerente_anterior_id?: string | null
          gerente_novo_id?: string | null
          id?: string
          origem?: string
        }
        Relationships: []
      }
      ghost_appointments_audit: {
        Row: {
          contact_email: string | null
          contact_id: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string | null
          deal_id: string
          detection_date: string
          detection_reason: string
          distinct_days: number
          first_r1_date: string | null
          ghost_type: string
          id: string
          last_r1_date: string | null
          movement_history: NonNullable<Json>
          no_show_count: number
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sdr_email: string
          sdr_name: string | null
          severity: string
          status: string | null
          total_r1_agendada: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deal_id: string
          detection_date?: string
          detection_reason: string
          distinct_days?: number
          first_r1_date?: string | null
          ghost_type: string
          id?: string
          last_r1_date?: string | null
          movement_history?: NonNullable<Json>
          no_show_count?: number
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sdr_email: string
          sdr_name?: string | null
          severity: string
          status?: string | null
          total_r1_agendada?: number
          updated_at?: string | null
        }
        Update: {
          contact_email?: string | null
          contact_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deal_id?: string
          detection_date?: string
          detection_reason?: string
          distinct_days?: number
          first_r1_date?: string | null
          ghost_type?: string
          id?: string
          last_r1_date?: string | null
          movement_history?: NonNullable<Json>
          no_show_count?: number
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sdr_email?: string
          sdr_name?: string | null
          severity?: string
          status?: string | null
          total_r1_agendada?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      gov_alcadas: {
        Row: {
          aplica_em: string
          aprovador_cargo_id: string | null
          aprovador_departamento_id: string | null
          aprovador_employee_id: string | null
          aprovador_role: Database["public"]["Enums"]["app_role"] | null
          aprovador_tipo: string
          ativo: boolean
          cond_aumento_quadro: boolean | null
          cond_departamento_id: string | null
          cond_salario_acima: number | null
          cond_tipos_desligamento: string[] | null
          created_at: string
          descricao: string | null
          exige_justificativa: boolean
          id: string
          nome: string
          ordem: number
          rotulo_papel: string
          sla_dias: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aplica_em: string
          aprovador_cargo_id?: string | null
          aprovador_departamento_id?: string | null
          aprovador_employee_id?: string | null
          aprovador_role?: Database["public"]["Enums"]["app_role"] | null
          aprovador_tipo: string
          ativo?: boolean
          cond_aumento_quadro?: boolean | null
          cond_departamento_id?: string | null
          cond_salario_acima?: number | null
          cond_tipos_desligamento?: string[] | null
          created_at?: string
          descricao?: string | null
          exige_justificativa?: boolean
          id?: string
          nome: string
          ordem?: number
          rotulo_papel?: string
          sla_dias?: number
          updated_at?: string
        }
        Update: {
          aplica_em?: string
          aprovador_cargo_id?: string | null
          aprovador_departamento_id?: string | null
          aprovador_employee_id?: string | null
          aprovador_role?: Database["public"]["Enums"]["app_role"] | null
          aprovador_tipo?: string
          ativo?: boolean
          cond_aumento_quadro?: boolean | null
          cond_departamento_id?: string | null
          cond_salario_acima?: number | null
          cond_tipos_desligamento?: string[] | null
          created_at?: string
          descricao?: string | null
          exige_justificativa?: boolean
          id?: string
          nome?: string
          ordem?: number
          rotulo_papel?: string
          sla_dias?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_alcadas_aprovador_cargo_id_fkey"
            columns: ["aprovador_cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_alcadas_aprovador_departamento_id_fkey"
            columns: ["aprovador_departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_alcadas_aprovador_employee_id_fkey"
            columns: ["aprovador_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_alcadas_cond_departamento_id_fkey"
            columns: ["cond_departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_assinatura_etapas: {
        Row: {
          comentario: string | null
          created_at: string
          decidido_cargo: string | null
          decidido_em: string | null
          decidido_nome: string | null
          decidido_por: string | null
          decidido_setor: string | null
          doc_id: string
          doc_tipo: string
          employee_id: string | null
          hash: string | null
          id: string
          ip: string | null
          metodo: string | null
          ordem: number
          papel: string
          prazo: string | null
          role: Database["public"]["Enums"]["app_role"] | null
          status: string
          user_agent: string | null
          user_id: string | null
          versao_id: string
        }
        ComputedFields: never
        Insert: {
          comentario?: string | null
          created_at?: string
          decidido_cargo?: string | null
          decidido_em?: string | null
          decidido_nome?: string | null
          decidido_por?: string | null
          decidido_setor?: string | null
          doc_id: string
          doc_tipo: string
          employee_id?: string | null
          hash?: string | null
          id?: string
          ip?: string | null
          metodo?: string | null
          ordem: number
          papel: string
          prazo?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          status?: string
          user_agent?: string | null
          user_id?: string | null
          versao_id: string
        }
        Update: {
          comentario?: string | null
          created_at?: string
          decidido_cargo?: string | null
          decidido_em?: string | null
          decidido_nome?: string | null
          decidido_por?: string | null
          decidido_setor?: string | null
          doc_id?: string
          doc_tipo?: string
          employee_id?: string | null
          hash?: string | null
          id?: string
          ip?: string | null
          metodo?: string | null
          ordem?: number
          papel?: string
          prazo?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          status?: string
          user_agent?: string | null
          user_id?: string | null
          versao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_assinatura_etapas_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "gov_assinatura_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_assinatura_versoes: {
        Row: {
          created_at: string
          doc_id: string
          doc_tipo: string
          encerrada_em: string | null
          hash: string
          id: string
          snapshot: NonNullable<Json>
          status: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_id: string
          doc_tipo: string
          encerrada_em?: string | null
          hash: string
          id?: string
          snapshot: NonNullable<Json>
          status?: string
          versao: number
        }
        Update: {
          created_at?: string
          doc_id?: string
          doc_tipo?: string
          encerrada_em?: string | null
          hash?: string
          id?: string
          snapshot?: NonNullable<Json>
          status?: string
          versao?: number
        }
        Relationships: []
      }
      gov_desligamentos: {
        Row: {
          created_at: string
          data_prevista: string | null
          departamento_id: string | null
          descricao: string
          employee_id: string
          enviado_em: string | null
          evidencias: string[]
          extras: string[]
          feedbacks_construtivos: string[]
          id: string
          justificativa: string
          justificativa_reforcada: string
          motivo: string
          remocoes: NonNullable<Json>
          sem_evidencia_recente: boolean
          signatarios: NonNullable<Json>
          solicitante_employee_id: string | null
          solicitante_user_id: string
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_prevista?: string | null
          departamento_id?: string | null
          descricao?: string
          employee_id: string
          enviado_em?: string | null
          evidencias?: string[]
          extras?: string[]
          feedbacks_construtivos?: string[]
          id?: string
          justificativa?: string
          justificativa_reforcada?: string
          motivo?: string
          remocoes?: NonNullable<Json>
          sem_evidencia_recente?: boolean
          signatarios?: NonNullable<Json>
          solicitante_employee_id?: string | null
          solicitante_user_id?: string
          status?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data_prevista?: string | null
          departamento_id?: string | null
          descricao?: string
          employee_id?: string
          enviado_em?: string | null
          evidencias?: string[]
          extras?: string[]
          feedbacks_construtivos?: string[]
          id?: string
          justificativa?: string
          justificativa_reforcada?: string
          motivo?: string
          remocoes?: NonNullable<Json>
          sem_evidencia_recente?: boolean
          signatarios?: NonNullable<Json>
          solicitante_employee_id?: string | null
          solicitante_user_id?: string
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_desligamentos_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_desligamentos_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_desligamentos_solicitante_employee_id_fkey"
            columns: ["solicitante_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_dossie_ciencias: {
        Row: {
          comentario: string
          created_at: string
          decisao: string
          id: string
          registro_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comentario?: string
          created_at?: string
          decisao: string
          id?: string
          registro_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          comentario?: string
          created_at?: string
          decisao?: string
          id?: string
          registro_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_dossie_ciencias_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: true
            referencedRelation: "gov_dossie_registros"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_dossie_registros: {
        Row: {
          anexos: NonNullable<Json>
          confidencial: boolean
          conteudo: string
          created_at: string
          created_by: string
          employee_id: string
          id: string
          ocorrido_em: string
          original_id: string | null
          status: string
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          confidencial?: boolean
          conteudo: string
          created_at?: string
          created_by?: string
          employee_id: string
          id?: string
          ocorrido_em?: string
          original_id?: string | null
          status?: string
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          anexos?: NonNullable<Json>
          confidencial?: boolean
          conteudo?: string
          created_at?: string
          created_by?: string
          employee_id?: string
          id?: string
          ocorrido_em?: string
          original_id?: string | null
          status?: string
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_dossie_registros_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_dossie_registros_original_id_fkey"
            columns: ["original_id"]
            isOneToOne: false
            referencedRelation: "gov_dossie_registros"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_requisicoes_contratacao: {
        Row: {
          atores_previstos: NonNullable<Json>
          beneficios: string
          cargo_catalogo_id: string | null
          centro_custo: string
          competencias: string
          contratado_employee_id: string | null
          created_at: string
          data_inicio: string | null
          departamento_id: string | null
          enviado_em: string | null
          id: string
          indicadores: string
          justificativa: string
          local: string
          missao: string
          modelo_trabalho: string
          quantidade: number
          regime: string
          requisitos_desejaveis: string
          requisitos_obrigatorios: string
          responsabilidades: string
          salario_base: number
          solicitante_employee_id: string | null
          solicitante_user_id: string
          status: string
          substituido_employee_id: string | null
          tipo: string
          titulo: string
          updated_at: string
          variavel: string
        }
        ComputedFields: never
        Insert: {
          atores_previstos?: NonNullable<Json>
          beneficios?: string
          cargo_catalogo_id?: string | null
          centro_custo?: string
          competencias?: string
          contratado_employee_id?: string | null
          created_at?: string
          data_inicio?: string | null
          departamento_id?: string | null
          enviado_em?: string | null
          id?: string
          indicadores?: string
          justificativa?: string
          local?: string
          missao?: string
          modelo_trabalho?: string
          quantidade?: number
          regime?: string
          requisitos_desejaveis?: string
          requisitos_obrigatorios?: string
          responsabilidades?: string
          salario_base?: number
          solicitante_employee_id?: string | null
          solicitante_user_id?: string
          status?: string
          substituido_employee_id?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
          variavel?: string
        }
        Update: {
          atores_previstos?: NonNullable<Json>
          beneficios?: string
          cargo_catalogo_id?: string | null
          centro_custo?: string
          competencias?: string
          contratado_employee_id?: string | null
          created_at?: string
          data_inicio?: string | null
          departamento_id?: string | null
          enviado_em?: string | null
          id?: string
          indicadores?: string
          justificativa?: string
          local?: string
          missao?: string
          modelo_trabalho?: string
          quantidade?: number
          regime?: string
          requisitos_desejaveis?: string
          requisitos_obrigatorios?: string
          responsabilidades?: string
          salario_base?: number
          solicitante_employee_id?: string | null
          solicitante_user_id?: string
          status?: string
          substituido_employee_id?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
          variavel?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_requisicoes_contratacao_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_requisicoes_contratacao_contratado_employee_id_fkey"
            columns: ["contratado_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_requisicoes_contratacao_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_requisicoes_contratacao_solicitante_employee_id_fkey"
            columns: ["solicitante_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_requisicoes_contratacao_substituido_employee_id_fkey"
            columns: ["substituido_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      harvey_cliente_cadastro: {
        Row: {
          assinaturas: NonNullable<Json>
          atualizado_em_harvey: string | null
          casamento_via: string | null
          contact_id: string | null
          cpf: string | null
          created_at: string
          email: string | null
          enviado_em: string | null
          harvey_cliente_id: string
          id: string
          inativado_em: string | null
          inativo: boolean
          membro_vitalicio: boolean
          motivo_inativo: string | null
          nome_cliente: string | null
          recebido_em: string
          telefone: string | null
          updated_at: string
          vinculado_em: string | null
          vinculado_por: string | null
        }
        ComputedFields: never
        Insert: {
          assinaturas?: NonNullable<Json>
          atualizado_em_harvey?: string | null
          casamento_via?: string | null
          contact_id?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          enviado_em?: string | null
          harvey_cliente_id: string
          id?: string
          inativado_em?: string | null
          inativo?: boolean
          membro_vitalicio?: boolean
          motivo_inativo?: string | null
          nome_cliente?: string | null
          recebido_em?: string
          telefone?: string | null
          updated_at?: string
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Update: {
          assinaturas?: NonNullable<Json>
          atualizado_em_harvey?: string | null
          casamento_via?: string | null
          contact_id?: string | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          enviado_em?: string | null
          harvey_cliente_id?: string
          id?: string
          inativado_em?: string | null
          inativo?: boolean
          membro_vitalicio?: boolean
          motivo_inativo?: string | null
          nome_cliente?: string | null
          recebido_em?: string
          telefone?: string | null
          updated_at?: string
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Relationships: []
      }
      harvey_credito_eventos: {
        Row: {
          acao: string | null
          autor_nome: string | null
          de_nome: string | null
          descricao: string | null
          harvey_evento_id: string
          harvey_os_id: string
          id: string
          interno: boolean | null
          motivo: string | null
          numero_os: string | null
          ocorrido_em: string | null
          para_nome: string | null
          recebido_em: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          acao?: string | null
          autor_nome?: string | null
          de_nome?: string | null
          descricao?: string | null
          harvey_evento_id: string
          harvey_os_id: string
          id?: string
          interno?: boolean | null
          motivo?: string | null
          numero_os?: string | null
          ocorrido_em?: string | null
          para_nome?: string | null
          recebido_em?: string
          tipo: string
        }
        Update: {
          acao?: string | null
          autor_nome?: string | null
          de_nome?: string | null
          descricao?: string | null
          harvey_evento_id?: string
          harvey_os_id?: string
          id?: string
          interno?: boolean | null
          motivo?: string | null
          numero_os?: string | null
          ocorrido_em?: string | null
          para_nome?: string | null
          recebido_em?: string
          tipo?: string
        }
        Relationships: []
      }
      harvey_credito_os: {
        Row: {
          atribuido_em: string | null
          atualizado_em_harvey: string | null
          casamento_via: string | null
          contact_id: string | null
          cpf: string | null
          criado_em_harvey: string | null
          email: string | null
          harvey_cliente_id: string | null
          harvey_os_id: string
          id: string
          nome_cliente: string | null
          numero_os: string | null
          prazo_meses: number | null
          recebido_em: string
          responsavel_harvey_id: string | null
          responsavel_nome: string | null
          status: string | null
          telefone: string | null
          tipo_credito: string | null
          updated_at: string
          valor_imovel: number | null
          valor_solicitado: number | null
          vinculado_em: string | null
          vinculado_por: string | null
        }
        ComputedFields: never
        Insert: {
          atribuido_em?: string | null
          atualizado_em_harvey?: string | null
          casamento_via?: string | null
          contact_id?: string | null
          cpf?: string | null
          criado_em_harvey?: string | null
          email?: string | null
          harvey_cliente_id?: string | null
          harvey_os_id: string
          id?: string
          nome_cliente?: string | null
          numero_os?: string | null
          prazo_meses?: number | null
          recebido_em?: string
          responsavel_harvey_id?: string | null
          responsavel_nome?: string | null
          status?: string | null
          telefone?: string | null
          tipo_credito?: string | null
          updated_at?: string
          valor_imovel?: number | null
          valor_solicitado?: number | null
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Update: {
          atribuido_em?: string | null
          atualizado_em_harvey?: string | null
          casamento_via?: string | null
          contact_id?: string | null
          cpf?: string | null
          criado_em_harvey?: string | null
          email?: string | null
          harvey_cliente_id?: string | null
          harvey_os_id?: string
          id?: string
          nome_cliente?: string | null
          numero_os?: string | null
          prazo_meses?: number | null
          recebido_em?: string
          responsavel_harvey_id?: string | null
          responsavel_nome?: string | null
          status?: string | null
          telefone?: string | null
          tipo_credito?: string | null
          updated_at?: string
          valor_imovel?: number | null
          valor_solicitado?: number | null
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Relationships: []
      }
      harvey_holding_aportes: {
        Row: {
          assinado_em: string | null
          atualizado_em_harvey: string | null
          casamento_via: string | null
          contact_id: string | null
          cpf: string | null
          criado_em_harvey: string | null
          data_aporte: string | null
          email: string | null
          harvey_aporte_id: string
          harvey_cliente_id: string | null
          id: string
          investimento_id: string | null
          nome_cliente: string | null
          pago_em: string | null
          recebido_em: string
          status: string | null
          telefone: string | null
          tipo: string | null
          updated_at: string
          valor: number | null
          vinculado_em: string | null
          vinculado_por: string | null
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          atualizado_em_harvey?: string | null
          casamento_via?: string | null
          contact_id?: string | null
          cpf?: string | null
          criado_em_harvey?: string | null
          data_aporte?: string | null
          email?: string | null
          harvey_aporte_id: string
          harvey_cliente_id?: string | null
          id?: string
          investimento_id?: string | null
          nome_cliente?: string | null
          pago_em?: string | null
          recebido_em?: string
          status?: string | null
          telefone?: string | null
          tipo?: string | null
          updated_at?: string
          valor?: number | null
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Update: {
          assinado_em?: string | null
          atualizado_em_harvey?: string | null
          casamento_via?: string | null
          contact_id?: string | null
          cpf?: string | null
          criado_em_harvey?: string | null
          data_aporte?: string | null
          email?: string | null
          harvey_aporte_id?: string
          harvey_cliente_id?: string | null
          id?: string
          investimento_id?: string | null
          nome_cliente?: string | null
          pago_em?: string | null
          recebido_em?: string
          status?: string | null
          telefone?: string | null
          tipo?: string | null
          updated_at?: string
          valor?: number | null
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Relationships: []
      }
      harvey_preanalises: {
        Row: {
          casamento_via: string | null
          consentimento_em: string | null
          contact_id: string | null
          cpf: string | null
          cpf_consultado: string | null
          criado_em_harvey: string | null
          divida_total: number | null
          email: string | null
          expira_em: string | null
          faixa: string | null
          harvey_cliente_id: string | null
          harvey_preanalise_id: string
          id: string
          motivos: Json | null
          nome_cliente: string | null
          opcoes_prazo: Json | null
          origem_renda: string | null
          parcela_max: number | null
          parcelas_declaradas: number | null
          prazo_meses: number | null
          provider: string | null
          recebido_em: string
          renda_considerada: number | null
          renda_declarada: number | null
          restricao_ativa: boolean | null
          score: number | null
          simulado: boolean | null
          taxa_anual: number | null
          telefone: string | null
          updated_at: string
          valor_aprovado: number | null
          vinculado_em: string | null
          vinculado_por: string | null
        }
        ComputedFields: never
        Insert: {
          casamento_via?: string | null
          consentimento_em?: string | null
          contact_id?: string | null
          cpf?: string | null
          cpf_consultado?: string | null
          criado_em_harvey?: string | null
          divida_total?: number | null
          email?: string | null
          expira_em?: string | null
          faixa?: string | null
          harvey_cliente_id?: string | null
          harvey_preanalise_id: string
          id?: string
          motivos?: Json | null
          nome_cliente?: string | null
          opcoes_prazo?: Json | null
          origem_renda?: string | null
          parcela_max?: number | null
          parcelas_declaradas?: number | null
          prazo_meses?: number | null
          provider?: string | null
          recebido_em?: string
          renda_considerada?: number | null
          renda_declarada?: number | null
          restricao_ativa?: boolean | null
          score?: number | null
          simulado?: boolean | null
          taxa_anual?: number | null
          telefone?: string | null
          updated_at?: string
          valor_aprovado?: number | null
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Update: {
          casamento_via?: string | null
          consentimento_em?: string | null
          contact_id?: string | null
          cpf?: string | null
          cpf_consultado?: string | null
          criado_em_harvey?: string | null
          divida_total?: number | null
          email?: string | null
          expira_em?: string | null
          faixa?: string | null
          harvey_cliente_id?: string | null
          harvey_preanalise_id?: string
          id?: string
          motivos?: Json | null
          nome_cliente?: string | null
          opcoes_prazo?: Json | null
          origem_renda?: string | null
          parcela_max?: number | null
          parcelas_declaradas?: number | null
          prazo_meses?: number | null
          provider?: string | null
          recebido_em?: string
          renda_considerada?: number | null
          renda_declarada?: number | null
          restricao_ativa?: boolean | null
          score?: number | null
          simulado?: boolean | null
          taxa_anual?: number | null
          telefone?: string | null
          updated_at?: string
          valor_aprovado?: number | null
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Relationships: []
      }
      harvey_sync_pendencias: {
        Row: {
          candidatos: Json | null
          contato_vinculado: string | null
          cpf: string | null
          criada_em: string
          email: string | null
          harvey_cliente_id: string | null
          harvey_os_id: string | null
          id: string
          ignorada_em: string | null
          ignorada_por: string | null
          motivo: string
          motivo_ignorada: string | null
          motivo_sugerido: string | null
          nome: string | null
          recebido_id: string | null
          registro_id: string | null
          resolvida_em: string | null
          status: string
          telefone: string | null
          tentativas: number
          tipo_registro: string
          vinculado_em: string | null
          vinculado_por: string | null
          vinculo_modo: string | null
        }
        ComputedFields: never
        Insert: {
          candidatos?: Json | null
          contato_vinculado?: string | null
          cpf?: string | null
          criada_em?: string
          email?: string | null
          harvey_cliente_id?: string | null
          harvey_os_id?: string | null
          id?: string
          ignorada_em?: string | null
          ignorada_por?: string | null
          motivo: string
          motivo_ignorada?: string | null
          motivo_sugerido?: never
          nome?: string | null
          recebido_id?: string | null
          registro_id?: string | null
          resolvida_em?: string | null
          status?: string
          telefone?: string | null
          tentativas?: number
          tipo_registro?: string
          vinculado_em?: string | null
          vinculado_por?: string | null
          vinculo_modo?: string | null
        }
        Update: {
          candidatos?: Json | null
          contato_vinculado?: string | null
          cpf?: string | null
          criada_em?: string
          email?: string | null
          harvey_cliente_id?: string | null
          harvey_os_id?: string | null
          id?: string
          ignorada_em?: string | null
          ignorada_por?: string | null
          motivo?: string
          motivo_ignorada?: string | null
          motivo_sugerido?: never
          nome?: string | null
          recebido_id?: string | null
          registro_id?: string | null
          resolvida_em?: string | null
          status?: string
          telefone?: string | null
          tentativas?: number
          tipo_registro?: string
          vinculado_em?: string | null
          vinculado_por?: string | null
          vinculo_modo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "harvey_sync_pendencias_recebido_id_fkey"
            columns: ["recebido_id"]
            isOneToOne: false
            referencedRelation: "harvey_sync_recebidos"
            referencedColumns: ["id"]
          },
        ]
      }
      harvey_sync_recebidos: {
        Row: {
          assinatura_ok: boolean
          erro: string | null
          id: string
          payload: NonNullable<Json>
          processado_em: string | null
          recebido_em: string
          status: string
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_ok?: boolean
          erro?: string | null
          id?: string
          payload: NonNullable<Json>
          processado_em?: string | null
          recebido_em?: string
          status?: string
          tipo?: string | null
        }
        Update: {
          assinatura_ok?: boolean
          erro?: string | null
          id?: string
          payload?: NonNullable<Json>
          processado_em?: string | null
          recebido_em?: string
          status?: string
          tipo?: string | null
        }
        Relationships: []
      }
      hubla_transaction_autolink_log: {
        Row: {
          attendee_id: string | null
          created_at: string
          criterio: string
          deal_id: string
          id: string
          transacao_id: string
        }
        ComputedFields: never
        Insert: {
          attendee_id?: string | null
          created_at?: string
          criterio: string
          deal_id: string
          id?: string
          transacao_id: string
        }
        Update: {
          attendee_id?: string | null
          created_at?: string
          criterio?: string
          deal_id?: string
          id?: string
          transacao_id?: string
        }
        Relationships: []
      }
      hubla_transactions: {
        Row: {
          count_in_dashboard: boolean | null
          created_at: string | null
          customer_document: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          dedupe_reason: string | null
          event_type: string
          excluded_from_cart: boolean | null
          gateway_sale_id: string | null
          gross_override: number | null
          hubla_id: string
          id: string
          installment_fee_cents: number | null
          installment_number: number | null
          is_hubla_cart_row: boolean
          is_offer: boolean | null
          linked_at: string | null
          linked_attendee_id: string | null
          linked_by_user_id: string | null
          linked_deal_id: string | null
          linked_method: string | null
          net_value: number | null
          offer_id: string | null
          offer_name: string | null
          payment_method: string | null
          product_category: string | null
          product_code: string | null
          product_name: string
          product_price: number | null
          product_type: string | null
          raw_data: Json | null
          sale_date: string
          sale_origin: string | null
          sale_status: string | null
          source: string | null
          subtotal_cents: number | null
          total_installments: number | null
          updated_at: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          mkt_touch_from_sale: undefined | null
        }
        ComputedFields: "mkt_touch_from_sale"
        Insert: {
          count_in_dashboard?: boolean | null
          created_at?: string | null
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          dedupe_reason?: string | null
          event_type: string
          excluded_from_cart?: boolean | null
          gateway_sale_id?: string | null
          gross_override?: number | null
          hubla_id: string
          id?: string
          installment_fee_cents?: number | null
          installment_number?: number | null
          is_hubla_cart_row?: boolean
          is_offer?: boolean | null
          linked_at?: string | null
          linked_attendee_id?: string | null
          linked_by_user_id?: string | null
          linked_deal_id?: string | null
          linked_method?: string | null
          net_value?: number | null
          offer_id?: string | null
          offer_name?: string | null
          payment_method?: string | null
          product_category?: string | null
          product_code?: string | null
          product_name: string
          product_price?: number | null
          product_type?: string | null
          raw_data?: Json | null
          sale_date: string
          sale_origin?: string | null
          sale_status?: string | null
          source?: string | null
          subtotal_cents?: number | null
          total_installments?: number | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          count_in_dashboard?: boolean | null
          created_at?: string | null
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          dedupe_reason?: string | null
          event_type?: string
          excluded_from_cart?: boolean | null
          gateway_sale_id?: string | null
          gross_override?: number | null
          hubla_id?: string
          id?: string
          installment_fee_cents?: number | null
          installment_number?: number | null
          is_hubla_cart_row?: boolean
          is_offer?: boolean | null
          linked_at?: string | null
          linked_attendee_id?: string | null
          linked_by_user_id?: string | null
          linked_deal_id?: string | null
          linked_method?: string | null
          net_value?: number | null
          offer_id?: string | null
          offer_name?: string | null
          payment_method?: string | null
          product_category?: string | null
          product_code?: string | null
          product_name?: string
          product_price?: number | null
          product_type?: string | null
          raw_data?: Json | null
          sale_date?: string
          sale_origin?: string | null
          sale_status?: string | null
          source?: string | null
          subtotal_cents?: number | null
          total_installments?: number | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hubla_transactions_linked_attendee_id_fkey"
            columns: ["linked_attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hubla_transactions_linked_deal_id_fkey"
            columns: ["linked_deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      hubla_webhook_logs: {
        Row: {
          created_at: string | null
          error_message: string | null
          event_data: NonNullable<Json>
          event_type: string
          id: string
          processed_at: string | null
          processing_time_ms: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          error_message?: string | null
          event_data: NonNullable<Json>
          event_type: string
          id?: string
          processed_at?: string | null
          processing_time_ms?: number | null
          status?: string
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          event_data?: NonNullable<Json>
          event_type?: string
          id?: string
          processed_at?: string | null
          processing_time_ms?: number | null
          status?: string
        }
        Relationships: []
      }
      ig_auto_chamadas: {
        Row: {
          em: string
          id: number
          ig_user_id: string
        }
        ComputedFields: never
        Insert: {
          em?: string
          id?: never
          ig_user_id: string
        }
        Update: {
          em?: string
          id?: never
          ig_user_id?: string
        }
        Relationships: []
      }
      ig_auto_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          freado_em: string | null
          freado_motivo: string | null
          id: boolean
          teto_hora: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          freado_em?: string | null
          freado_motivo?: string | null
          id?: boolean
          teto_hora?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          freado_em?: string | null
          freado_motivo?: string | null
          id?: boolean
          teto_hora?: number
        }
        Relationships: []
      }
      ig_auto_contatos: {
        Row: {
          atualizado_em: string
          autor_id: string
          ig_user_id: string
          igsid: string | null
          janela_ate: string | null
          optout_em: string | null
          primeira_interacao_em: string
          tags: string[]
          ultimo_optin_em: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          autor_id: string
          ig_user_id: string
          igsid?: string | null
          janela_ate?: string | null
          optout_em?: string | null
          primeira_interacao_em?: string
          tags?: string[]
          ultimo_optin_em?: string | null
          username?: string | null
        }
        Update: {
          atualizado_em?: string
          autor_id?: string
          ig_user_id?: string
          igsid?: string | null
          janela_ate?: string | null
          optout_em?: string | null
          primeira_interacao_em?: string
          tags?: string[]
          ultimo_optin_em?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ig_auto_contatos_ig_user_id_fkey"
            columns: ["ig_user_id"]
            isOneToOne: false
            referencedRelation: "ig_contas"
            referencedColumns: ["ig_user_id"]
          },
        ]
      }
      ig_auto_disparos: {
        Row: {
          atualizado_em: string
          autor_id: string
          autor_username: string | null
          comentado_em: string
          comment_id: string
          criado_em: string
          dm1_em: string | null
          dm1_formato_usado: string | null
          dm1_lida_em: string | null
          dm1_mid: string | null
          dm2_em: string | null
          dm2_lida_em: string | null
          dm2_mid: string | null
          dm2_reservado_em: string | null
          erro_codigo: number | null
          erro_msg: string | null
          id: string
          ig_user_id: string
          igsid: string | null
          media_id: string
          motivo: string | null
          optin_em: string | null
          optin_mid: string | null
          proxima_tentativa_em: string | null
          regra_id: string
          resposta_publica_em: string | null
          resposta_publica_erro: string | null
          resposta_publica_id: string | null
          status: string
          tentativas: number
          tentativas_dm2: number
          texto_comentario: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          autor_id: string
          autor_username?: string | null
          comentado_em?: string
          comment_id: string
          criado_em?: string
          dm1_em?: string | null
          dm1_formato_usado?: string | null
          dm1_lida_em?: string | null
          dm1_mid?: string | null
          dm2_em?: string | null
          dm2_lida_em?: string | null
          dm2_mid?: string | null
          dm2_reservado_em?: string | null
          erro_codigo?: number | null
          erro_msg?: string | null
          id?: string
          ig_user_id: string
          igsid?: string | null
          media_id: string
          motivo?: string | null
          optin_em?: string | null
          optin_mid?: string | null
          proxima_tentativa_em?: string | null
          regra_id: string
          resposta_publica_em?: string | null
          resposta_publica_erro?: string | null
          resposta_publica_id?: string | null
          status: string
          tentativas?: number
          tentativas_dm2?: number
          texto_comentario?: string | null
        }
        Update: {
          atualizado_em?: string
          autor_id?: string
          autor_username?: string | null
          comentado_em?: string
          comment_id?: string
          criado_em?: string
          dm1_em?: string | null
          dm1_formato_usado?: string | null
          dm1_lida_em?: string | null
          dm1_mid?: string | null
          dm2_em?: string | null
          dm2_lida_em?: string | null
          dm2_mid?: string | null
          dm2_reservado_em?: string | null
          erro_codigo?: number | null
          erro_msg?: string | null
          id?: string
          ig_user_id?: string
          igsid?: string | null
          media_id?: string
          motivo?: string | null
          optin_em?: string | null
          optin_mid?: string | null
          proxima_tentativa_em?: string | null
          regra_id?: string
          resposta_publica_em?: string | null
          resposta_publica_erro?: string | null
          resposta_publica_id?: string | null
          status?: string
          tentativas?: number
          tentativas_dm2?: number
          texto_comentario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ig_auto_disparos_ig_user_id_fkey"
            columns: ["ig_user_id"]
            isOneToOne: false
            referencedRelation: "ig_contas"
            referencedColumns: ["ig_user_id"]
          },
          {
            foreignKeyName: "ig_auto_disparos_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "ig_auto_regras"
            referencedColumns: ["id"]
          },
        ]
      }
      ig_auto_eventos: {
        Row: {
          criado_em: string
          detalhes: NonNullable<Json>
          disparo_id: string | null
          id: number
          ig_user_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          disparo_id?: string | null
          id?: never
          ig_user_id?: string | null
          tipo: string
        }
        Update: {
          criado_em?: string
          detalhes?: NonNullable<Json>
          disparo_id?: string | null
          id?: never
          ig_user_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "ig_auto_eventos_disparo_id_fkey"
            columns: ["disparo_id"]
            isOneToOne: false
            referencedRelation: "ig_auto_disparos"
            referencedColumns: ["id"]
          },
        ]
      }
      ig_auto_regras: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          criado_por: string | null
          dm1_botao: string | null
          dm1_formato: string
          dm1_texto: string
          dm1_texto_plano_b: string | null
          dm2_botao: string | null
          dm2_texto: string
          dm2_url: string
          fim_em: string | null
          id: string
          ig_user_id: string
          inicio_em: string | null
          media_id: string | null
          nome: string
          palavras_excluir: string[]
          palavras_incluir: string[]
          respostas_publicas: string[]
          so_comentario_raiz: boolean
          tag: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          dm1_botao?: string | null
          dm1_formato?: string
          dm1_texto: string
          dm1_texto_plano_b?: string | null
          dm2_botao?: string | null
          dm2_texto: string
          dm2_url: string
          fim_em?: string | null
          id?: string
          ig_user_id: string
          inicio_em?: string | null
          media_id?: string | null
          nome: string
          palavras_excluir?: string[]
          palavras_incluir?: string[]
          respostas_publicas?: string[]
          so_comentario_raiz?: boolean
          tag?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          dm1_botao?: string | null
          dm1_formato?: string
          dm1_texto?: string
          dm1_texto_plano_b?: string | null
          dm2_botao?: string | null
          dm2_texto?: string
          dm2_url?: string
          fim_em?: string | null
          id?: string
          ig_user_id?: string
          inicio_em?: string | null
          media_id?: string | null
          nome?: string
          palavras_excluir?: string[]
          palavras_incluir?: string[]
          respostas_publicas?: string[]
          so_comentario_raiz?: boolean
          tag?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ig_auto_regras_ig_user_id_fkey"
            columns: ["ig_user_id"]
            isOneToOne: false
            referencedRelation: "ig_contas"
            referencedColumns: ["ig_user_id"]
          },
        ]
      }
      ig_conta_dia: {
        Row: {
          alcance: number | null
          cliques_link: number | null
          comentarios: number | null
          compartilhamentos: number | null
          contas_engajadas: number | null
          curtidas: number | null
          data: string
          ig_user_id: string
          interacoes: number | null
          novos_seguidores: number | null
          raw: NonNullable<Json>
          salvamentos: number | null
          seguidores: number | null
          sincronizado_em: string
          views: number | null
          visitas_perfil: number | null
        }
        ComputedFields: never
        Insert: {
          alcance?: number | null
          cliques_link?: number | null
          comentarios?: number | null
          compartilhamentos?: number | null
          contas_engajadas?: number | null
          curtidas?: number | null
          data: string
          ig_user_id: string
          interacoes?: number | null
          novos_seguidores?: number | null
          raw?: NonNullable<Json>
          salvamentos?: number | null
          seguidores?: number | null
          sincronizado_em?: string
          views?: number | null
          visitas_perfil?: number | null
        }
        Update: {
          alcance?: number | null
          cliques_link?: number | null
          comentarios?: number | null
          compartilhamentos?: number | null
          contas_engajadas?: number | null
          curtidas?: number | null
          data?: string
          ig_user_id?: string
          interacoes?: number | null
          novos_seguidores?: number | null
          raw?: NonNullable<Json>
          salvamentos?: number | null
          seguidores?: number | null
          sincronizado_em?: string
          views?: number | null
          visitas_perfil?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ig_conta_dia_ig_user_id_fkey"
            columns: ["ig_user_id"]
            isOneToOne: false
            referencedRelation: "ig_contas"
            referencedColumns: ["ig_user_id"]
          },
        ]
      }
      ig_contas: {
        Row: {
          ativo: boolean
          atualizado_em: string
          backfill_concluido: boolean
          foto_url: string | null
          ig_user_id: string
          nome: string | null
          page_id: string | null
          posts: number | null
          seguidores: number | null
          seguindo: number | null
          username: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          backfill_concluido?: boolean
          foto_url?: string | null
          ig_user_id: string
          nome?: string | null
          page_id?: string | null
          posts?: number | null
          seguidores?: number | null
          seguindo?: number | null
          username: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          backfill_concluido?: boolean
          foto_url?: string | null
          ig_user_id?: string
          nome?: string | null
          page_id?: string | null
          posts?: number | null
          seguidores?: number | null
          seguindo?: number | null
          username?: string
        }
        Relationships: []
      }
      ig_midia_dia: {
        Row: {
          alcance: number | null
          compartilhamentos: number | null
          data: string
          dias_desde_post: number
          interacoes: number | null
          media_id: string
          salvamentos: number | null
          views: number | null
        }
        ComputedFields: never
        Insert: {
          alcance?: number | null
          compartilhamentos?: number | null
          data: string
          dias_desde_post: number
          interacoes?: number | null
          media_id: string
          salvamentos?: number | null
          views?: number | null
        }
        Update: {
          alcance?: number | null
          compartilhamentos?: number | null
          data?: string
          dias_desde_post?: number
          interacoes?: number | null
          media_id?: string
          salvamentos?: number | null
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ig_midia_dia_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "ig_midias"
            referencedColumns: ["media_id"]
          },
          {
            foreignKeyName: "ig_midia_dia_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "vw_ig_midias"
            referencedColumns: ["media_id"]
          },
        ]
      }
      ig_midias: {
        Row: {
          alcance: number | null
          comentarios: number | null
          compartilhamentos: number | null
          curtidas: number | null
          ig_user_id: string
          interacoes: number | null
          legenda: string | null
          media_id: string
          metricas_em: string | null
          metricas_erro: string | null
          metricas_erro_em: string | null
          metricas_falhas: number
          permalink: string | null
          produto: string | null
          publicado_em: string
          raw: NonNullable<Json>
          salvamentos: number | null
          seguidores_ganhos: number | null
          shortcode: string | null
          sincronizado_em: string
          taxa_pulo: number | null
          tempo_medio_ms: number | null
          tempo_total_ms: number | null
          thumbnail_url: string | null
          tipo: string | null
          views: number | null
          visitas_perfil: number | null
        }
        ComputedFields: never
        Insert: {
          alcance?: number | null
          comentarios?: number | null
          compartilhamentos?: number | null
          curtidas?: number | null
          ig_user_id: string
          interacoes?: number | null
          legenda?: string | null
          media_id: string
          metricas_em?: string | null
          metricas_erro?: string | null
          metricas_erro_em?: string | null
          metricas_falhas?: number
          permalink?: string | null
          produto?: string | null
          publicado_em: string
          raw?: NonNullable<Json>
          salvamentos?: number | null
          seguidores_ganhos?: number | null
          shortcode?: string | null
          sincronizado_em?: string
          taxa_pulo?: number | null
          tempo_medio_ms?: number | null
          tempo_total_ms?: number | null
          thumbnail_url?: string | null
          tipo?: string | null
          views?: number | null
          visitas_perfil?: number | null
        }
        Update: {
          alcance?: number | null
          comentarios?: number | null
          compartilhamentos?: number | null
          curtidas?: number | null
          ig_user_id?: string
          interacoes?: number | null
          legenda?: string | null
          media_id?: string
          metricas_em?: string | null
          metricas_erro?: string | null
          metricas_erro_em?: string | null
          metricas_falhas?: number
          permalink?: string | null
          produto?: string | null
          publicado_em?: string
          raw?: NonNullable<Json>
          salvamentos?: number | null
          seguidores_ganhos?: number | null
          shortcode?: string | null
          sincronizado_em?: string
          taxa_pulo?: number | null
          tempo_medio_ms?: number | null
          tempo_total_ms?: number | null
          thumbnail_url?: string | null
          tipo?: string | null
          views?: number | null
          visitas_perfil?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ig_midias_ig_user_id_fkey"
            columns: ["ig_user_id"]
            isOneToOne: false
            referencedRelation: "ig_contas"
            referencedColumns: ["ig_user_id"]
          },
        ]
      }
      ig_sync_runs: {
        Row: {
          detalhes: NonNullable<Json>
          dias_lidos: number | null
          erro: string | null
          gatilho: string
          id: string
          iniciado_em: string
          midias_lidas: number | null
          solicitado_por: string | null
          status: string
          terminado_em: string | null
        }
        ComputedFields: never
        Insert: {
          detalhes?: NonNullable<Json>
          dias_lidos?: number | null
          erro?: string | null
          gatilho: string
          id?: string
          iniciado_em?: string
          midias_lidas?: number | null
          solicitado_por?: string | null
          status?: string
          terminado_em?: string | null
        }
        Update: {
          detalhes?: NonNullable<Json>
          dias_lidos?: number | null
          erro?: string | null
          gatilho?: string
          id?: string
          iniciado_em?: string
          midias_lidas?: number | null
          solicitado_por?: string | null
          status?: string
          terminado_em?: string | null
        }
        Relationships: []
      }
      incorporador_bi_metas: {
        Row: {
          created_at: string
          created_by: string | null
          dias_uteis_override: Json | null
          id: string
          meta_valor: number
          month_ref: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dias_uteis_override?: Json | null
          id?: string
          meta_valor?: number
          month_ref: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dias_uteis_override?: Json | null
          id?: string
          meta_valor?: number
          month_ref?: string
          updated_at?: string
        }
        Relationships: []
      }
      incorporator_goals: {
        Row: {
          created_at: string | null
          efeito_alavanca: number | null
          id: string
          meta: number | null
          month: string
          resultado: number | null
          supermeta: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          efeito_alavanca?: number | null
          id?: string
          meta?: number | null
          month: string
          resultado?: number | null
          supermeta?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          efeito_alavanca?: number | null
          id?: string
          meta?: number | null
          month?: string
          resultado?: number | null
          supermeta?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      integrations: {
        Row: {
          config: Json | null
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          last_sync: string | null
          name: string
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          last_sync?: string | null
          name: string
          type: string
          updated_at?: string | null
        }
        Update: {
          config?: Json | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          last_sync?: string | null
          name?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      jornada_etapas: {
        Row: {
          ativa: boolean
          codigo_trilha: string | null
          created_at: string
          descricao: string | null
          icone: string | null
          id: string
          ordem: number
          slug: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          codigo_trilha?: string | null
          created_at?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          ordem: number
          slug: string
          titulo: string
        }
        Update: {
          ativa?: boolean
          codigo_trilha?: string | null
          created_at?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          ordem?: number
          slug?: string
          titulo?: string
        }
        Relationships: []
      }
      jornada_eventos: {
        Row: {
          deal_id: string
          etapa_id: string
          id: string
          observacao: string | null
          ocorrido_em: string
          registrado_por: string | null
        }
        ComputedFields: never
        Insert: {
          deal_id: string
          etapa_id: string
          id?: string
          observacao?: string | null
          ocorrido_em?: string
          registrado_por?: string | null
        }
        Update: {
          deal_id?: string
          etapa_id?: string
          id?: string
          observacao?: string | null
          ocorrido_em?: string
          registrado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jornada_eventos_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_eventos_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "jornada_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_eventos_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_eventos_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      jornada_mapa_estagios: {
        Row: {
          created_at: string
          etapa_id: string
          stage_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          etapa_id: string
          stage_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          etapa_id?: string
          stage_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornada_mapa_estagios_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "jornada_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornada_mapa_estagios_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: true
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_documents: {
        Row: {
          atualizado_em: string
          busca: unknown
          chunk_ix: number
          contem_numeros: boolean
          conteudo: string
          escopo: string
          hash: string
          id: string
          is_active: boolean
          path: string
          secao: string | null
          tags: string[]
          titulo: string
          trilha: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          busca?: never
          chunk_ix?: number
          contem_numeros?: boolean
          conteudo: string
          escopo: string
          hash: string
          id?: string
          is_active?: boolean
          path: string
          secao?: string | null
          tags?: string[]
          titulo: string
          trilha?: string | null
        }
        Update: {
          atualizado_em?: string
          busca?: never
          chunk_ix?: number
          contem_numeros?: boolean
          conteudo?: string
          escopo?: string
          hash?: string
          id?: string
          is_active?: boolean
          path?: string
          secao?: string | null
          tags?: string[]
          titulo?: string
          trilha?: string | null
        }
        Relationships: []
      }
      late_status_change_attempts: {
        Row: {
          ano_mes: string | null
          attempted_by: string | null
          attempted_by_email: string | null
          attempted_by_role: string | null
          attendee_id: string | null
          attendee_name: string | null
          block_reason: string | null
          closer_name: string | null
          created_at: string
          days_after_meeting: number | null
          id: string
          meeting_scheduled_at: string | null
          new_status: string | null
          old_status: string | null
          slot_id: string | null
          was_blocked: boolean
        }
        ComputedFields: never
        Insert: {
          ano_mes?: string | null
          attempted_by?: string | null
          attempted_by_email?: string | null
          attempted_by_role?: string | null
          attendee_id?: string | null
          attendee_name?: string | null
          block_reason?: string | null
          closer_name?: string | null
          created_at?: string
          days_after_meeting?: number | null
          id?: string
          meeting_scheduled_at?: string | null
          new_status?: string | null
          old_status?: string | null
          slot_id?: string | null
          was_blocked?: boolean
        }
        Update: {
          ano_mes?: string | null
          attempted_by?: string | null
          attempted_by_email?: string | null
          attempted_by_role?: string | null
          attendee_id?: string | null
          attendee_name?: string | null
          block_reason?: string | null
          closer_name?: string | null
          created_at?: string
          days_after_meeting?: number | null
          id?: string
          meeting_scheduled_at?: string | null
          new_status?: string | null
          old_status?: string | null
          slot_id?: string | null
          was_blocked?: boolean
        }
        Relationships: []
      }
      lead_assignments: {
        Row: {
          assigned_date: string
          created_at: string | null
          id: string
          lead_id: string | null
          sdr_name: string
        }
        ComputedFields: never
        Insert: {
          assigned_date: string
          created_at?: string | null
          id?: string
          lead_id?: string | null
          sdr_name: string
        }
        Update: {
          assigned_date?: string
          created_at?: string | null
          id?: string
          lead_id?: string | null
          sdr_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_assignments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_distribution_config: {
        Row: {
          created_at: string | null
          current_count: number | null
          id: string
          is_active: boolean | null
          origin_id: string
          percentage: number
          updated_at: string | null
          user_email: string
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_count?: number | null
          id?: string
          is_active?: boolean | null
          origin_id: string
          percentage?: number
          updated_at?: string | null
          user_email: string
          user_name?: string | null
        }
        Update: {
          created_at?: string | null
          current_count?: number | null
          id?: string
          is_active?: boolean | null
          origin_id?: string
          percentage?: number
          updated_at?: string | null
          user_email?: string
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_distribution_config_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_profiles: {
        Row: {
          bancos: Json | null
          canal_conhecimento: string | null
          contact_id: string | null
          corretora: string | null
          cpf: string | null
          created_at: string
          data_cadastro: string | null
          data_nascimento: string | null
          deal_id: string | null
          email: string | null
          esporte_hobby: string | null
          estado_cidade: string | null
          estado_civil: string | null
          experiencia_imobiliaria: string | null
          faixa_aporte: number | null
          faixa_aporte_descricao: string | null
          fonte_renda: string | null
          gosta_futebol: boolean | null
          icp_level: string | null
          icp_level_name: string | null
          id: string
          imovel_financiado: boolean | null
          instagram: string | null
          interesse_consorcio: string | null
          interesse_holding: boolean | null
          investe: boolean | null
          is_empresario: boolean | null
          ja_constroi: string | null
          lead_score: number | null
          nome_completo: string | null
          num_filhos: number | null
          objetivos_principais: Json | null
          origem: string | null
          perfil_indicacao: string | null
          porte_empresa: number | null
          possui_carro: boolean | null
          possui_consorcio: boolean | null
          possui_divida: boolean | null
          possui_seguros: boolean | null
          precisa_capital_giro: boolean | null
          profissao: string | null
          renda_bruta: number | null
          renda_passiva_meta: number | null
          saldo_fgts: number | null
          situacao_credito: string | null
          tempo_independencia: string | null
          tentou_financiamento: string | null
          time_futebol: string | null
          updated_at: string
          urgencia_operacao: string | null
          valor_capital_giro: number | null
          valor_investido: number | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          bancos?: Json | null
          canal_conhecimento?: string | null
          contact_id?: string | null
          corretora?: string | null
          cpf?: string | null
          created_at?: string
          data_cadastro?: string | null
          data_nascimento?: string | null
          deal_id?: string | null
          email?: string | null
          esporte_hobby?: string | null
          estado_cidade?: string | null
          estado_civil?: string | null
          experiencia_imobiliaria?: string | null
          faixa_aporte?: number | null
          faixa_aporte_descricao?: string | null
          fonte_renda?: string | null
          gosta_futebol?: boolean | null
          icp_level?: string | null
          icp_level_name?: string | null
          id?: string
          imovel_financiado?: boolean | null
          instagram?: string | null
          interesse_consorcio?: string | null
          interesse_holding?: boolean | null
          investe?: boolean | null
          is_empresario?: boolean | null
          ja_constroi?: string | null
          lead_score?: number | null
          nome_completo?: string | null
          num_filhos?: number | null
          objetivos_principais?: Json | null
          origem?: string | null
          perfil_indicacao?: string | null
          porte_empresa?: number | null
          possui_carro?: boolean | null
          possui_consorcio?: boolean | null
          possui_divida?: boolean | null
          possui_seguros?: boolean | null
          precisa_capital_giro?: boolean | null
          profissao?: string | null
          renda_bruta?: number | null
          renda_passiva_meta?: number | null
          saldo_fgts?: number | null
          situacao_credito?: string | null
          tempo_independencia?: string | null
          tentou_financiamento?: string | null
          time_futebol?: string | null
          updated_at?: string
          urgencia_operacao?: string | null
          valor_capital_giro?: number | null
          valor_investido?: number | null
          whatsapp?: string | null
        }
        Update: {
          bancos?: Json | null
          canal_conhecimento?: string | null
          contact_id?: string | null
          corretora?: string | null
          cpf?: string | null
          created_at?: string
          data_cadastro?: string | null
          data_nascimento?: string | null
          deal_id?: string | null
          email?: string | null
          esporte_hobby?: string | null
          estado_cidade?: string | null
          estado_civil?: string | null
          experiencia_imobiliaria?: string | null
          faixa_aporte?: number | null
          faixa_aporte_descricao?: string | null
          fonte_renda?: string | null
          gosta_futebol?: boolean | null
          icp_level?: string | null
          icp_level_name?: string | null
          id?: string
          imovel_financiado?: boolean | null
          instagram?: string | null
          interesse_consorcio?: string | null
          interesse_holding?: boolean | null
          investe?: boolean | null
          is_empresario?: boolean | null
          ja_constroi?: string | null
          lead_score?: number | null
          nome_completo?: string | null
          num_filhos?: number | null
          objetivos_principais?: Json | null
          origem?: string | null
          perfil_indicacao?: string | null
          porte_empresa?: number | null
          possui_carro?: boolean | null
          possui_consorcio?: boolean | null
          possui_divida?: boolean | null
          possui_seguros?: boolean | null
          precisa_capital_giro?: boolean | null
          profissao?: string | null
          renda_bruta?: number | null
          renda_passiva_meta?: number | null
          saldo_fgts?: number | null
          situacao_credito?: string | null
          tempo_independencia?: string | null
          tentou_financiamento?: string | null
          time_futebol?: string | null
          updated_at?: string
          urgencia_operacao?: string | null
          valor_capital_giro?: number | null
          valor_investido?: number | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_profiles_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_profiles_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_touchpoints: {
        Row: {
          ad_id: string | null
          adset_id: string | null
          campaign_id: string | null
          canal_conhecimento: string | null
          channel: string
          created_at: string
          customer_name: string | null
          email_norm: string | null
          event: string
          fbclid: string | null
          id: number
          landing_url: string | null
          net_value: number | null
          occurred_at: string
          origem: string | null
          phone_norm: string | null
          product_name: string | null
          ref_id: string
          sck: string | null
          source_system: string
          src: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_id: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        ComputedFields: never
        Insert: {
          ad_id?: string | null
          adset_id?: string | null
          campaign_id?: string | null
          canal_conhecimento?: string | null
          channel: string
          created_at?: string
          customer_name?: string | null
          email_norm?: string | null
          event: string
          fbclid?: string | null
          id?: number
          landing_url?: string | null
          net_value?: number | null
          occurred_at: string
          origem?: string | null
          phone_norm?: string | null
          product_name?: string | null
          ref_id: string
          sck?: string | null
          source_system: string
          src?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_id?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          ad_id?: string | null
          adset_id?: string | null
          campaign_id?: string | null
          canal_conhecimento?: string | null
          channel?: string
          created_at?: string
          customer_name?: string | null
          email_norm?: string | null
          event?: string
          fbclid?: string | null
          id?: number
          landing_url?: string | null
          net_value?: number | null
          occurred_at?: string
          origem?: string | null
          phone_norm?: string | null
          product_name?: string | null
          ref_id?: string
          sck?: string | null
          source_system?: string
          src?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_id?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      lead_tracking: {
        Row: {
          closer: string | null
          created_at: string | null
          dias_compra: number | null
          id: string
          lead_id: string | null
          perfil: string | null
          produto_final: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          closer?: string | null
          created_at?: string | null
          dias_compra?: number | null
          id?: string
          lead_id?: string | null
          perfil?: string | null
          produto_final?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          closer?: string | null
          created_at?: string | null
          dias_compra?: number | null
          id?: string
          lead_id?: string | null
          perfil?: string | null
          produto_final?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_tracking_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          lead_date: string
          name: string
          origin: string | null
          phone: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          lead_date: string
          name: string
          origin?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          lead_date?: string
          name?: string
          origin?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      limbo_uploads: {
        Row: {
          column_mapping: Json | null
          comparison_results: Json | null
          file_name: string
          id: string
          row_count: number | null
          status: string | null
          storage_path: string
          uploaded_at: string | null
          uploaded_by: string
          uploaded_by_name: string | null
        }
        ComputedFields: never
        Insert: {
          column_mapping?: Json | null
          comparison_results?: Json | null
          file_name: string
          id?: string
          row_count?: number | null
          status?: string | null
          storage_path: string
          uploaded_at?: string | null
          uploaded_by: string
          uploaded_by_name?: string | null
        }
        Update: {
          column_mapping?: Json | null
          comparison_results?: Json | null
          file_name?: string
          id?: string
          row_count?: number | null
          status?: string | null
          storage_path?: string
          uploaded_at?: string | null
          uploaded_by?: string
          uploaded_by_name?: string | null
        }
        Relationships: []
      }
      local_pipeline_stages: {
        Row: {
          color: string | null
          created_at: string | null
          group_id: string | null
          id: string
          is_active: boolean | null
          name: string
          origin_id: string | null
          stage_order: number
          stage_type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          origin_id?: string | null
          stage_order?: number
          stage_type?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          origin_id?: string | null
          stage_order?: number
          stage_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "local_pipeline_stages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "crm_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "local_pipeline_stages_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_sale_attributions: {
        Row: {
          business_unit: string | null
          closer_id: string
          contact_email: string | null
          contact_name: string
          contact_phone: string | null
          contract_paid_at: string
          created_at: string | null
          created_by: string
          deal_id: string | null
          id: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          business_unit?: string | null
          closer_id: string
          contact_email?: string | null
          contact_name: string
          contact_phone?: string | null
          contract_paid_at: string
          created_at?: string | null
          created_by: string
          deal_id?: string | null
          id?: string
          notes?: string | null
        }
        Update: {
          business_unit?: string | null
          closer_id?: string
          contact_email?: string | null
          contact_name?: string
          contact_phone?: string | null
          contract_paid_at?: string
          created_at?: string | null
          created_by?: string
          deal_id?: string | null
          id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "manual_sale_attributions_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_sale_attributions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      mcf_atendimento_access: {
        Row: {
          granted_at: string
          granted_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      mcf_pay_commission_rates: {
        Row: {
          code: string
          created_at: string
          notes: string | null
          rate: number
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          notes?: string | null
          rate?: number
          role: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          notes?: string | null
          rate?: number
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      mcf_pay_config: {
        Row: {
          created_at: string
          id: boolean
          is_active: boolean
          updated_at: string
          updated_by: string | null
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: boolean
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
          webhook_url?: string | null
        }
        Update: {
          created_at?: string
          id?: boolean
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      mcf_pay_dispatch_logs: {
        Row: {
          attempt: number
          created_at: string
          deal_id: string | null
          direction: string
          error_message: string | null
          event: string
          http_status: number | null
          id: string
          next_retry_at: string | null
          payload: Json | null
          response: Json | null
          sent_at: string | null
          signature_preview: string | null
          source: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempt?: number
          created_at?: string
          deal_id?: string | null
          direction?: string
          error_message?: string | null
          event?: string
          http_status?: number | null
          id?: string
          next_retry_at?: string | null
          payload?: Json | null
          response?: Json | null
          sent_at?: string | null
          signature_preview?: string | null
          source?: string | null
          status?: string
        }
        Update: {
          attempt?: number
          created_at?: string
          deal_id?: string | null
          direction?: string
          error_message?: string | null
          event?: string
          http_status?: number | null
          id?: string
          next_retry_at?: string | null
          payload?: Json | null
          response?: Json | null
          sent_at?: string | null
          signature_preview?: string | null
          source?: string | null
          status?: string
        }
        Relationships: []
      }
      meetgeek_sync_state: {
        Row: {
          id: boolean
          last_cursor: string | null
          last_meeting_end_at: string | null
          last_synced_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          last_cursor?: string | null
          last_meeting_end_at?: string | null
          last_synced_at?: string | null
          updated_at?: string
        }
        Update: {
          id?: boolean
          last_cursor?: string | null
          last_meeting_end_at?: string | null
          last_synced_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      meeting_ai_reviews: {
        Row: {
          aderencia_pct: number | null
          closer_id: string | null
          created_at: string
          etapas: NonNullable<Json>
          icp_segment: string | null
          id: string
          meeting_slot_id: string | null
          meeting_type: string | null
          modelo: string | null
          nota_geral: number | null
          pontos_fortes: string[] | null
          pontos_melhoria: string[] | null
          recording_id: string
          resumo: string | null
          script_versao: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aderencia_pct?: number | null
          closer_id?: string | null
          created_at?: string
          etapas?: NonNullable<Json>
          icp_segment?: string | null
          id?: string
          meeting_slot_id?: string | null
          meeting_type?: string | null
          modelo?: string | null
          nota_geral?: number | null
          pontos_fortes?: string[] | null
          pontos_melhoria?: string[] | null
          recording_id: string
          resumo?: string | null
          script_versao: number
          updated_at?: string
        }
        Update: {
          aderencia_pct?: number | null
          closer_id?: string | null
          created_at?: string
          etapas?: NonNullable<Json>
          icp_segment?: string | null
          id?: string
          meeting_slot_id?: string | null
          meeting_type?: string | null
          modelo?: string | null
          nota_geral?: number | null
          pontos_fortes?: string[] | null
          pontos_melhoria?: string[] | null
          recording_id?: string
          resumo?: string | null
          script_versao?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_ai_reviews_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_ai_reviews_meeting_slot_id_fkey"
            columns: ["meeting_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_ai_reviews_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "meeting_recordings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_ai_reviews_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "meeting_recordings_lista"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_recordings: {
        Row: {
          analysis_attempts: number
          analysis_error: string | null
          analysis_status: string
          calendar_event_id: string | null
          closer_id: string | null
          created_at: string
          download_expires_at: string | null
          download_link: string | null
          duration_minutes: number | null
          ended_at: string | null
          highlights: Json | null
          host_email: string | null
          id: string
          ingest_attempts: number
          ingest_error: string | null
          ingest_status: string
          ingested_at: string | null
          join_link: string | null
          language: string | null
          match_method: string | null
          meetgeek_meeting_id: string
          meeting_slot_id: string | null
          participant_emails: string[] | null
          source: string | null
          started_at: string | null
          summary: Json | null
          title: string | null
          transcript: Json | null
          transcript_chars: number | null
          transcript_purged_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis_attempts?: number
          analysis_error?: string | null
          analysis_status?: string
          calendar_event_id?: string | null
          closer_id?: string | null
          created_at?: string
          download_expires_at?: string | null
          download_link?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          highlights?: Json | null
          host_email?: string | null
          id?: string
          ingest_attempts?: number
          ingest_error?: string | null
          ingest_status?: string
          ingested_at?: string | null
          join_link?: string | null
          language?: string | null
          match_method?: string | null
          meetgeek_meeting_id: string
          meeting_slot_id?: string | null
          participant_emails?: string[] | null
          source?: string | null
          started_at?: string | null
          summary?: Json | null
          title?: string | null
          transcript?: Json | null
          transcript_chars?: number | null
          transcript_purged_at?: string | null
          updated_at?: string
        }
        Update: {
          analysis_attempts?: number
          analysis_error?: string | null
          analysis_status?: string
          calendar_event_id?: string | null
          closer_id?: string | null
          created_at?: string
          download_expires_at?: string | null
          download_link?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          highlights?: Json | null
          host_email?: string | null
          id?: string
          ingest_attempts?: number
          ingest_error?: string | null
          ingest_status?: string
          ingested_at?: string | null
          join_link?: string | null
          language?: string | null
          match_method?: string | null
          meetgeek_meeting_id?: string
          meeting_slot_id?: string | null
          participant_emails?: string[] | null
          source?: string | null
          started_at?: string | null
          summary?: Json | null
          title?: string | null
          transcript?: Json | null
          transcript_chars?: number | null
          transcript_purged_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_recordings_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_recordings_meeting_slot_id_fkey"
            columns: ["meeting_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_reminder_settings: {
        Row: {
          ac_field_ids: Json | null
          ac_list_id: number | null
          ac_setup_checklist: Json | null
          ac_setup_confirmed: boolean
          applies_to_bus: string[] | null
          apply_to_r1: boolean
          apply_to_r2: boolean
          enabled_offsets: string[]
          fallback_meeting_link: string | null
          id: number
          is_active: boolean
          updated_at: string
          updated_by: string | null
          whatsapp_meta_language: string
          whatsapp_meta_template: string | null
        }
        ComputedFields: never
        Insert: {
          ac_field_ids?: Json | null
          ac_list_id?: number | null
          ac_setup_checklist?: Json | null
          ac_setup_confirmed?: boolean
          applies_to_bus?: string[] | null
          apply_to_r1?: boolean
          apply_to_r2?: boolean
          enabled_offsets?: string[]
          fallback_meeting_link?: string | null
          id?: number
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
          whatsapp_meta_language?: string
          whatsapp_meta_template?: string | null
        }
        Update: {
          ac_field_ids?: Json | null
          ac_list_id?: number | null
          ac_setup_checklist?: Json | null
          ac_setup_confirmed?: boolean
          applies_to_bus?: string[] | null
          apply_to_r1?: boolean
          apply_to_r2?: boolean
          enabled_offsets?: string[]
          fallback_meeting_link?: string | null
          id?: number
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
          whatsapp_meta_language?: string
          whatsapp_meta_template?: string | null
        }
        Relationships: []
      }
      meeting_reminders_log: {
        Row: {
          ac_contact_id: string | null
          attendee_id: string
          channel: string
          contact_email: string
          error_message: string | null
          id: string
          meeting_slot_id: string
          meeting_type: string
          offset_key: string
          scheduled_at: string | null
          sent_at: string
          skip_reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          ac_contact_id?: string | null
          attendee_id: string
          channel?: string
          contact_email: string
          error_message?: string | null
          id?: string
          meeting_slot_id: string
          meeting_type: string
          offset_key: string
          scheduled_at?: string | null
          sent_at?: string
          skip_reason?: string | null
          status: string
        }
        Update: {
          ac_contact_id?: string | null
          attendee_id?: string
          channel?: string
          contact_email?: string
          error_message?: string | null
          id?: string
          meeting_slot_id?: string
          meeting_type?: string
          offset_key?: string
          scheduled_at?: string | null
          sent_at?: string
          skip_reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_reminders_log_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_reminders_log_meeting_slot_id_fkey"
            columns: ["meeting_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_slot_attendees: {
        Row: {
          already_builds: boolean | null
          attendee_name: string | null
          attendee_phone: string | null
          boas_vindas_r2_whatsapp_enviado_em: string | null
          booked_at: string | null
          booked_by: string | null
          booked_by_ajustado_em: string | null
          booked_by_ajustado_por: string | null
          booked_by_anterior: string | null
          calendly_invitee_uri: string | null
          carrinho_status: string | null
          carrinho_updated_at: string | null
          carrinho_week_start: string | null
          closer_notes: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          contact_id: string | null
          contract_paid_at: string | null
          cpf: string | null
          created_at: string | null
          deal_id: string | null
          decision_maker_type: string | null
          id: string
          is_decision_maker: boolean | null
          is_partner: boolean | null
          is_reschedule: boolean | null
          lead_profile: string | null
          meeting_link: string | null
          meeting_slot_id: string
          notes: string | null
          notified_at: string | null
          outcome_reason: string | null
          outcome_reason_note: string | null
          outcome_set_at: string | null
          outcome_set_by: string | null
          parent_attendee_id: string | null
          partner_name: string | null
          r2_confirmation: string | null
          r2_observations: string | null
          r2_status_id: string | null
          refunded_at: string | null
          status: string | null
          thermometer_ids: string[] | null
          updated_at: string | null
          updated_by: string | null
          video_status: string | null
        }
        ComputedFields: never
        Insert: {
          already_builds?: boolean | null
          attendee_name?: string | null
          attendee_phone?: string | null
          boas_vindas_r2_whatsapp_enviado_em?: string | null
          booked_at?: string | null
          booked_by?: string | null
          booked_by_ajustado_em?: string | null
          booked_by_ajustado_por?: string | null
          booked_by_anterior?: string | null
          calendly_invitee_uri?: string | null
          carrinho_status?: string | null
          carrinho_updated_at?: string | null
          carrinho_week_start?: string | null
          closer_notes?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          contact_id?: string | null
          contract_paid_at?: string | null
          cpf?: string | null
          created_at?: string | null
          deal_id?: string | null
          decision_maker_type?: string | null
          id?: string
          is_decision_maker?: boolean | null
          is_partner?: boolean | null
          is_reschedule?: boolean | null
          lead_profile?: string | null
          meeting_link?: string | null
          meeting_slot_id: string
          notes?: string | null
          notified_at?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          outcome_set_at?: string | null
          outcome_set_by?: string | null
          parent_attendee_id?: string | null
          partner_name?: string | null
          r2_confirmation?: string | null
          r2_observations?: string | null
          r2_status_id?: string | null
          refunded_at?: string | null
          status?: string | null
          thermometer_ids?: string[] | null
          updated_at?: string | null
          updated_by?: string | null
          video_status?: string | null
        }
        Update: {
          already_builds?: boolean | null
          attendee_name?: string | null
          attendee_phone?: string | null
          boas_vindas_r2_whatsapp_enviado_em?: string | null
          booked_at?: string | null
          booked_by?: string | null
          booked_by_ajustado_em?: string | null
          booked_by_ajustado_por?: string | null
          booked_by_anterior?: string | null
          calendly_invitee_uri?: string | null
          carrinho_status?: string | null
          carrinho_updated_at?: string | null
          carrinho_week_start?: string | null
          closer_notes?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          contact_id?: string | null
          contract_paid_at?: string | null
          cpf?: string | null
          created_at?: string | null
          deal_id?: string | null
          decision_maker_type?: string | null
          id?: string
          is_decision_maker?: boolean | null
          is_partner?: boolean | null
          is_reschedule?: boolean | null
          lead_profile?: string | null
          meeting_link?: string | null
          meeting_slot_id?: string
          notes?: string | null
          notified_at?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          outcome_set_at?: string | null
          outcome_set_by?: string | null
          parent_attendee_id?: string | null
          partner_name?: string | null
          r2_confirmation?: string | null
          r2_observations?: string | null
          r2_status_id?: string | null
          refunded_at?: string | null
          status?: string | null
          thermometer_ids?: string[] | null
          updated_at?: string | null
          updated_by?: string | null
          video_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_slot_attendees_booked_by_fkey"
            columns: ["booked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slot_attendees_booked_by_fkey"
            columns: ["booked_by"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "meeting_slot_attendees_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slot_attendees_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slot_attendees_meeting_slot_id_fkey"
            columns: ["meeting_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slot_attendees_parent_attendee_id_fkey"
            columns: ["parent_attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slot_attendees_r2_status_id_fkey"
            columns: ["r2_status_id"]
            isOneToOne: false
            referencedRelation: "r2_status_options"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_slots: {
        Row: {
          booked_by: string | null
          calendly_event_type_uri: string | null
          calendly_event_uri: string | null
          calendly_invitee_uri: string | null
          closer_id: string
          closer_notes: string | null
          contact_id: string | null
          created_at: string | null
          deal_id: string | null
          duration_minutes: number | null
          google_event_id: string | null
          id: string
          is_support_booking: boolean
          lead_type: string | null
          max_attendees: number | null
          meeting_link: string | null
          meeting_type: string | null
          notes: string | null
          scheduled_at: string
          source: string | null
          status: string | null
          updated_at: string | null
          video_conference_link: string | null
        }
        ComputedFields: never
        Insert: {
          booked_by?: string | null
          calendly_event_type_uri?: string | null
          calendly_event_uri?: string | null
          calendly_invitee_uri?: string | null
          closer_id: string
          closer_notes?: string | null
          contact_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          duration_minutes?: number | null
          google_event_id?: string | null
          id?: string
          is_support_booking?: boolean
          lead_type?: string | null
          max_attendees?: number | null
          meeting_link?: string | null
          meeting_type?: string | null
          notes?: string | null
          scheduled_at: string
          source?: string | null
          status?: string | null
          updated_at?: string | null
          video_conference_link?: string | null
        }
        Update: {
          booked_by?: string | null
          calendly_event_type_uri?: string | null
          calendly_event_uri?: string | null
          calendly_invitee_uri?: string | null
          closer_id?: string
          closer_notes?: string | null
          contact_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          duration_minutes?: number | null
          google_event_id?: string | null
          id?: string
          is_support_booking?: boolean
          lead_type?: string | null
          max_attendees?: number | null
          meeting_link?: string | null
          meeting_type?: string | null
          notes?: string | null
          scheduled_at?: string
          source?: string | null
          status?: string | null
          updated_at?: string | null
          video_conference_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_slots_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slots_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slots_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_status_locks: {
        Row: {
          ano_mes: string
          created_at: string
          id: string
          is_active: boolean
          locked_at: string
          locked_by: string | null
          locked_reason: string | null
          unlocked_at: string | null
          unlocked_by: string | null
          unlocked_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          created_at?: string
          id?: string
          is_active?: boolean
          locked_at?: string
          locked_by?: string | null
          locked_reason?: string | null
          unlocked_at?: string | null
          unlocked_by?: string | null
          unlocked_reason?: string | null
          updated_at?: string
        }
        Update: {
          ano_mes?: string
          created_at?: string
          id?: string
          is_active?: boolean
          locked_at?: string
          locked_by?: string | null
          locked_reason?: string | null
          unlocked_at?: string | null
          unlocked_by?: string | null
          unlocked_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      meta_capi_config: {
        Row: {
          descricao: string | null
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          descricao?: string | null
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      meta_capi_events: {
        Row: {
          attempts: number
          contact_id: string | null
          created_at: string
          currency: string | null
          custom_data: NonNullable<Json>
          deal_id: string
          event_id: string
          event_name: string
          event_time: string
          fbtrace_id: string | null
          id: number
          last_error: string | null
          locked_at: string | null
          next_retry_at: string
          response: Json | null
          sent_at: string | null
          source_id: string | null
          source_table: string | null
          status: string
          test_mode: boolean
          value: number | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          contact_id?: string | null
          created_at?: string
          currency?: string | null
          custom_data?: NonNullable<Json>
          deal_id: string
          event_id: string
          event_name: string
          event_time: string
          fbtrace_id?: string | null
          id?: never
          last_error?: string | null
          locked_at?: string | null
          next_retry_at?: string
          response?: Json | null
          sent_at?: string | null
          source_id?: string | null
          source_table?: string | null
          status?: string
          test_mode?: boolean
          value?: number | null
        }
        Update: {
          attempts?: number
          contact_id?: string | null
          created_at?: string
          currency?: string | null
          custom_data?: NonNullable<Json>
          deal_id?: string
          event_id?: string
          event_name?: string
          event_time?: string
          fbtrace_id?: string | null
          id?: never
          last_error?: string | null
          locked_at?: string | null
          next_retry_at?: string
          response?: Json | null
          sent_at?: string | null
          source_id?: string | null
          source_table?: string | null
          status?: string
          test_mode?: boolean
          value?: number | null
        }
        Relationships: []
      }
      meta_capi_optout: {
        Row: {
          contact_root: string
          created_at: string
          created_by: string | null
          motivo: string | null
          origem: string | null
        }
        ComputedFields: never
        Insert: {
          contact_root: string
          created_at?: string
          created_by?: string | null
          motivo?: string | null
          origem?: string | null
        }
        Update: {
          contact_root?: string
          created_at?: string
          created_by?: string | null
          motivo?: string | null
          origem?: string | null
        }
        Relationships: []
      }
      meta_wa_config: {
        Row: {
          allowlist: string[]
          atualizado_em: string
          atualizado_por: string | null
          cooldown_dias: number
          envio_ativo: boolean
          freio_em: string | null
          freio_motivo: string | null
          id: boolean
          numero_exibicao: string
          pausar_se_falha_pct: number
          phone_number_id: string
          ritmo_por_minuto: number
          so_allowlist: boolean
          teto_diario: number
          waba_id: string
          worker_lock_ate: string | null
          worker_run: string | null
        }
        ComputedFields: never
        Insert: {
          allowlist?: string[]
          atualizado_em?: string
          atualizado_por?: string | null
          cooldown_dias?: number
          envio_ativo?: boolean
          freio_em?: string | null
          freio_motivo?: string | null
          id?: boolean
          numero_exibicao?: string
          pausar_se_falha_pct?: number
          phone_number_id?: string
          ritmo_por_minuto?: number
          so_allowlist?: boolean
          teto_diario?: number
          waba_id?: string
          worker_lock_ate?: string | null
          worker_run?: string | null
        }
        Update: {
          allowlist?: string[]
          atualizado_em?: string
          atualizado_por?: string | null
          cooldown_dias?: number
          envio_ativo?: boolean
          freio_em?: string | null
          freio_motivo?: string | null
          id?: boolean
          numero_exibicao?: string
          pausar_se_falha_pct?: number
          phone_number_id?: string
          ritmo_por_minuto?: number
          so_allowlist?: boolean
          teto_diario?: number
          waba_id?: string
          worker_lock_ate?: string | null
          worker_run?: string | null
        }
        Relationships: []
      }
      meta_wa_disparos: {
        Row: {
          acionado_em: string | null
          acionado_por: string | null
          agendado_para: string | null
          atualizado_em: string
          botoes: NonNullable<Json>
          concluido_em: string | null
          criado_em: string
          criado_por: string | null
          erro: string | null
          id: string
          idioma: string
          iniciado_em: string | null
          limite_alvos: number | null
          publico: NonNullable<Json>
          status: string
          template_nome: string
          titulo: string
          total_alvos: number | null
          utm_campaign: string | null
          variaveis: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          acionado_em?: string | null
          acionado_por?: string | null
          agendado_para?: string | null
          atualizado_em?: string
          botoes?: NonNullable<Json>
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          erro?: string | null
          id?: string
          idioma?: string
          iniciado_em?: string | null
          limite_alvos?: number | null
          publico?: NonNullable<Json>
          status?: string
          template_nome: string
          titulo: string
          total_alvos?: number | null
          utm_campaign?: string | null
          variaveis?: NonNullable<Json>
        }
        Update: {
          acionado_em?: string | null
          acionado_por?: string | null
          agendado_para?: string | null
          atualizado_em?: string
          botoes?: NonNullable<Json>
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          erro?: string | null
          id?: string
          idioma?: string
          iniciado_em?: string | null
          limite_alvos?: number | null
          publico?: NonNullable<Json>
          status?: string
          template_nome?: string
          titulo?: string
          total_alvos?: number | null
          utm_campaign?: string | null
          variaveis?: NonNullable<Json>
        }
        Relationships: []
      }
      meta_wa_envios: {
        Row: {
          categoria: string | null
          cobravel: boolean | null
          contact_id: string | null
          criado_em: string
          criado_por: string | null
          deal_id: string | null
          disparo_id: string | null
          entregue_em: string | null
          enviado_em: string | null
          erro_code: number | null
          erro_tipo: string | null
          erro_titulo: string | null
          falhou_em: string | null
          id: string
          lido_em: string | null
          momento: string | null
          motivo_ignorado: string | null
          nome: string | null
          origem: string
          params: Json | null
          phone_key: string
          preco_categoria: string | null
          preco_tipo: string | null
          ref_id: string | null
          respondeu_em: string | null
          status: string
          telefone_e164: string
          template_nome: string
          wamid: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          cobravel?: boolean | null
          contact_id?: string | null
          criado_em?: string
          criado_por?: string | null
          deal_id?: string | null
          disparo_id?: string | null
          entregue_em?: string | null
          enviado_em?: string | null
          erro_code?: number | null
          erro_tipo?: string | null
          erro_titulo?: string | null
          falhou_em?: string | null
          id?: string
          lido_em?: string | null
          momento?: never
          motivo_ignorado?: string | null
          nome?: string | null
          origem: string
          params?: Json | null
          phone_key: string
          preco_categoria?: string | null
          preco_tipo?: string | null
          ref_id?: string | null
          respondeu_em?: string | null
          status?: string
          telefone_e164: string
          template_nome: string
          wamid?: string | null
        }
        Update: {
          categoria?: string | null
          cobravel?: boolean | null
          contact_id?: string | null
          criado_em?: string
          criado_por?: string | null
          deal_id?: string | null
          disparo_id?: string | null
          entregue_em?: string | null
          enviado_em?: string | null
          erro_code?: number | null
          erro_tipo?: string | null
          erro_titulo?: string | null
          falhou_em?: string | null
          id?: string
          lido_em?: string | null
          momento?: never
          motivo_ignorado?: string | null
          nome?: string | null
          origem?: string
          params?: Json | null
          phone_key?: string
          preco_categoria?: string | null
          preco_tipo?: string | null
          ref_id?: string | null
          respondeu_em?: string | null
          status?: string
          telefone_e164?: string
          template_nome?: string
          wamid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meta_wa_envios_disparo_id_fkey"
            columns: ["disparo_id"]
            isOneToOne: false
            referencedRelation: "meta_wa_disparos"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_wa_precos: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          categoria: string
          valor_brl: number | null
          vigente_desde: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          categoria: string
          valor_brl?: number | null
          vigente_desde?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          categoria?: string
          valor_brl?: number | null
          vigente_desde?: string | null
        }
        Relationships: []
      }
      meta_wa_respostas: {
        Row: {
          botao: string | null
          envio_id: string | null
          id: string
          opt_out: boolean
          phone_key: string
          recebido_em: string
          telefone_e164: string
          texto: string | null
          tipo: string | null
          wamid: string
        }
        ComputedFields: never
        Insert: {
          botao?: string | null
          envio_id?: string | null
          id?: string
          opt_out?: boolean
          phone_key: string
          recebido_em?: string
          telefone_e164: string
          texto?: string | null
          tipo?: string | null
          wamid: string
        }
        Update: {
          botao?: string | null
          envio_id?: string | null
          id?: string
          opt_out?: boolean
          phone_key?: string
          recebido_em?: string
          telefone_e164?: string
          texto?: string | null
          tipo?: string | null
          wamid?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_wa_respostas_envio_id_fkey"
            columns: ["envio_id"]
            isOneToOne: false
            referencedRelation: "meta_wa_envios"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_wa_saude: {
        Row: {
          erros: NonNullable<Json>
          id: number
          lido_em: string
          origem: string
          pode_enviar: string | null
          qualidade: string | null
          status_numero: string | null
          tier: string | null
        }
        ComputedFields: never
        Insert: {
          erros?: NonNullable<Json>
          id?: number
          lido_em?: string
          origem?: string
          pode_enviar?: string | null
          qualidade?: string | null
          status_numero?: string | null
          tier?: string | null
        }
        Update: {
          erros?: NonNullable<Json>
          id?: number
          lido_em?: string
          origem?: string
          pode_enviar?: string | null
          qualidade?: string | null
          status_numero?: string | null
          tier?: string | null
        }
        Relationships: []
      }
      meta_wa_templates: {
        Row: {
          botoes: NonNullable<Json>
          categoria: string | null
          corpo: string | null
          idioma: string
          meta_template_id: string | null
          motivo_rejeicao: string | null
          nome: string
          qualidade: string | null
          sincronizado_em: string
          status: string | null
          variaveis: number
        }
        ComputedFields: never
        Insert: {
          botoes?: NonNullable<Json>
          categoria?: string | null
          corpo?: string | null
          idioma?: string
          meta_template_id?: string | null
          motivo_rejeicao?: string | null
          nome: string
          qualidade?: string | null
          sincronizado_em?: string
          status?: string | null
          variaveis?: number
        }
        Update: {
          botoes?: NonNullable<Json>
          categoria?: string | null
          corpo?: string | null
          idioma?: string
          meta_template_id?: string | null
          motivo_rejeicao?: string | null
          nome?: string
          qualidade?: string | null
          sincronizado_em?: string
          status?: string | null
          variaveis?: number
        }
        Relationships: []
      }
      metas_componentes: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          meta_mes_id: string
          nome_componente: string
          ordem: number
          valor_base: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          meta_mes_id: string
          nome_componente: string
          ordem?: number
          valor_base?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          meta_mes_id?: string
          nome_componente?: string
          ordem?: number
          valor_base?: number
        }
        Relationships: [
          {
            foreignKeyName: "metas_componentes_meta_mes_id_fkey"
            columns: ["meta_mes_id"]
            isOneToOne: false
            referencedRelation: "metas_mes"
            referencedColumns: ["id"]
          },
        ]
      }
      metas_mes: {
        Row: {
          area: string
          ativo: boolean
          cargo_base: string
          cargo_catalogo_id: string | null
          competencia: string
          created_at: string
          created_by: string | null
          id: string
          nivel: number | null
          observacao: string | null
          regua_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area: string
          ativo?: boolean
          cargo_base: string
          cargo_catalogo_id?: string | null
          competencia: string
          created_at?: string
          created_by?: string | null
          id?: string
          nivel?: number | null
          observacao?: string | null
          regua_id?: string | null
          updated_at?: string
        }
        Update: {
          area?: string
          ativo?: boolean
          cargo_base?: string
          cargo_catalogo_id?: string | null
          competencia?: string
          created_at?: string
          created_by?: string | null
          id?: string
          nivel?: number | null
          observacao?: string | null
          regua_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metas_mes_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metas_mes_regua_id_fkey"
            columns: ["regua_id"]
            isOneToOne: false
            referencedRelation: "regua_multiplicador"
            referencedColumns: ["id"]
          },
        ]
      }
      mkt_gastos: {
        Row: {
          atualizado_em: string | null
          atualizado_por: string | null
          categoria: string
          comprovante_bytes: number | null
          comprovante_mime: string
          comprovante_nome: string
          comprovante_path: string
          data_pagamento: string
          descricao: string | null
          excluido_em: string | null
          excluido_por: string | null
          forma_pagamento: string
          fornecedor: string
          id: string
          lancado_em: string
          lancado_por: string | null
          lancado_por_nome: string | null
          motivo_exclusao: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string | null
          atualizado_por?: string | null
          categoria: string
          comprovante_bytes?: number | null
          comprovante_mime: string
          comprovante_nome: string
          comprovante_path: string
          data_pagamento: string
          descricao?: string | null
          excluido_em?: string | null
          excluido_por?: string | null
          forma_pagamento: string
          fornecedor: string
          id?: string
          lancado_em?: string
          lancado_por?: string | null
          lancado_por_nome?: string | null
          motivo_exclusao?: string | null
          valor: number
        }
        Update: {
          atualizado_em?: string | null
          atualizado_por?: string | null
          categoria?: string
          comprovante_bytes?: number | null
          comprovante_mime?: string
          comprovante_nome?: string
          comprovante_path?: string
          data_pagamento?: string
          descricao?: string | null
          excluido_em?: string | null
          excluido_por?: string | null
          forma_pagamento?: string
          fornecedor?: string
          id?: string
          lancado_em?: string
          lancado_por?: string | null
          lancado_por_nome?: string | null
          motivo_exclusao?: string | null
          valor?: number
        }
        Relationships: []
      }
      mkt_parametros: {
        Row: {
          atualizado_em: string
          chave: string
          descricao: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          chave: string
          descricao?: string | null
          valor: number
        }
        Update: {
          atualizado_em?: string
          chave?: string
          descricao?: string | null
          valor?: number
        }
        Relationships: []
      }
      mkt_refresh_estado: {
        Row: {
          duracao_ms: number | null
          id: number
          impressao: string | null
          ultima_checagem: string | null
          ultimo_refresh: string | null
          ultimo_resultado: string | null
        }
        ComputedFields: never
        Insert: {
          duracao_ms?: number | null
          id?: number
          impressao?: string | null
          ultima_checagem?: string | null
          ultimo_refresh?: string | null
          ultimo_resultado?: string | null
        }
        Update: {
          duracao_ms?: number | null
          id?: number
          impressao?: string | null
          ultima_checagem?: string | null
          ultimo_refresh?: string | null
          ultimo_resultado?: string | null
        }
        Relationships: []
      }
      no_show_ai_settings: {
        Row: {
          applies_to_roles: string[]
          id: number
          mode: string
          require_evidence: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          applies_to_roles?: string[]
          id?: number
          mode?: string
          require_evidence?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          applies_to_roles?: string[]
          id?: number
          mode?: string
          require_evidence?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      no_show_blocked_attempts: {
        Row: {
          ai_verdict: string | null
          attempt_reason: string
          attempted_by: string
          attendee_id: string | null
          bu_origin_id: string | null
          conflicting_deal_id: string | null
          conflicting_validation_id: string | null
          created_at: string
          deal_id: string | null
          evidence_hash: string | null
          evidence_path: string | null
          id: string
          lead_name: string | null
          lead_phone: string | null
          meeting_slot_id: string | null
          meeting_type: string | null
        }
        ComputedFields: never
        Insert: {
          ai_verdict?: string | null
          attempt_reason: string
          attempted_by: string
          attendee_id?: string | null
          bu_origin_id?: string | null
          conflicting_deal_id?: string | null
          conflicting_validation_id?: string | null
          created_at?: string
          deal_id?: string | null
          evidence_hash?: string | null
          evidence_path?: string | null
          id?: string
          lead_name?: string | null
          lead_phone?: string | null
          meeting_slot_id?: string | null
          meeting_type?: string | null
        }
        Update: {
          ai_verdict?: string | null
          attempt_reason?: string
          attempted_by?: string
          attendee_id?: string | null
          bu_origin_id?: string | null
          conflicting_deal_id?: string | null
          conflicting_validation_id?: string | null
          created_at?: string
          deal_id?: string | null
          evidence_hash?: string | null
          evidence_path?: string | null
          id?: string
          lead_name?: string | null
          lead_phone?: string | null
          meeting_slot_id?: string | null
          meeting_type?: string | null
        }
        Relationships: []
      }
      no_show_validations: {
        Row: {
          ai_extracted_phone: string | null
          ai_model: string | null
          ai_raw_response: Json | null
          ai_reasoning: string | null
          ai_verdict: string | null
          attendee_id: string | null
          bu_origin_id: string | null
          created_at: string
          deal_id: string | null
          evidence_hash: string | null
          evidence_path: string
          final_status: string | null
          human_decision: string | null
          human_justification: string | null
          human_overrode_ai: boolean | null
          id: string
          lead_phone: string | null
          manager_review_at: string | null
          manager_review_by: string | null
          manager_review_notes: string | null
          manager_review_status: string | null
          meeting_slot_id: string | null
          meeting_type: string
          performed_by: string | null
          performed_by_role: string | null
          phone_match: boolean | null
          sdr_justification: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_extracted_phone?: string | null
          ai_model?: string | null
          ai_raw_response?: Json | null
          ai_reasoning?: string | null
          ai_verdict?: string | null
          attendee_id?: string | null
          bu_origin_id?: string | null
          created_at?: string
          deal_id?: string | null
          evidence_hash?: string | null
          evidence_path: string
          final_status?: string | null
          human_decision?: string | null
          human_justification?: string | null
          human_overrode_ai?: boolean | null
          id?: string
          lead_phone?: string | null
          manager_review_at?: string | null
          manager_review_by?: string | null
          manager_review_notes?: string | null
          manager_review_status?: string | null
          meeting_slot_id?: string | null
          meeting_type?: string
          performed_by?: string | null
          performed_by_role?: string | null
          phone_match?: boolean | null
          sdr_justification?: string | null
          updated_at?: string
        }
        Update: {
          ai_extracted_phone?: string | null
          ai_model?: string | null
          ai_raw_response?: Json | null
          ai_reasoning?: string | null
          ai_verdict?: string | null
          attendee_id?: string | null
          bu_origin_id?: string | null
          created_at?: string
          deal_id?: string | null
          evidence_hash?: string | null
          evidence_path?: string
          final_status?: string | null
          human_decision?: string | null
          human_justification?: string | null
          human_overrode_ai?: boolean | null
          id?: string
          lead_phone?: string | null
          manager_review_at?: string | null
          manager_review_by?: string | null
          manager_review_notes?: string | null
          manager_review_status?: string | null
          meeting_slot_id?: string | null
          meeting_type?: string
          performed_by?: string | null
          performed_by_role?: string | null
          phone_match?: boolean | null
          sdr_justification?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      operational_costs: {
        Row: {
          amount: number
          cost_type: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_recurring: boolean | null
          month: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          cost_type: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_recurring?: boolean | null
          month: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          cost_type?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_recurring?: boolean | null
          month?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      organograma: {
        Row: {
          ativo: boolean | null
          cargo_catalogo_id: string | null
          created_at: string | null
          departamento: string | null
          id: string
          parent_id: string | null
          posicao_ordem: number | null
          squad: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cargo_catalogo_id?: string | null
          created_at?: string | null
          departamento?: string | null
          id?: string
          parent_id?: string | null
          posicao_ordem?: number | null
          squad?: string | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          cargo_catalogo_id?: string | null
          created_at?: string | null
          departamento?: string | null
          id?: string
          parent_id?: string | null
          posicao_ordem?: number | null
          squad?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organograma_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organograma_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "organograma"
            referencedColumns: ["id"]
          },
        ]
      }
      outbound_webhook_configs: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          error_count: number
          events: string[]
          headers: NonNullable<Json>
          id: string
          is_active: boolean
          last_error: string | null
          last_triggered_at: string | null
          method: string
          name: string
          product_categories: string[] | null
          secret_token: string | null
          sources: string[]
          success_count: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          error_count?: number
          events?: string[]
          headers?: NonNullable<Json>
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_triggered_at?: string | null
          method?: string
          name: string
          product_categories?: string[] | null
          secret_token?: string | null
          sources?: string[]
          success_count?: number
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          error_count?: number
          events?: string[]
          headers?: NonNullable<Json>
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_triggered_at?: string | null
          method?: string
          name?: string
          product_categories?: string[] | null
          secret_token?: string | null
          sources?: string[]
          success_count?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      outbound_webhook_logs: {
        Row: {
          config_id: string
          created_at: string
          duration_ms: number | null
          error_message: string | null
          event: string
          id: string
          payload: NonNullable<Json>
          response_body: string | null
          response_status: number | null
          success: boolean
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          config_id: string
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event: string
          id?: string
          payload: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          success?: boolean
          transaction_id?: string | null
        }
        Update: {
          config_id?: string
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event?: string
          id?: string
          payload?: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          success?: boolean
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outbound_webhook_logs_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "outbound_webhook_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      outbound_webhook_queue: {
        Row: {
          attempts: number
          config_id: string
          created_at: string
          event: string
          id: string
          last_error: string | null
          next_retry_at: string
          payload: NonNullable<Json>
          response_body: string | null
          response_status: number | null
          sent_at: string | null
          status: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          config_id: string
          created_at?: string
          event: string
          id?: string
          last_error?: string | null
          next_retry_at?: string
          payload: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          sent_at?: string | null
          status?: string
          transaction_id?: string | null
        }
        Update: {
          attempts?: number
          config_id?: string
          created_at?: string
          event?: string
          id?: string
          last_error?: string | null
          next_retry_at?: string
          payload?: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          sent_at?: string | null
          status?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outbound_webhook_queue_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "outbound_webhook_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      outside_offers: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          notes: string | null
          offer_id: string | null
          offer_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          offer_id?: string | null
          offer_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          offer_id?: string | null
          offer_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      page_access_log: {
        Row: {
          created_at: string
          id: string
          path: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          user_id?: string | null
        }
        Relationships: []
      }
      partner_returns: {
        Row: {
          blocked: boolean
          contact_email: string | null
          contact_id: string | null
          contact_name: string | null
          created_at: string
          id: string
          notes: string | null
          original_deal_id: string | null
          partner_product: string
          return_product: string | null
          return_source: string
          return_value: number | null
          reviewed_at: string | null
          reviewed_by: string | null
        }
        ComputedFields: never
        Insert: {
          blocked?: boolean
          contact_email?: string | null
          contact_id?: string | null
          contact_name?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          original_deal_id?: string | null
          partner_product: string
          return_product?: string | null
          return_source: string
          return_value?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          blocked?: boolean
          contact_email?: string | null
          contact_id?: string | null
          contact_name?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          original_deal_id?: string | null
          partner_product?: string
          return_product?: string | null
          return_source?: string
          return_value?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_returns_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      pauta_viral_ajustes: {
        Row: {
          autor: string | null
          criado_em: string
          id: string
          modelo: string | null
          papel: string
          roteiro_antes: Json | null
          roteiro_id: string
          texto: string
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          criado_em?: string
          id?: string
          modelo?: string | null
          papel: string
          roteiro_antes?: Json | null
          roteiro_id: string
          texto: string
          versao?: number | null
        }
        Update: {
          autor?: string | null
          criado_em?: string
          id?: string
          modelo?: string | null
          papel?: string
          roteiro_antes?: Json | null
          roteiro_id?: string
          texto?: string
          versao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pauta_viral_ajustes_roteiro_id_fkey"
            columns: ["roteiro_id"]
            isOneToOne: false
            referencedRelation: "pauta_viral_roteiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pauta_viral_ajustes_roteiro_id_fkey"
            columns: ["roteiro_id"]
            isOneToOne: false
            referencedRelation: "vw_ig_midias"
            referencedColumns: ["roteiro_id"]
          },
        ]
      }
      pauta_viral_coletas: {
        Row: {
          apify_runs: NonNullable<Json>
          atualizada_em: string
          avisos: string | null
          erro: string | null
          gatilho: string
          id: string
          iniciada_em: string
          itens_aceitos: number | null
          itens_recebidos: number | null
          pedido: string | null
          referencias_escolhidas: string[] | null
          roteiros_gerados: number | null
          solicitado_por: string | null
          status: string
          tentativas_ia: number
        }
        ComputedFields: never
        Insert: {
          apify_runs?: NonNullable<Json>
          atualizada_em?: string
          avisos?: string | null
          erro?: string | null
          gatilho: string
          id?: string
          iniciada_em?: string
          itens_aceitos?: number | null
          itens_recebidos?: number | null
          pedido?: string | null
          referencias_escolhidas?: string[] | null
          roteiros_gerados?: number | null
          solicitado_por?: string | null
          status?: string
          tentativas_ia?: number
        }
        Update: {
          apify_runs?: NonNullable<Json>
          atualizada_em?: string
          avisos?: string | null
          erro?: string | null
          gatilho?: string
          id?: string
          iniciada_em?: string
          itens_aceitos?: number | null
          itens_recebidos?: number | null
          pedido?: string | null
          referencias_escolhidas?: string[] | null
          roteiros_gerados?: number | null
          solicitado_por?: string | null
          status?: string
          tentativas_ia?: number
        }
        Relationships: []
      }
      pauta_viral_config: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          hashtags: string[]
          hora_lote: number
          id: number
          instagram_ativo: boolean
          janela_dias: number
          janela_noticias_dias: number
          min_noticias_por_lote: number
          min_views: number
          noticias_ativo: boolean
          perfis: string[]
          posts_por_hashtag: number
          posts_por_perfil: number
          roteiros_por_lote: number
          termos_noticias: string[]
          transcricao: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          hashtags?: string[]
          hora_lote?: number
          id?: number
          instagram_ativo?: boolean
          janela_dias?: number
          janela_noticias_dias?: number
          min_noticias_por_lote?: number
          min_views?: number
          noticias_ativo?: boolean
          perfis?: string[]
          posts_por_hashtag?: number
          posts_por_perfil?: number
          roteiros_por_lote?: number
          termos_noticias?: string[]
          transcricao?: boolean
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          hashtags?: string[]
          hora_lote?: number
          id?: number
          instagram_ativo?: boolean
          janela_dias?: number
          janela_noticias_dias?: number
          min_noticias_por_lote?: number
          min_views?: number
          noticias_ativo?: boolean
          perfis?: string[]
          posts_por_hashtag?: number
          posts_por_perfil?: number
          roteiros_por_lote?: number
          termos_noticias?: string[]
          transcricao?: boolean
        }
        Relationships: []
      }
      pauta_viral_referencias: {
        Row: {
          cobertura: number | null
          coleta_id: string | null
          coletado_em: string
          comentarios: number | null
          curtidas: number | null
          descartada: boolean
          dono: string | null
          duracao_s: number | null
          fontes_noticia: NonNullable<Json>
          id: string
          legenda: string | null
          motivo_descarte: string | null
          origens: string[]
          publicado_em: string | null
          score: number
          short_code: string
          tipo: string
          titulo: string | null
          transcricao: string | null
          url: string
          usada: boolean
          views: number | null
          views_estimadas: boolean
        }
        ComputedFields: never
        Insert: {
          cobertura?: number | null
          coleta_id?: string | null
          coletado_em?: string
          comentarios?: number | null
          curtidas?: number | null
          descartada?: boolean
          dono?: string | null
          duracao_s?: number | null
          fontes_noticia?: NonNullable<Json>
          id?: string
          legenda?: string | null
          motivo_descarte?: string | null
          origens?: string[]
          publicado_em?: string | null
          score?: number
          short_code: string
          tipo: string
          titulo?: string | null
          transcricao?: string | null
          url: string
          usada?: boolean
          views?: number | null
          views_estimadas?: boolean
        }
        Update: {
          cobertura?: number | null
          coleta_id?: string | null
          coletado_em?: string
          comentarios?: number | null
          curtidas?: number | null
          descartada?: boolean
          dono?: string | null
          duracao_s?: number | null
          fontes_noticia?: NonNullable<Json>
          id?: string
          legenda?: string | null
          motivo_descarte?: string | null
          origens?: string[]
          publicado_em?: string | null
          score?: number
          short_code?: string
          tipo?: string
          titulo?: string | null
          transcricao?: string | null
          url?: string
          usada?: boolean
          views?: number | null
          views_estimadas?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "pauta_viral_referencias_coleta_id_fkey"
            columns: ["coleta_id"]
            isOneToOne: false
            referencedRelation: "pauta_viral_coletas"
            referencedColumns: ["id"]
          },
        ]
      }
      pauta_viral_roteiros: {
        Row: {
          ajustado_em: string | null
          coleta_id: string | null
          conferir: NonNullable<Json>
          criado_em: string
          cta: string
          duracao_estimada_s: number | null
          fechamento: string
          gancho_a: string
          gancho_b: string
          id: string
          legenda: string
          lote: string
          modelo: string | null
          o_que_adaptamos: string
          observacao: string | null
          palavra_chave: string
          pilar: string
          pontos: NonNullable<Json>
          por_que_viralizou: string
          referencia_id: string | null
          status: string
          status_em: string | null
          status_por: string | null
          tema: string
          texto_tela: string
          url_publicada: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          ajustado_em?: string | null
          coleta_id?: string | null
          conferir?: NonNullable<Json>
          criado_em?: string
          cta: string
          duracao_estimada_s?: number | null
          fechamento: string
          gancho_a: string
          gancho_b: string
          id?: string
          legenda: string
          lote?: string
          modelo?: string | null
          o_que_adaptamos: string
          observacao?: string | null
          palavra_chave: string
          pilar: string
          pontos?: NonNullable<Json>
          por_que_viralizou: string
          referencia_id?: string | null
          status?: string
          status_em?: string | null
          status_por?: string | null
          tema: string
          texto_tela: string
          url_publicada?: string | null
          versao?: number
        }
        Update: {
          ajustado_em?: string | null
          coleta_id?: string | null
          conferir?: NonNullable<Json>
          criado_em?: string
          cta?: string
          duracao_estimada_s?: number | null
          fechamento?: string
          gancho_a?: string
          gancho_b?: string
          id?: string
          legenda?: string
          lote?: string
          modelo?: string | null
          o_que_adaptamos?: string
          observacao?: string | null
          palavra_chave?: string
          pilar?: string
          pontos?: NonNullable<Json>
          por_que_viralizou?: string
          referencia_id?: string | null
          status?: string
          status_em?: string | null
          status_por?: string | null
          tema?: string
          texto_tela?: string
          url_publicada?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "pauta_viral_roteiros_coleta_id_fkey"
            columns: ["coleta_id"]
            isOneToOne: false
            referencedRelation: "pauta_viral_coletas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pauta_viral_roteiros_referencia_id_fkey"
            columns: ["referencia_id"]
            isOneToOne: false
            referencedRelation: "pauta_viral_referencias"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_permissions: {
        Row: {
          can_edit: boolean | null
          can_view: boolean | null
          created_at: string | null
          group_id: string | null
          id: string
          origin_id: string | null
          role: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          can_edit?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          group_id?: string | null
          id?: string
          origin_id?: string | null
          role: string
          updated_at?: string | null
        }
        Update: {
          can_edit?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          group_id?: string | null
          id?: string
          origin_id?: string | null
          role?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_permissions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "crm_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_permissions_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_docs: {
        Row: {
          ativo: boolean
          categoria: Database["public"]["Enums"]["playbook_categoria"]
          conteudo_rico: string | null
          created_at: string
          criado_por: string | null
          data_publicacao: string
          descricao: string | null
          id: string
          link_url: string | null
          obrigatorio: boolean
          role: Database["public"]["Enums"]["playbook_role"]
          storage_path: string | null
          storage_url: string | null
          tipo_conteudo: Database["public"]["Enums"]["playbook_tipo_conteudo"]
          titulo: string
          updated_at: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: Database["public"]["Enums"]["playbook_categoria"]
          conteudo_rico?: string | null
          created_at?: string
          criado_por?: string | null
          data_publicacao?: string
          descricao?: string | null
          id?: string
          link_url?: string | null
          obrigatorio?: boolean
          role: Database["public"]["Enums"]["playbook_role"]
          storage_path?: string | null
          storage_url?: string | null
          tipo_conteudo: Database["public"]["Enums"]["playbook_tipo_conteudo"]
          titulo: string
          updated_at?: string
          versao?: string
        }
        Update: {
          ativo?: boolean
          categoria?: Database["public"]["Enums"]["playbook_categoria"]
          conteudo_rico?: string | null
          created_at?: string
          criado_por?: string | null
          data_publicacao?: string
          descricao?: string | null
          id?: string
          link_url?: string | null
          obrigatorio?: boolean
          role?: Database["public"]["Enums"]["playbook_role"]
          storage_path?: string | null
          storage_url?: string | null
          tipo_conteudo?: Database["public"]["Enums"]["playbook_tipo_conteudo"]
          titulo?: string
          updated_at?: string
          versao?: string
        }
        Relationships: []
      }
      playbook_reads: {
        Row: {
          confirmado_em: string | null
          created_at: string
          id: string
          lido_em: string | null
          notion_page_id: string | null
          playbook_doc_id: string
          status: Database["public"]["Enums"]["playbook_read_status"]
          ultima_acao_em: string
          updated_at: string
          user_id: string
          visualizacoes_qtd: number
        }
        ComputedFields: never
        Insert: {
          confirmado_em?: string | null
          created_at?: string
          id?: string
          lido_em?: string | null
          notion_page_id?: string | null
          playbook_doc_id: string
          status?: Database["public"]["Enums"]["playbook_read_status"]
          ultima_acao_em?: string
          updated_at?: string
          user_id: string
          visualizacoes_qtd?: number
        }
        Update: {
          confirmado_em?: string | null
          created_at?: string
          id?: string
          lido_em?: string | null
          notion_page_id?: string | null
          playbook_doc_id?: string
          status?: Database["public"]["Enums"]["playbook_read_status"]
          ultima_acao_em?: string
          updated_at?: string
          user_id?: string
          visualizacoes_qtd?: number
        }
        Relationships: [
          {
            foreignKeyName: "playbook_reads_playbook_doc_id_fkey"
            columns: ["playbook_doc_id"]
            isOneToOne: false
            referencedRelation: "playbook_docs"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_venda_anamnese_pendente: {
        Row: {
          anamnese: NonNullable<Json>
          aplicada_em: string | null
          cpf: string | null
          created_at: string
          deal_id: string | null
          email: string | null
          external_id: string | null
          harvey_cliente_id: string | null
          id: string
          phone_suffix: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anamnese: NonNullable<Json>
          aplicada_em?: string | null
          cpf?: string | null
          created_at?: string
          deal_id?: string | null
          email?: string | null
          external_id?: string | null
          harvey_cliente_id?: string | null
          id?: string
          phone_suffix?: string | null
          updated_at?: string
        }
        Update: {
          anamnese?: NonNullable<Json>
          aplicada_em?: string | null
          cpf?: string | null
          created_at?: string
          deal_id?: string | null
          email?: string | null
          external_id?: string | null
          harvey_cliente_id?: string | null
          id?: string
          phone_suffix?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pos_venda_disponibilidade: {
        Row: {
          created_at: string
          dia_semana: number
          gerente_id: string
          horario: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia_semana: number
          gerente_id: string
          horario: string
          id?: string
        }
        Update: {
          created_at?: string
          dia_semana?: number
          gerente_id?: string
          horario?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_disponibilidade_gerente_id_fkey"
            columns: ["gerente_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_disponibilidade_gerente_id_fkey"
            columns: ["gerente_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      pos_venda_distribuicao: {
        Row: {
          ativo: boolean
          created_at: string
          percentual: number
          profile_id: string
          recebidos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          percentual?: number
          profile_id: string
          recebidos?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          percentual?: number
          profile_id?: string
          recebidos?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_distribuicao_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_distribuicao_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      pos_venda_entrada_falhas: {
        Row: {
          created_at: string
          erro: string | null
          id: string
          transacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          erro?: string | null
          id?: string
          transacao_id?: string | null
        }
        Update: {
          created_at?: string
          erro?: string | null
          id?: string
          transacao_id?: string | null
        }
        Relationships: []
      }
      pos_venda_gerente_contato: {
        Row: {
          created_at: string
          profile_id: string
          telefone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          profile_id: string
          telefone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          telefone?: string
          updated_at?: string
        }
        Relationships: []
      }
      pos_venda_harvey_gerente_envios: {
        Row: {
          created_at: string
          deal_id: string
          erro: string | null
          gerente_id: string | null
          http_status: number | null
          id: string
          payload: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deal_id: string
          erro?: string | null
          gerente_id?: string | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          status: string
        }
        Update: {
          created_at?: string
          deal_id?: string
          erro?: string | null
          gerente_id?: string | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          status?: string
        }
        Relationships: []
      }
      pos_venda_reunioes: {
        Row: {
          convite_enviado_em: string | null
          created_at: string
          created_by: string | null
          deal_id: string
          duracao_min: number
          gerente_id: string
          google_event_id: string | null
          id: string
          inicio: string
          link_reuniao: string | null
          observacao: string | null
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          convite_enviado_em?: string | null
          created_at?: string
          created_by?: string | null
          deal_id: string
          duracao_min?: number
          gerente_id: string
          google_event_id?: string | null
          id?: string
          inicio: string
          link_reuniao?: string | null
          observacao?: string | null
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          convite_enviado_em?: string | null
          created_at?: string
          created_by?: string | null
          deal_id?: string
          duracao_min?: number
          gerente_id?: string
          google_event_id?: string | null
          id?: string
          inicio?: string
          link_reuniao?: string | null
          observacao?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_reunioes_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_reunioes_gerente_id_fkey"
            columns: ["gerente_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_reunioes_gerente_id_fkey"
            columns: ["gerente_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      pos_venda_vinculos_terceiros: {
        Row: {
          consentimento: NonNullable<Json>
          created_at: string
          deal_id: string | null
          id: string
          motivo: string | null
          origem: string
          payload: NonNullable<Json>
          revogado_em: string | null
          status: string
          terceiro_contact_id: string | null
          terceiro_cpf: string | null
          terceiro_email: string | null
          terceiro_nome: string | null
          terceiro_telefone: string | null
          titular_cpf: string
          transacao_titular_id: string | null
          updated_at: string
          vinculo_harvey_id: string
        }
        ComputedFields: never
        Insert: {
          consentimento?: NonNullable<Json>
          created_at?: string
          deal_id?: string | null
          id?: string
          motivo?: string | null
          origem?: string
          payload?: NonNullable<Json>
          revogado_em?: string | null
          status?: string
          terceiro_contact_id?: string | null
          terceiro_cpf?: string | null
          terceiro_email?: string | null
          terceiro_nome?: string | null
          terceiro_telefone?: string | null
          titular_cpf: string
          transacao_titular_id?: string | null
          updated_at?: string
          vinculo_harvey_id: string
        }
        Update: {
          consentimento?: NonNullable<Json>
          created_at?: string
          deal_id?: string | null
          id?: string
          motivo?: string | null
          origem?: string
          payload?: NonNullable<Json>
          revogado_em?: string | null
          status?: string
          terceiro_contact_id?: string | null
          terceiro_cpf?: string | null
          terceiro_email?: string | null
          terceiro_nome?: string | null
          terceiro_telefone?: string | null
          titular_cpf?: string
          transacao_titular_id?: string | null
          updated_at?: string
          vinculo_harvey_id?: string
        }
        Relationships: []
      }
      premiacao_ganhadores: {
        Row: {
          created_at: string
          employee_id: string | null
          id: string
          posicao: number
          premiacao_id: string
          premio_recebido: string | null
          squad: string | null
          valor_final: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id?: string | null
          id?: string
          posicao: number
          premiacao_id: string
          premio_recebido?: string | null
          squad?: string | null
          valor_final?: number | null
        }
        Update: {
          created_at?: string
          employee_id?: string | null
          id?: string
          posicao?: number
          premiacao_id?: string
          premio_recebido?: string | null
          squad?: string | null
          valor_final?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "premiacao_ganhadores_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premiacao_ganhadores_premiacao_id_fkey"
            columns: ["premiacao_id"]
            isOneToOne: false
            referencedRelation: "premiacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      premiacoes: {
        Row: {
          bu: string
          cargos_elegiveis: string[]
          created_at: string
          created_by: string | null
          data_fim: string
          data_inicio: string
          descricao: string | null
          id: string
          metrica_config: Json | null
          metrica_ranking: string
          nome: string
          premio_descricao: string
          premio_valor: number | null
          qtd_ganhadores: number
          status: string
          tipo_competicao: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu: string
          cargos_elegiveis?: string[]
          created_at?: string
          created_by?: string | null
          data_fim: string
          data_inicio: string
          descricao?: string | null
          id?: string
          metrica_config?: Json | null
          metrica_ranking: string
          nome: string
          premio_descricao: string
          premio_valor?: number | null
          qtd_ganhadores?: number
          status?: string
          tipo_competicao?: string
          updated_at?: string
        }
        Update: {
          bu?: string
          cargos_elegiveis?: string[]
          created_at?: string
          created_by?: string | null
          data_fim?: string
          data_inicio?: string
          descricao?: string | null
          id?: string
          metrica_config?: Json | null
          metrica_ranking?: string
          nome?: string
          premio_descricao?: string
          premio_valor?: number | null
          qtd_ganhadores?: number
          status?: string
          tipo_competicao?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "premiacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premiacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      presenca_config_bu: {
        Row: {
          bu: string
          created_at: string
          horario_aviso: string
          horario_corte: string
          leads_por_reuniao: number
          lider_profile_id: string | null
          reunioes_por_closer: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu: string
          created_at?: string
          horario_aviso?: string
          horario_corte?: string
          leads_por_reuniao: number
          lider_profile_id?: string | null
          reunioes_por_closer: number
          updated_at?: string
        }
        Update: {
          bu?: string
          created_at?: string
          horario_aviso?: string
          horario_corte?: string
          leads_por_reuniao?: number
          lider_profile_id?: string | null
          reunioes_por_closer?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presenca_config_bu_lider_profile_id_fkey"
            columns: ["lider_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presenca_config_bu_lider_profile_id_fkey"
            columns: ["lider_profile_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      presenca_config_pessoas: {
        Row: {
          bu: string | null
          created_at: string
          id: string
          observacao: string | null
          profile_id: string
          regra: string
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu?: string | null
          created_at?: string
          id?: string
          observacao?: string | null
          profile_id: string
          regra: string
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          bu?: string | null
          created_at?: string
          id?: string
          observacao?: string | null
          profile_id?: string
          regra?: string
          tipo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presenca_config_pessoas_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presenca_config_pessoas_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      presenca_confirmacoes: {
        Row: {
          bu: string
          confirmado_em: string
          confirmado_por: string | null
          created_at: string
          data: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu: string
          confirmado_em?: string
          confirmado_por?: string | null
          created_at?: string
          data: string
          id?: string
          updated_at?: string
        }
        Update: {
          bu?: string
          confirmado_em?: string
          confirmado_por?: string | null
          created_at?: string
          data?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      presenca_correcoes: {
        Row: {
          bu: string
          corrigido_em: string
          corrigido_por: string | null
          created_at: string
          data: string
          id: string
          motivo: string
          presente: boolean
          profile_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu: string
          corrigido_em?: string
          corrigido_por?: string | null
          created_at?: string
          data: string
          id?: string
          motivo: string
          presente: boolean
          profile_id: string
          tipo: string
          updated_at?: string
        }
        Update: {
          bu?: string
          corrigido_em?: string
          corrigido_por?: string | null
          created_at?: string
          data?: string
          id?: string
          motivo?: string
          presente?: boolean
          profile_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presenca_correcoes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presenca_correcoes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      process_rules: {
        Row: {
          applies_from: string
          bu: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          role: string
          rule_key: string
          rule_value: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          applies_from?: string
          bu?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          role: string
          rule_key: string
          rule_value?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          applies_from?: string
          bu?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          role?: string
          rule_key?: string
          rule_value?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      processo_etapas: {
        Row: {
          chave: string
          id: string
          ordem: number
          processo_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          id?: string
          ordem?: number
          processo_id: string
          titulo: string
        }
        Update: {
          chave?: string
          id?: string
          ordem?: number
          processo_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "processo_etapas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processo_materiais: {
        Row: {
          arquivo_nome: string | null
          arquivo_path: string | null
          assunto: string | null
          ativo: boolean
          conteudo: string | null
          created_at: string | null
          created_by: string | null
          etapa_id: string
          id: string
          link_url: string | null
          observacao: string | null
          ordem: number
          processo_id: string
          responsavel_id: string | null
          status: string
          tipo: string
          titulo: string
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          assunto?: string | null
          ativo?: boolean
          conteudo?: string | null
          created_at?: string | null
          created_by?: string | null
          etapa_id: string
          id?: string
          link_url?: string | null
          observacao?: string | null
          ordem?: number
          processo_id: string
          responsavel_id?: string | null
          status?: string
          tipo: string
          titulo: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          assunto?: string | null
          ativo?: boolean
          conteudo?: string | null
          created_at?: string | null
          created_by?: string | null
          etapa_id?: string
          id?: string
          link_url?: string | null
          observacao?: string | null
          ordem?: number
          processo_id?: string
          responsavel_id?: string | null
          status?: string
          tipo?: string
          titulo?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processo_materiais_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "processo_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_materiais_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_materiais_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_materiais_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      processo_materiais_historico: {
        Row: {
          alterado_em: string | null
          alterado_por: string | null
          campo: string
          id: string
          material_id: string
          valor_antigo: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string | null
          alterado_por?: string | null
          campo: string
          id?: string
          material_id: string
          valor_antigo?: string | null
          valor_novo?: string | null
        }
        Update: {
          alterado_em?: string | null
          alterado_por?: string | null
          campo?: string
          id?: string
          material_id?: string
          valor_antigo?: string | null
          valor_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processo_materiais_historico_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "processo_materiais"
            referencedColumns: ["id"]
          },
        ]
      }
      processos: {
        Row: {
          chave: string
          created_at: string | null
          descricao: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          nome: string
        }
        Update: {
          chave?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      product_configurations: {
        Row: {
          count_in_dashboard: boolean | null
          created_at: string | null
          display_name: string | null
          id: string
          is_active: boolean | null
          notes: string | null
          product_category: string
          product_code: string | null
          product_name: string
          reference_price: number | null
          target_bu: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          count_in_dashboard?: boolean | null
          created_at?: string | null
          display_name?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          product_category?: string
          product_code?: string | null
          product_name: string
          reference_price?: number | null
          target_bu?: string | null
          updated_at?: string | null
        }
        Update: {
          count_in_dashboard?: boolean | null
          created_at?: string | null
          display_name?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          product_category?: string
          product_code?: string | null
          product_name?: string
          reference_price?: number | null
          target_bu?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      product_name_aliases: {
        Row: {
          alias: string
          canonical_product_name: string
          created_at: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          alias: string
          canonical_product_name: string
          created_at?: string
          notes?: string | null
        }
        Update: {
          alias?: string
          canonical_product_name?: string
          created_at?: string
          notes?: string | null
        }
        Relationships: []
      }
      product_price_history: {
        Row: {
          changed_by: string | null
          created_at: string
          effective_from: string
          id: string
          new_price: number
          notes: string | null
          old_price: number
          product_config_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          effective_from?: string
          id?: string
          new_price: number
          notes?: string | null
          old_price: number
          product_config_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          effective_from?: string
          id?: string
          new_price?: number
          notes?: string | null
          old_price?: number
          product_config_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_price_history_product_config_id_fkey"
            columns: ["product_config_id"]
            isOneToOne: false
            referencedRelation: "product_configurations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_price_history_product_config_id_fkey"
            columns: ["product_config_id"]
            isOneToOne: false
            referencedRelation: "vw_produtos_cadastrados_sem_bu"
            referencedColumns: ["product_configuration_id"]
          },
        ]
      }
      produtos_descontinuados: {
        Row: {
          descontinuado_em: string
          observacao: string | null
          product_name: string
        }
        ComputedFields: never
        Insert: {
          descontinuado_em?: string
          observacao?: string | null
          product_name: string
        }
        Update: {
          descontinuado_em?: string
          observacao?: string | null
          product_name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          access_status: string | null
          agenda_visao_completa_bus: string[]
          avatar_url: string | null
          blocked_until: string | null
          can_book_r2: boolean | null
          can_cancel_meeting: boolean
          can_handle_no_show: boolean
          can_link_contract: boolean
          can_manage_agenda: boolean
          can_transfer_leads: boolean
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          last_login_at: string | null
          mcf_pay_closer_code: string | null
          mcf_pay_sdr_code: string | null
          show_on_tv: boolean | null
          squad: string[] | null
          updated_at: string | null
          whatsapp_signature: string | null
        }
        ComputedFields: never
        Insert: {
          access_status?: string | null
          agenda_visao_completa_bus?: string[]
          avatar_url?: string | null
          blocked_until?: string | null
          can_book_r2?: boolean | null
          can_cancel_meeting?: boolean
          can_handle_no_show?: boolean
          can_link_contract?: boolean
          can_manage_agenda?: boolean
          can_transfer_leads?: boolean
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          last_login_at?: string | null
          mcf_pay_closer_code?: string | null
          mcf_pay_sdr_code?: string | null
          show_on_tv?: boolean | null
          squad?: string[] | null
          updated_at?: string | null
          whatsapp_signature?: string | null
        }
        Update: {
          access_status?: string | null
          agenda_visao_completa_bus?: string[]
          avatar_url?: string | null
          blocked_until?: string | null
          can_book_r2?: boolean | null
          can_cancel_meeting?: boolean
          can_handle_no_show?: boolean
          can_link_contract?: boolean
          can_manage_agenda?: boolean
          can_transfer_leads?: boolean
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          last_login_at?: string | null
          mcf_pay_closer_code?: string | null
          mcf_pay_sdr_code?: string | null
          show_on_tv?: boolean | null
          squad?: string[] | null
          updated_at?: string | null
          whatsapp_signature?: string | null
        }
        Relationships: []
      }
      project_comments: {
        Row: {
          comment: string
          created_at: string | null
          id: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string | null
          id?: string
          project_id: string
          user_id: string
        }
        Update: {
          comment?: string
          created_at?: string | null
          id?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          name: string
          progress: number | null
          responsible_id: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["project_status"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          name: string
          progress?: number | null
          responsible_id?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          name?: string
          progress?: number | null
          responsible_id?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      qualification_field_configs: {
        Row: {
          created_at: string | null
          created_by: string | null
          fields: NonNullable<Json>
          group_id: string | null
          id: string
          is_active: boolean | null
          origin_id: string | null
          scope_type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          fields?: NonNullable<Json>
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          origin_id?: string | null
          scope_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          fields?: NonNullable<Json>
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          origin_id?: string | null
          scope_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qualification_field_configs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualification_field_configs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "qualification_field_configs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "crm_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualification_field_configs_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      r2_daily_slots: {
        Row: {
          closer_id: string
          created_at: string | null
          created_by: string | null
          google_meet_link: string | null
          id: string
          slot_date: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          created_at?: string | null
          created_by?: string | null
          google_meet_link?: string | null
          id?: string
          slot_date: string
          start_time: string
        }
        Update: {
          closer_id?: string
          created_at?: string | null
          created_by?: string | null
          google_meet_link?: string | null
          id?: string
          slot_date?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "r2_daily_slots_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
        ]
      }
      r2_special_markings: {
        Row: {
          active: boolean
          badge_label: string
          bg_color: string
          closer_r1_employee_id: string
          created_at: string
          created_by: string | null
          icon: string
          id: string
          name: string
          require_contract_paid: boolean
          required_channel: string | null
          text_color: string
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          badge_label: string
          bg_color?: string
          closer_r1_employee_id: string
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          name: string
          require_contract_paid?: boolean
          required_channel?: string | null
          text_color?: string
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          badge_label?: string
          bg_color?: string
          closer_r1_employee_id?: string
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          name?: string
          require_contract_paid?: boolean
          required_channel?: string | null
          text_color?: string
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "r2_special_markings_closer_r1_employee_id_fkey"
            columns: ["closer_r1_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      r2_status_options: {
        Row: {
          color: string
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          color?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      r2_thermometer_options: {
        Row: {
          color: string
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          color?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      r2_vendas_extras: {
        Row: {
          attendee_email: string | null
          attendee_name: string
          attendee_phone: string | null
          closer_id: string | null
          created_at: string | null
          created_by: string | null
          hubla_transaction_id: string | null
          id: string
          notes: string | null
          sale_date: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          attendee_email?: string | null
          attendee_name: string
          attendee_phone?: string | null
          closer_id?: string | null
          created_at?: string | null
          created_by?: string | null
          hubla_transaction_id?: string | null
          id?: string
          notes?: string | null
          sale_date?: string | null
          week_start: string
        }
        Update: {
          attendee_email?: string | null
          attendee_name?: string
          attendee_phone?: string | null
          closer_id?: string | null
          created_at?: string | null
          created_by?: string | null
          hubla_transaction_id?: string | null
          id?: string
          notes?: string | null
          sale_date?: string | null
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "r2_vendas_extras_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "r2_vendas_extras_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "hubla_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "r2_vendas_extras_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "mkt_sale_attribution"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "r2_vendas_extras_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_linhas_marcadas_como_eco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "r2_vendas_extras_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_venda_dono"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "r2_vendas_extras_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_base"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "r2_vendas_extras_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_painel"
            referencedColumns: ["id"]
          },
        ]
      }
      regra_transferencia_r1_parado: {
        Row: {
          ativo: boolean
          atualizado_em: string
          dias: number
          dono_destino_email: string
          etapa_destino_id: string | null
          etapa_origem_id: string
          id: number
          observacao: string | null
          origem_id: string
          r1_a_partir_de: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          dias?: number
          dono_destino_email: string
          etapa_destino_id?: string | null
          etapa_origem_id: string
          id?: number
          observacao?: string | null
          origem_id: string
          r1_a_partir_de: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          dias?: number
          dono_destino_email?: string
          etapa_destino_id?: string | null
          etapa_origem_id?: string
          id?: number
          observacao?: string | null
          origem_id?: string
          r1_a_partir_de?: string
        }
        Relationships: []
      }
      regua_faixas: {
        Row: {
          created_at: string
          faixa_ate: number
          faixa_de: number
          id: string
          multiplicador: number
          ordem: number
          regua_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          faixa_ate: number
          faixa_de: number
          id?: string
          multiplicador: number
          ordem?: number
          regua_id: string
        }
        Update: {
          created_at?: string
          faixa_ate?: number
          faixa_de?: number
          id?: string
          multiplicador?: number
          ordem?: number
          regua_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "regua_faixas_regua_id_fkey"
            columns: ["regua_id"]
            isOneToOne: false
            referencedRelation: "regua_multiplicador"
            referencedColumns: ["id"]
          },
        ]
      }
      regua_multiplicador: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome_regua: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome_regua: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome_regua?: string
          updated_at?: string
        }
        Relationships: []
      }
      relatorio_diario_snapshots: {
        Row: {
          bu: string
          data: string
          gerado_em: string
          metrica: string
          revisao: number
          status: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          bu: string
          data: string
          gerado_em?: string
          metrica: string
          revisao?: number
          status?: string
          valor?: number | null
        }
        Update: {
          bu?: string
          data?: string
          gerado_em?: string
          metrica?: string
          revisao?: number
          status?: string
          valor?: number | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string | null
          created_by: string | null
          data: Json | null
          end_date: string | null
          id: string
          name: string
          start_date: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          end_date?: string | null
          id?: string
          name: string
          start_date?: string | null
          type: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          data?: Json | null
          end_date?: string | null
          id?: string
          name?: string
          start_date?: string | null
          type?: string
        }
        Relationships: []
      }
      resgate_base_incorporador_20261015: {
        Row: {
          a010: boolean | null
          contact_id: string | null
          deal_id: string | null
          feito: boolean | null
          name: string | null
          rn: number | null
          sdr: string | null
          tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          a010?: boolean | null
          contact_id?: string | null
          deal_id?: string | null
          feito?: boolean | null
          name?: string | null
          rn?: number | null
          sdr?: string | null
          tags?: string[] | null
        }
        Update: {
          a010?: boolean | null
          contact_id?: string | null
          deal_id?: string | null
          feito?: boolean | null
          name?: string | null
          rn?: number | null
          sdr?: string | null
          tags?: string[] | null
        }
        Relationships: []
      }
      resumo_semanal_closers_envios: {
        Row: {
          bu: string
          created_at: string
          destinatarios: string[]
          erro: string | null
          id: string
          semana_inicio: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu: string
          created_at?: string
          destinatarios?: string[]
          erro?: string | null
          id?: string
          semana_inicio: string
          status?: string
          updated_at?: string
        }
        Update: {
          bu?: string
          created_at?: string
          destinatarios?: string[]
          erro?: string | null
          id?: string
          semana_inicio?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      rh_announcements: {
        Row: {
          ativo: boolean
          conteudo: string
          created_at: string
          created_by: string | null
          data_expiracao: string | null
          data_publicacao: string
          destaque: boolean
          id: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo: string
          created_at?: string
          created_by?: string | null
          data_expiracao?: string | null
          data_publicacao?: string
          destaque?: boolean
          id?: string
          tipo?: string
          titulo: string
        }
        Update: {
          ativo?: boolean
          conteudo?: string
          created_at?: string
          created_by?: string | null
          data_expiracao?: string | null
          data_publicacao?: string
          destaque?: boolean
          id?: string
          tipo?: string
          titulo?: string
        }
        Relationships: []
      }
      rh_nfse: {
        Row: {
          ano: number
          arquivo_url: string | null
          created_at: string | null
          created_by: string | null
          data_envio_nfse: string | null
          data_pagamento: string | null
          employee_id: string
          id: string
          mes: number
          numero_nfse: string | null
          observacoes: string | null
          status_nfse: string | null
          status_pagamento: string | null
          storage_path: string | null
          updated_at: string | null
          updated_by: string | null
          valor_nfse: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          arquivo_url?: string | null
          created_at?: string | null
          created_by?: string | null
          data_envio_nfse?: string | null
          data_pagamento?: string | null
          employee_id: string
          id?: string
          mes: number
          numero_nfse?: string | null
          observacoes?: string | null
          status_nfse?: string | null
          status_pagamento?: string | null
          storage_path?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_nfse?: number
        }
        Update: {
          ano?: number
          arquivo_url?: string | null
          created_at?: string | null
          created_by?: string | null
          data_envio_nfse?: string | null
          data_pagamento?: string | null
          employee_id?: string
          id?: string
          mes?: number
          numero_nfse?: string | null
          observacoes?: string | null
          status_nfse?: string | null
          status_pagamento?: string | null
          storage_path?: string | null
          updated_at?: string | null
          updated_by?: string | null
          valor_nfse?: number
        }
        Relationships: [
          {
            foreignKeyName: "rh_nfse_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      rh_policies: {
        Row: {
          arquivo_url: string | null
          ativa: boolean
          categoria: string
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          obrigatoria: boolean
          storage_path: string | null
          titulo: string
          updated_at: string
          versao: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_url?: string | null
          ativa?: boolean
          categoria?: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          obrigatoria?: boolean
          storage_path?: string | null
          titulo: string
          updated_at?: string
          versao?: string | null
        }
        Update: {
          arquivo_url?: string | null
          ativa?: boolean
          categoria?: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          obrigatoria?: boolean
          storage_path?: string | null
          titulo?: string
          updated_at?: string
          versao?: string | null
        }
        Relationships: []
      }
      rh_tickets: {
        Row: {
          anexo_storage_path: string | null
          anexo_url: string | null
          assunto: string
          created_at: string
          data_abertura: string
          data_atualizacao: string
          data_encerramento: string | null
          descricao: string
          employee_id: string
          id: string
          respondido_por: string | null
          resposta_rh: string | null
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anexo_storage_path?: string | null
          anexo_url?: string | null
          assunto: string
          created_at?: string
          data_abertura?: string
          data_atualizacao?: string
          data_encerramento?: string | null
          descricao: string
          employee_id: string
          id?: string
          respondido_por?: string | null
          resposta_rh?: string | null
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          anexo_storage_path?: string | null
          anexo_url?: string | null
          assunto?: string
          created_at?: string
          data_abertura?: string
          data_atualizacao?: string
          data_encerramento?: string | null
          descricao?: string
          employee_id?: string
          id?: string
          respondido_por?: string | null
          resposta_rh?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rh_tickets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          bu: string | null
          created_at: string | null
          id: string
          permission_level: string
          resource: string
          role: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bu?: string | null
          created_at?: string | null
          id?: string
          permission_level?: string
          resource: string
          role: string
          updated_at?: string | null
        }
        Update: {
          bu?: string | null
          created_at?: string | null
          id?: string
          permission_level?: string
          resource?: string
          role?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      role_required_documents: {
        Row: {
          ativo: boolean | null
          cargo: string
          created_at: string | null
          descricao: string | null
          id: string
          prazo_dias: number | null
          tipo_documento: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cargo: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          prazo_dias?: number | null
          tipo_documento: string
        }
        Update: {
          ativo?: boolean | null
          cargo?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          prazo_dias?: number | null
          tipo_documento?: string
        }
        Relationships: []
      }
      roles_config: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          is_system: boolean | null
          label: string
          role_key: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_system?: boolean | null
          label: string
          role_key: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_system?: boolean | null
          label?: string
          role_key?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      rule_approval_requests: {
        Row: {
          bu: string | null
          created_at: string
          id: string
          payload: NonNullable<Json>
          requested_by: string
          requester_role: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          rule_key: string
          status: string
          target_deal_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bu?: string | null
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          requested_by: string
          requester_role: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rule_key: string
          status?: string
          target_deal_id?: string | null
          updated_at?: string
        }
        Update: {
          bu?: string | null
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          requested_by?: string
          requester_role?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rule_key?: string
          status?: string
          target_deal_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rule_approval_requests_target_deal_id_fkey"
            columns: ["target_deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_script_steps: {
        Row: {
          bu: string | null
          created_at: string
          criterio: string
          descricao: string | null
          etapa: string
          icp_segment: string | null
          id: string
          is_active: boolean
          meeting_type: string
          obrigatoria: boolean
          ordem: number
          peso: number
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          bu?: string | null
          created_at?: string
          criterio: string
          descricao?: string | null
          etapa: string
          icp_segment?: string | null
          id?: string
          is_active?: boolean
          meeting_type?: string
          obrigatoria?: boolean
          ordem: number
          peso?: number
          updated_at?: string
          versao?: number
        }
        Update: {
          bu?: string | null
          created_at?: string
          criterio?: string
          descricao?: string | null
          etapa?: string
          icp_segment?: string | null
          id?: string
          is_active?: boolean
          meeting_type?: string
          obrigatoria?: boolean
          ordem?: number
          peso?: number
          updated_at?: string
          versao?: number
        }
        Relationships: []
      }
      sdr: {
        Row: {
          active: boolean | null
          allowed_origin_ids: string[] | null
          aprovado_em: string | null
          aprovado_por: string | null
          created_at: string | null
          criado_por: string | null
          email: string | null
          full_view_origin_ids: string[]
          id: string
          meta_diaria: number | null
          name: string
          nivel: number | null
          observacao: string | null
          role_type: string | null
          squad: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          allowed_origin_ids?: string[] | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string | null
          criado_por?: string | null
          email?: string | null
          full_view_origin_ids?: string[]
          id?: string
          meta_diaria?: number | null
          name: string
          nivel?: number | null
          observacao?: string | null
          role_type?: string | null
          squad?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          active?: boolean | null
          allowed_origin_ids?: string[] | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string | null
          criado_por?: string | null
          email?: string | null
          full_view_origin_ids?: string[]
          id?: string
          meta_diaria?: number | null
          name?: string
          nivel?: number | null
          observacao?: string | null
          role_type?: string | null
          squad?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      sdr_comp_plan: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          cargo_catalogo_id: string | null
          created_at: string | null
          criado_por: string | null
          dias_uteis: number | null
          fixo_valor: number
          id: string
          ifood_mensal: number | null
          ifood_ultrameta: number | null
          meta_comissao_consorcio: number | null
          meta_comissao_holding: number | null
          meta_no_show_pct: number | null
          meta_organizacao: number | null
          meta_reunioes_agendadas: number | null
          meta_reunioes_realizadas: number | null
          meta_tentativas: number | null
          ote_total: number
          sdr_id: string
          status: string | null
          updated_at: string | null
          valor_docs_reuniao: number
          valor_meta_rpg: number
          valor_organizacao: number
          valor_tentativas: number
          variavel_total: number
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cargo_catalogo_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          dias_uteis?: number | null
          fixo_valor?: number
          id?: string
          ifood_mensal?: number | null
          ifood_ultrameta?: number | null
          meta_comissao_consorcio?: number | null
          meta_comissao_holding?: number | null
          meta_no_show_pct?: number | null
          meta_organizacao?: number | null
          meta_reunioes_agendadas?: number | null
          meta_reunioes_realizadas?: number | null
          meta_tentativas?: number | null
          ote_total?: number
          sdr_id: string
          status?: string | null
          updated_at?: string | null
          valor_docs_reuniao?: number
          valor_meta_rpg?: number
          valor_organizacao?: number
          valor_tentativas?: number
          variavel_total?: number
          vigencia_fim?: string | null
          vigencia_inicio: string
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cargo_catalogo_id?: string | null
          created_at?: string | null
          criado_por?: string | null
          dias_uteis?: number | null
          fixo_valor?: number
          id?: string
          ifood_mensal?: number | null
          ifood_ultrameta?: number | null
          meta_comissao_consorcio?: number | null
          meta_comissao_holding?: number | null
          meta_no_show_pct?: number | null
          meta_organizacao?: number | null
          meta_reunioes_agendadas?: number | null
          meta_reunioes_realizadas?: number | null
          meta_tentativas?: number | null
          ote_total?: number
          sdr_id?: string
          status?: string | null
          updated_at?: string | null
          valor_docs_reuniao?: number
          valor_meta_rpg?: number
          valor_organizacao?: number
          valor_tentativas?: number
          variavel_total?: number
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "sdr_comp_plan_cargo_catalogo_id_fkey"
            columns: ["cargo_catalogo_id"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sdr_comp_plan_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_ia_allowlist: {
        Row: {
          ativo: boolean
          created_at: string
          phone_e164: string
          rotulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          phone_e164: string
          rotulo: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          phone_e164?: string
          rotulo?: string
        }
        Relationships: []
      }
      sdr_ia_cadencia: {
        Row: {
          ativo: boolean
          atraso_minutos: number
          etapa: number
          exige_leitura: boolean
          funcao: string
          instrucao: string | null
          respeita_horario: boolean
          template_content_sid: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atraso_minutos: number
          etapa: number
          exige_leitura?: boolean
          funcao: string
          instrucao?: string | null
          respeita_horario?: boolean
          template_content_sid?: string | null
          tipo: string
        }
        Update: {
          ativo?: boolean
          atraso_minutos?: number
          etapa?: number
          exige_leitura?: boolean
          funcao?: string
          instrucao?: string | null
          respeita_horario?: boolean
          template_content_sid?: string | null
          tipo?: string
        }
        Relationships: []
      }
      sdr_ia_links: {
        Row: {
          ativo: boolean
          atualizado_por: string | null
          canal: string
          categoria: string
          created_at: string
          duracao_seg: number | null
          formato: string | null
          notas: string | null
          para: string
          publicado_em: string | null
          slug: string
          titulo: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_por?: string | null
          canal: string
          categoria?: string
          created_at?: string
          duracao_seg?: number | null
          formato?: string | null
          notas?: string | null
          para: string
          publicado_em?: string | null
          slug: string
          titulo: string
          updated_at?: string
          url: string
        }
        Update: {
          ativo?: boolean
          atualizado_por?: string | null
          canal?: string
          categoria?: string
          created_at?: string
          duracao_seg?: number | null
          formato?: string | null
          notas?: string | null
          para?: string
          publicado_em?: string | null
          slug?: string
          titulo?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      sdr_ia_prompts: {
        Row: {
          conteudo: string
          created_at: string
          id: string
          is_active: boolean
          notas: string | null
          tipo: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          created_at?: string
          id?: string
          is_active?: boolean
          notas?: string | null
          tipo: string
          versao: number
        }
        Update: {
          conteudo?: string
          created_at?: string
          id?: string
          is_active?: boolean
          notas?: string | null
          tipo?: string
          versao?: number
        }
        Relationships: []
      }
      sdr_ia_sessions: {
        Row: {
          atualizada_em: string
          conversation_id: string | null
          criada_em: string
          deal_id: string | null
          estado: string
          handoff_para: string | null
          id: string
          modo: string
          motivo_encerramento: string | null
          phone_e164: string
          prompt_versao: number | null
          proxima_acao_em: string | null
          qualificacao: NonNullable<Json>
          rajada_ate: string | null
          slots_ofertados: NonNullable<Json>
          slots_tentativas: NonNullable<Json>
          tentativa: number
          ultima_oferta_br: string | null
          ultima_oferta_em: string | null
        }
        ComputedFields: never
        Insert: {
          atualizada_em?: string
          conversation_id?: string | null
          criada_em?: string
          deal_id?: string | null
          estado?: string
          handoff_para?: string | null
          id?: string
          modo?: string
          motivo_encerramento?: string | null
          phone_e164: string
          prompt_versao?: number | null
          proxima_acao_em?: string | null
          qualificacao?: NonNullable<Json>
          rajada_ate?: string | null
          slots_ofertados?: NonNullable<Json>
          slots_tentativas?: NonNullable<Json>
          tentativa?: number
          ultima_oferta_br?: string | null
          ultima_oferta_em?: string | null
        }
        Update: {
          atualizada_em?: string
          conversation_id?: string | null
          criada_em?: string
          deal_id?: string | null
          estado?: string
          handoff_para?: string | null
          id?: string
          modo?: string
          motivo_encerramento?: string | null
          phone_e164?: string
          prompt_versao?: number | null
          proxima_acao_em?: string | null
          qualificacao?: NonNullable<Json>
          rajada_ate?: string | null
          slots_ofertados?: NonNullable<Json>
          slots_tentativas?: NonNullable<Json>
          tentativa?: number
          ultima_oferta_br?: string | null
          ultima_oferta_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sdr_ia_sessions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "wa_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_ia_slots: {
        Row: {
          ativo: boolean
          como_perguntar: string
          como_reperguntar: string | null
          obrigatorio: boolean
          ordem: number
          rotulo: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          como_perguntar: string
          como_reperguntar?: string | null
          obrigatorio?: boolean
          ordem: number
          rotulo: string
          slug: string
        }
        Update: {
          ativo?: boolean
          como_perguntar?: string
          como_reperguntar?: string | null
          obrigatorio?: boolean
          ordem?: number
          rotulo?: string
          slug?: string
        }
        Relationships: []
      }
      sdr_ia_turnos: {
        Row: {
          confianca: number | null
          created_at: string
          duracao_ms: number | null
          entrada: string | null
          enviado: boolean
          erro: string | null
          etapa: number | null
          id: string
          intencao: string | null
          kb_hits: Json | null
          modelo: string | null
          phone_e164: string
          precisa_humano: boolean | null
          prompt_versao: number | null
          qualificacao: Json | null
          resposta: string | null
          session_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          confianca?: number | null
          created_at?: string
          duracao_ms?: number | null
          entrada?: string | null
          enviado?: boolean
          erro?: string | null
          etapa?: number | null
          id?: string
          intencao?: string | null
          kb_hits?: Json | null
          modelo?: string | null
          phone_e164: string
          precisa_humano?: boolean | null
          prompt_versao?: number | null
          qualificacao?: Json | null
          resposta?: string | null
          session_id?: string | null
          tipo?: string
        }
        Update: {
          confianca?: number | null
          created_at?: string
          duracao_ms?: number | null
          entrada?: string | null
          enviado?: boolean
          erro?: string | null
          etapa?: number | null
          id?: string
          intencao?: string | null
          kb_hits?: Json | null
          modelo?: string | null
          phone_e164?: string
          precisa_humano?: boolean | null
          prompt_versao?: number | null
          qualificacao?: Json | null
          resposta?: string | null
          session_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "sdr_ia_turnos_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sdr_ia_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_intermediacoes: {
        Row: {
          ano_mes: string
          created_at: string | null
          created_by: string | null
          hubla_transaction_id: string | null
          id: string
          observacao: string | null
          produto_nome: string | null
          sdr_id: string
          valor_venda: number | null
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          created_at?: string | null
          created_by?: string | null
          hubla_transaction_id?: string | null
          id?: string
          observacao?: string | null
          produto_nome?: string | null
          sdr_id: string
          valor_venda?: number | null
        }
        Update: {
          ano_mes?: string
          created_at?: string | null
          created_by?: string | null
          hubla_transaction_id?: string | null
          id?: string
          observacao?: string | null
          produto_nome?: string | null
          sdr_id?: string
          valor_venda?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sdr_intermediacoes_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "hubla_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sdr_intermediacoes_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "mkt_sale_attribution"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "sdr_intermediacoes_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_linhas_marcadas_como_eco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sdr_intermediacoes_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_venda_dono"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "sdr_intermediacoes_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_base"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sdr_intermediacoes_hubla_transaction_id_fkey"
            columns: ["hubla_transaction_id"]
            isOneToOne: false
            referencedRelation: "vw_vendas_painel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sdr_intermediacoes_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_levels: {
        Row: {
          description: string | null
          dias_uteis: number | null
          fixo_valor: number
          ifood_mensal: number | null
          ifood_ultrameta: number | null
          level: number
          meta_no_show_pct: number | null
          meta_organizacao: number | null
          meta_reunioes_agendadas: number | null
          meta_reunioes_realizadas: number | null
          meta_tentativas: number | null
          ote_total: number | null
          updated_at: string | null
          valor_docs_reuniao: number | null
          valor_meta_rpg: number | null
          valor_organizacao: number | null
          valor_tentativas: number | null
          variavel_total: number | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          dias_uteis?: number | null
          fixo_valor: number
          ifood_mensal?: number | null
          ifood_ultrameta?: number | null
          level: number
          meta_no_show_pct?: number | null
          meta_organizacao?: number | null
          meta_reunioes_agendadas?: number | null
          meta_reunioes_realizadas?: number | null
          meta_tentativas?: number | null
          ote_total?: number | null
          updated_at?: string | null
          valor_docs_reuniao?: number | null
          valor_meta_rpg?: number | null
          valor_organizacao?: number | null
          valor_tentativas?: number | null
          variavel_total?: number | null
        }
        Update: {
          description?: string | null
          dias_uteis?: number | null
          fixo_valor?: number
          ifood_mensal?: number | null
          ifood_ultrameta?: number | null
          level?: number
          meta_no_show_pct?: number | null
          meta_organizacao?: number | null
          meta_reunioes_agendadas?: number | null
          meta_reunioes_realizadas?: number | null
          meta_tentativas?: number | null
          ote_total?: number | null
          updated_at?: string | null
          valor_docs_reuniao?: number | null
          valor_meta_rpg?: number | null
          valor_organizacao?: number | null
          valor_tentativas?: number | null
          variavel_total?: number | null
        }
        Relationships: []
      }
      sdr_metas_mes: {
        Row: {
          ano_mes: string
          created_at: string
          created_by: string | null
          id: string
          meta_diaria: number
          observacao: string | null
          sdr_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          created_at?: string
          created_by?: string | null
          id?: string
          meta_diaria: number
          observacao?: string | null
          sdr_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ano_mes?: string
          created_at?: string
          created_by?: string | null
          id?: string
          meta_diaria?: number
          observacao?: string | null
          sdr_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sdr_metas_mes_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_metas_mes_historico: {
        Row: {
          acao: string
          alterado_em: string
          alterado_por: string | null
          ano_mes: string
          id: string
          meta_anterior: number | null
          meta_nova: number | null
          sdr_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          alterado_em?: string
          alterado_por?: string | null
          ano_mes: string
          id?: string
          meta_anterior?: number | null
          meta_nova?: number | null
          sdr_id: string
        }
        Update: {
          acao?: string
          alterado_em?: string
          alterado_por?: string | null
          ano_mes?: string
          id?: string
          meta_anterior?: number | null
          meta_nova?: number | null
          sdr_id?: string
        }
        Relationships: []
      }
      sdr_metrics_exceptions: {
        Row: {
          created_at: string
          email: string
          id: string
          is_active: boolean
          notes: string | null
          squad: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          notes?: string | null
          squad: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          squad?: string
          updated_at?: string
        }
        Relationships: []
      }
      sdr_month_kpi: {
        Row: {
          ano_mes: string
          created_at: string | null
          id: string
          intermediacoes_contrato: number | null
          ligacoes_contato: number | null
          ligacoes_manual_override: boolean | null
          modo_entrada: string | null
          no_shows: number | null
          reunioes_agendadas: number | null
          reunioes_realizadas: number | null
          score_organizacao: number | null
          sdr_id: string
          taxa_no_show: number | null
          tentativas_auto: number | null
          tentativas_ligacoes: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          created_at?: string | null
          id?: string
          intermediacoes_contrato?: number | null
          ligacoes_contato?: number | null
          ligacoes_manual_override?: boolean | null
          modo_entrada?: string | null
          no_shows?: number | null
          reunioes_agendadas?: number | null
          reunioes_realizadas?: number | null
          score_organizacao?: number | null
          sdr_id: string
          taxa_no_show?: number | null
          tentativas_auto?: number | null
          tentativas_ligacoes?: number | null
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string
          created_at?: string | null
          id?: string
          intermediacoes_contrato?: number | null
          ligacoes_contato?: number | null
          ligacoes_manual_override?: boolean | null
          modo_entrada?: string | null
          no_shows?: number | null
          reunioes_agendadas?: number | null
          reunioes_realizadas?: number | null
          score_organizacao?: number | null
          sdr_id?: string
          taxa_no_show?: number | null
          tentativas_auto?: number | null
          tentativas_ligacoes?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sdr_month_kpi_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_month_payout: {
        Row: {
          ajustes_json: Json | null
          ano_mes: string
          aprovado_em: string | null
          aprovado_por: string | null
          cargo_catalogo_id_fechamento: string | null
          cargo_mode: string
          cargo_segments: Json | null
          cargo_vigente: string | null
          componentes_conta: string
          config_overrides: Json | null
          created_at: string | null
          departamento_vigente: string | null
          dias_uteis_mes: number | null
          dias_uteis_trabalhados: number | null
          id: string
          ifood_mensal: number | null
          ifood_ultrameta: number | null
          ifood_ultrameta_autorizado: boolean | null
          ifood_ultrameta_autorizado_em: string | null
          ifood_ultrameta_autorizado_por: string | null
          meta_agendadas_ajustada: number | null
          meta_realizadas_ajustada: number | null
          meta_tentativas_ajustada: number | null
          mult_organizacao: number | null
          mult_reunioes_agendadas: number | null
          mult_reunioes_realizadas: number | null
          mult_tentativas: number | null
          nfse_id: string | null
          nivel_vigente: number | null
          pct_organizacao: number | null
          pct_reunioes_agendadas: number | null
          pct_reunioes_realizadas: number | null
          pct_tentativas: number | null
          sdr_id: string
          status: string | null
          total_conta: number | null
          total_ifood: number | null
          updated_at: string | null
          valor_fixo: number | null
          valor_organizacao: number | null
          valor_reunioes_agendadas: number | null
          valor_reunioes_realizadas: number | null
          valor_tentativas: number | null
          valor_variavel_total: number | null
        }
        ComputedFields: never
        Insert: {
          ajustes_json?: Json | null
          ano_mes: string
          aprovado_em?: string | null
          aprovado_por?: string | null
          cargo_catalogo_id_fechamento?: string | null
          cargo_mode?: string
          cargo_segments?: Json | null
          cargo_vigente?: string | null
          componentes_conta?: string
          config_overrides?: Json | null
          created_at?: string | null
          departamento_vigente?: string | null
          dias_uteis_mes?: number | null
          dias_uteis_trabalhados?: number | null
          id?: string
          ifood_mensal?: number | null
          ifood_ultrameta?: number | null
          ifood_ultrameta_autorizado?: boolean | null
          ifood_ultrameta_autorizado_em?: string | null
          ifood_ultrameta_autorizado_por?: string | null
          meta_agendadas_ajustada?: number | null
          meta_realizadas_ajustada?: number | null
          meta_tentativas_ajustada?: number | null
          mult_organizacao?: number | null
          mult_reunioes_agendadas?: number | null
          mult_reunioes_realizadas?: number | null
          mult_tentativas?: number | null
          nfse_id?: string | null
          nivel_vigente?: number | null
          pct_organizacao?: number | null
          pct_reunioes_agendadas?: number | null
          pct_reunioes_realizadas?: number | null
          pct_tentativas?: number | null
          sdr_id: string
          status?: string | null
          total_conta?: number | null
          total_ifood?: number | null
          updated_at?: string | null
          valor_fixo?: number | null
          valor_organizacao?: number | null
          valor_reunioes_agendadas?: number | null
          valor_reunioes_realizadas?: number | null
          valor_tentativas?: number | null
          valor_variavel_total?: number | null
        }
        Update: {
          ajustes_json?: Json | null
          ano_mes?: string
          aprovado_em?: string | null
          aprovado_por?: string | null
          cargo_catalogo_id_fechamento?: string | null
          cargo_mode?: string
          cargo_segments?: Json | null
          cargo_vigente?: string | null
          componentes_conta?: string
          config_overrides?: Json | null
          created_at?: string | null
          departamento_vigente?: string | null
          dias_uteis_mes?: number | null
          dias_uteis_trabalhados?: number | null
          id?: string
          ifood_mensal?: number | null
          ifood_ultrameta?: number | null
          ifood_ultrameta_autorizado?: boolean | null
          ifood_ultrameta_autorizado_em?: string | null
          ifood_ultrameta_autorizado_por?: string | null
          meta_agendadas_ajustada?: number | null
          meta_realizadas_ajustada?: number | null
          meta_tentativas_ajustada?: number | null
          mult_organizacao?: number | null
          mult_reunioes_agendadas?: number | null
          mult_reunioes_realizadas?: number | null
          mult_tentativas?: number | null
          nfse_id?: string | null
          nivel_vigente?: number | null
          pct_organizacao?: number | null
          pct_reunioes_agendadas?: number | null
          pct_reunioes_realizadas?: number | null
          pct_tentativas?: number | null
          sdr_id?: string
          status?: string | null
          total_conta?: number | null
          total_ifood?: number | null
          updated_at?: string | null
          valor_fixo?: number | null
          valor_organizacao?: number | null
          valor_reunioes_agendadas?: number | null
          valor_reunioes_realizadas?: number | null
          valor_tentativas?: number | null
          valor_variavel_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sdr_month_payout_cargo_catalogo_id_fechamento_fkey"
            columns: ["cargo_catalogo_id_fechamento"]
            isOneToOne: false
            referencedRelation: "cargos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sdr_month_payout_nfse_id_fkey"
            columns: ["nfse_id"]
            isOneToOne: false
            referencedRelation: "rh_nfse"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sdr_month_payout_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_payout_audit_log: {
        Row: {
          campo: string
          created_at: string | null
          id: string
          motivo: string | null
          payout_id: string
          user_id: string | null
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          created_at?: string | null
          id?: string
          motivo?: string | null
          payout_id: string
          user_id?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          campo?: string
          created_at?: string | null
          id?: string
          motivo?: string | null
          payout_id?: string
          user_id?: string | null
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sdr_payout_audit_log_payout_id_fkey"
            columns: ["payout_id"]
            isOneToOne: false
            referencedRelation: "sdr_month_payout"
            referencedColumns: ["id"]
          },
        ]
      }
      sdr_ramal_mapping: {
        Row: {
          active: boolean
          auto_dialer_engine: string
          created_at: string
          ramal: string
          sdr_email: string
          sdr_name: string
          updated_at: string
          widget_client: string | null
          widget_data: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auto_dialer_engine?: string
          created_at?: string
          ramal: string
          sdr_email: string
          sdr_name: string
          updated_at?: string
          widget_client?: string | null
          widget_data?: string | null
        }
        Update: {
          active?: boolean
          auto_dialer_engine?: string
          created_at?: string
          ramal?: string
          sdr_email?: string
          sdr_name?: string
          updated_at?: string
          widget_client?: string | null
          widget_data?: string | null
        }
        Relationships: []
      }
      sdr_review_requests: {
        Row: {
          created_at: string | null
          descricao: string | null
          id: string
          periodo: string
          status: string
          tipo_problema: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          descricao?: string | null
          id?: string
          periodo: string
          status?: string
          tipo_problema: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          descricao?: string | null
          id?: string
          periodo?: string
          status?: string
          tipo_problema?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      sdr_squad_history: {
        Row: {
          created_at: string
          id: string
          role_type: string
          sdr_id: string
          squad: string
          valid_from: string
          valid_to: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role_type?: string
          sdr_id: string
          squad: string
          valid_from: string
          valid_to?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          role_type?: string
          sdr_id?: string
          squad?: string
          valid_from?: string
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sdr_squad_history_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      solar_bi_metas: {
        Row: {
          closer_targets: NonNullable<Json>
          created_at: string
          created_by: string | null
          dias_uteis_override: Json | null
          id: string
          meta_agendamento_dia: number | null
          meta_valor: number | null
          month_ref: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closer_targets?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          dias_uteis_override?: Json | null
          id?: string
          meta_agendamento_dia?: number | null
          meta_valor?: number | null
          month_ref: string
          updated_at?: string
        }
        Update: {
          closer_targets?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          dias_uteis_override?: Json | null
          id?: string
          meta_agendamento_dia?: number | null
          meta_valor?: number | null
          month_ref?: string
          updated_at?: string
        }
        Relationships: []
      }
      sonax_bu_filas: {
        Row: {
          ativo: boolean
          bu: string
          created_at: string
          descricao: string | null
          id_fila: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bu: string
          created_at?: string
          descricao?: string | null
          id_fila: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          bu?: string
          created_at?: string
          descricao?: string | null
          id_fila?: string
          updated_at?: string
        }
        Relationships: []
      }
      sonax_call_ai: {
        Row: {
          analisado_em: string | null
          call_event_id: string
          created_at: string
          deal_id: string | null
          duracao_segundos: number | null
          erro: string | null
          id: string
          id_chamada: string
          modelo: string | null
          propagacao: Json | null
          resumo: Json | null
          status: string
          tentativas: number
          transcricao: string | null
        }
        ComputedFields: never
        Insert: {
          analisado_em?: string | null
          call_event_id: string
          created_at?: string
          deal_id?: string | null
          duracao_segundos?: number | null
          erro?: string | null
          id?: string
          id_chamada: string
          modelo?: string | null
          propagacao?: Json | null
          resumo?: Json | null
          status?: string
          tentativas?: number
          transcricao?: string | null
        }
        Update: {
          analisado_em?: string | null
          call_event_id?: string
          created_at?: string
          deal_id?: string | null
          duracao_segundos?: number | null
          erro?: string | null
          id?: string
          id_chamada?: string
          modelo?: string | null
          propagacao?: Json | null
          resumo?: Json | null
          status?: string
          tentativas?: number
          transcricao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sonax_call_ai_call_event_id_fkey"
            columns: ["call_event_id"]
            isOneToOne: true
            referencedRelation: "sonax_call_events"
            referencedColumns: ["id"]
          },
        ]
      }
      sonax_call_events: {
        Row: {
          aliasramal: string | null
          contact_id: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string | null
          deal_activity_id: string | null
          deal_id: string | null
          duracao_chamada: string | null
          evento: string
          id: string
          id_chamada: string | null
          id_chamada_originador: string | null
          match_error: string | null
          numero: string | null
          numero_rec: string | null
          ramal: string | null
          raw_payload: NonNullable<Json>
          sdr_email: string | null
          sdr_name: string | null
          status_atendimento: string | null
          status_chamada: string | null
          url_gravacao: string | null
        }
        ComputedFields: never
        Insert: {
          aliasramal?: string | null
          contact_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          deal_activity_id?: string | null
          deal_id?: string | null
          duracao_chamada?: string | null
          evento: string
          id?: string
          id_chamada?: string | null
          id_chamada_originador?: string | null
          match_error?: string | null
          numero?: string | null
          numero_rec?: string | null
          ramal?: string | null
          raw_payload?: NonNullable<Json>
          sdr_email?: string | null
          sdr_name?: string | null
          status_atendimento?: string | null
          status_chamada?: string | null
          url_gravacao?: string | null
        }
        Update: {
          aliasramal?: string | null
          contact_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string | null
          deal_activity_id?: string | null
          deal_id?: string | null
          duracao_chamada?: string | null
          evento?: string
          id?: string
          id_chamada?: string | null
          id_chamada_originador?: string | null
          match_error?: string | null
          numero?: string | null
          numero_rec?: string | null
          ramal?: string | null
          raw_payload?: NonNullable<Json>
          sdr_email?: string | null
          sdr_name?: string | null
          status_atendimento?: string | null
          status_chamada?: string | null
          url_gravacao?: string | null
        }
        Relationships: []
      }
      sonax_campaign_contacts: {
        Row: {
          added_by: string | null
          atendida: boolean | null
          campaign_id: string
          contact_phone: string | null
          created_at: string
          deal_id: string | null
          duracao_segundos: number | null
          id: string
          sonax_call_event_id: string | null
          sonax_id_chamada: string | null
          sonax_id_contato_campanha: string | null
          status: string
          status_atualizado_em: string | null
          tabulacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          atendida?: boolean | null
          campaign_id: string
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          duracao_segundos?: number | null
          id?: string
          sonax_call_event_id?: string | null
          sonax_id_chamada?: string | null
          sonax_id_contato_campanha?: string | null
          status?: string
          status_atualizado_em?: string | null
          tabulacao?: string | null
          updated_at?: string
        }
        Update: {
          added_by?: string | null
          atendida?: boolean | null
          campaign_id?: string
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          duracao_segundos?: number | null
          id?: string
          sonax_call_event_id?: string | null
          sonax_id_chamada?: string | null
          sonax_id_contato_campanha?: string | null
          status?: string
          status_atualizado_em?: string | null
          tabulacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sonax_campaign_contacts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sonax_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sonax_campaign_contacts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      sonax_campaigns: {
        Row: {
          created_at: string
          created_by: string | null
          descricao: string
          id: string
          id_fila: string | null
          sonax_campaign_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          descricao: string
          id?: string
          id_fila?: string | null
          sonax_campaign_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descricao?: string
          id?: string
          id_fila?: string | null
          sonax_campaign_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      squads: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          departamento_id: string | null
          id: string
          nome: string
          ordem: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          departamento_id?: string | null
          id?: string
          nome: string
          ordem?: number | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          departamento_id?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "squads_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      stage_attempt_limits: {
        Row: {
          created_at: string
          id: string
          max_attempts: number
          stage_id: string | null
          stage_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_attempts?: number
          stage_id?: string | null
          stage_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          max_attempts?: number
          stage_id?: string | null
          stage_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stage_attempt_limits_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: true
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      stage_permissions: {
        Row: {
          can_edit: boolean | null
          can_move_from: boolean | null
          can_move_to: boolean | null
          can_view: boolean | null
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          stage_id: string
          stage_uuid: string | null
        }
        ComputedFields: never
        Insert: {
          can_edit?: boolean | null
          can_move_from?: boolean | null
          can_move_to?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          stage_id: string
          stage_uuid?: string | null
        }
        Update: {
          can_edit?: boolean | null
          can_move_from?: boolean | null
          can_move_to?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          stage_id?: string
          stage_uuid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stage_permissions_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "deal_stages"
            referencedColumns: ["stage_id"]
          },
          {
            foreignKeyName: "stage_permissions_stage_uuid_fkey"
            columns: ["stage_uuid"]
            isOneToOne: false
            referencedRelation: "crm_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_jobs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          id: string
          job_type: string
          last_page: number | null
          metadata: Json | null
          started_at: string | null
          status: string
          total_processed: number | null
          total_skipped: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type: string
          last_page?: number | null
          metadata?: Json | null
          started_at?: string | null
          status?: string
          total_processed?: number | null
          total_skipped?: number | null
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type?: string
          last_page?: number | null
          metadata?: Json | null
          started_at?: string | null
          status?: string
          total_processed?: number | null
          total_skipped?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      task_spaces: {
        Row: {
          color: string | null
          created_at: string | null
          created_by: string | null
          icon: string | null
          id: string
          is_private: boolean | null
          name: string
          order_index: number | null
          parent_id: string | null
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          created_by?: string | null
          icon?: string | null
          id?: string
          is_private?: boolean | null
          name: string
          order_index?: number | null
          parent_id?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          created_by?: string | null
          icon?: string | null
          id?: string
          is_private?: boolean | null
          name?: string
          order_index?: number | null
          parent_id?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_spaces_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "task_spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      team_monthly_goal_winners: {
        Row: {
          autorizado: boolean | null
          autorizado_em: string | null
          autorizado_por: string | null
          created_at: string | null
          goal_id: string | null
          id: string
          sdr_id: string | null
          tipo_premio: string
          valor_premio: number
        }
        ComputedFields: never
        Insert: {
          autorizado?: boolean | null
          autorizado_em?: string | null
          autorizado_por?: string | null
          created_at?: string | null
          goal_id?: string | null
          id?: string
          sdr_id?: string | null
          tipo_premio: string
          valor_premio: number
        }
        Update: {
          autorizado?: boolean | null
          autorizado_em?: string | null
          autorizado_por?: string | null
          created_at?: string | null
          goal_id?: string | null
          id?: string
          sdr_id?: string | null
          tipo_premio?: string
          valor_premio?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_monthly_goal_winners_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "team_monthly_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_monthly_goal_winners_sdr_id_fkey"
            columns: ["sdr_id"]
            isOneToOne: false
            referencedRelation: "sdr"
            referencedColumns: ["id"]
          },
        ]
      }
      team_monthly_goals: {
        Row: {
          ano_mes: string
          bu: string
          created_at: string | null
          created_by: string | null
          id: string
          meta_divina_modo: string
          meta_divina_premio_closer: number | null
          meta_divina_premio_sdr: number | null
          meta_divina_top_n: number
          meta_divina_valor: number | null
          meta_premio_ifood: number | null
          meta_valor: number | null
          supermeta_premio_ifood: number | null
          supermeta_valor: number | null
          ultrameta_premio_ifood: number | null
          ultrameta_valor: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          bu?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          meta_divina_modo?: string
          meta_divina_premio_closer?: number | null
          meta_divina_premio_sdr?: number | null
          meta_divina_top_n?: number
          meta_divina_valor?: number | null
          meta_premio_ifood?: number | null
          meta_valor?: number | null
          supermeta_premio_ifood?: number | null
          supermeta_valor?: number | null
          ultrameta_premio_ifood?: number | null
          ultrameta_valor?: number | null
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string
          bu?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          meta_divina_modo?: string
          meta_divina_premio_closer?: number | null
          meta_divina_premio_sdr?: number | null
          meta_divina_top_n?: number
          meta_divina_valor?: number | null
          meta_premio_ifood?: number | null
          meta_valor?: number | null
          supermeta_premio_ifood?: number | null
          supermeta_valor?: number | null
          ultrameta_premio_ifood?: number | null
          ultrameta_valor?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      team_target_weekday_overrides: {
        Row: {
          created_at: string
          created_by: string | null
          day_of_week: number
          id: string
          month_start: string
          target_name: string
          target_type: string
          target_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          day_of_week: number
          id?: string
          month_start: string
          target_name: string
          target_type: string
          target_value?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day_of_week?: number
          id?: string
          month_start?: string
          target_name?: string
          target_type?: string
          target_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      team_targets: {
        Row: {
          created_at: string | null
          created_by: string | null
          current_value: number | null
          id: string
          origin_id: string | null
          reference_id: string | null
          target_name: string
          target_type: string
          target_value: number
          updated_at: string | null
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          current_value?: number | null
          id?: string
          origin_id?: string | null
          reference_id?: string | null
          target_name: string
          target_type: string
          target_value?: number
          updated_at?: string | null
          week_end: string
          week_start: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          current_value?: number | null
          id?: string
          origin_id?: string | null
          reference_id?: string | null
          target_name?: string
          target_type?: string
          target_value?: number
          updated_at?: string | null
          week_end?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_targets_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      telemetria_aceite: {
        Row: {
          aceito_em: string
          user_id: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          user_id?: string
          versao?: string
        }
        Update: {
          aceito_em?: string
          user_id?: string
          versao?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          category_id: string | null
          channel_id: string | null
          created_at: string | null
          created_by: string | null
          date: string
          description: string
          id: string
          status: Database["public"]["Enums"]["transaction_status"] | null
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category_id?: string | null
          channel_id?: string | null
          created_at?: string | null
          created_by?: string | null
          date: string
          description: string
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string | null
        }
        Update: {
          amount?: number
          category_id?: string | null
          channel_id?: string | null
          created_at?: string | null
          created_by?: string | null
          date?: string
          description?: string
          id?: string
          status?: Database["public"]["Enums"]["transaction_status"] | null
          type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_consorcio_sdr_allowlist: {
        Row: {
          ativo: boolean
          created_at: string
          email: string
          nome: string | null
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          email: string
          nome?: string | null
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          email?: string
          nome?: string | null
          observacao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tv_public_snapshots: {
        Row: {
          computed_at: string
          key: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          key: string
          payload: NonNullable<Json>
        }
        Update: {
          computed_at?: string
          key?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      tv_ranking_manual_exclusions: {
        Row: {
          created_at: string
          email: string
          ranking: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          ranking: string
          reason?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          ranking?: string
          reason?: string | null
        }
        Relationships: []
      }
      tv_regua_metas: {
        Row: {
          chave: string
          created_at: string
          id: string
          mes: string | null
          meta: number
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          id?: string
          mes?: string | null
          meta: number
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          chave?: string
          created_at?: string
          id?: string
          mes?: string | null
          meta?: number
          observacao?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_employment_data: {
        Row: {
          commission_rate: number | null
          created_at: string | null
          department: string | null
          fixed_salary: number | null
          hire_date: string | null
          id: string
          is_active: boolean | null
          ote: number | null
          position: string | null
          status: Database["public"]["Enums"]["user_status"]
          termination_date: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number | null
          created_at?: string | null
          department?: string | null
          fixed_salary?: number | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          ote?: number | null
          position?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          termination_date?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          commission_rate?: number | null
          created_at?: string | null
          department?: string | null
          fixed_salary?: number | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          ote?: number | null
          position?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          termination_date?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_files: {
        Row: {
          categoria_cargo: string | null
          created_at: string | null
          data_upload: string
          descricao: string | null
          file_name: string
          file_size: number | null
          id: string
          storage_path: string
          storage_url: string
          tipo: Database["public"]["Enums"]["user_file_type"]
          titulo: string
          updated_at: string | null
          uploaded_by: string
          user_id: string
          visivel_para_usuario: boolean
        }
        ComputedFields: never
        Insert: {
          categoria_cargo?: string | null
          created_at?: string | null
          data_upload?: string
          descricao?: string | null
          file_name: string
          file_size?: number | null
          id?: string
          storage_path: string
          storage_url: string
          tipo: Database["public"]["Enums"]["user_file_type"]
          titulo: string
          updated_at?: string | null
          uploaded_by: string
          user_id: string
          visivel_para_usuario?: boolean
        }
        Update: {
          categoria_cargo?: string | null
          created_at?: string | null
          data_upload?: string
          descricao?: string | null
          file_name?: string
          file_size?: number | null
          id?: string
          storage_path?: string
          storage_url?: string
          tipo?: Database["public"]["Enums"]["user_file_type"]
          titulo?: string
          updated_at?: string | null
          uploaded_by?: string
          user_id?: string
          visivel_para_usuario?: boolean
        }
        Relationships: []
      }
      user_flags: {
        Row: {
          category: Database["public"]["Enums"]["flag_category"]
          created_at: string | null
          created_by: string | null
          description: string | null
          flag_type: Database["public"]["Enums"]["flag_type"]
          id: string
          is_resolved: boolean | null
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: number | null
          title: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["flag_category"]
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          flag_type: Database["public"]["Enums"]["flag_type"]
          id?: string
          is_resolved?: boolean | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: number | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["flag_category"]
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          flag_type?: Database["public"]["Enums"]["flag_type"]
          id?: string
          is_resolved?: boolean | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: number | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_integrations: {
        Row: {
          clint_user_id: string | null
          created_at: string | null
          id: string
          other_integrations: Json | null
          twilio_agent_id: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clint_user_id?: string | null
          created_at?: string | null
          id?: string
          other_integrations?: Json | null
          twilio_agent_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          clint_user_id?: string | null
          created_at?: string | null
          id?: string
          other_integrations?: Json | null
          twilio_agent_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          action_url: string | null
          created_at: string | null
          id: string
          message: string
          metadata: Json | null
          read: boolean | null
          title: string
          type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          created_at?: string | null
          id?: string
          message: string
          metadata?: Json | null
          read?: boolean | null
          title: string
          type?: string | null
          user_id: string
        }
        Update: {
          action_url?: string | null
          created_at?: string | null
          id?: string
          message?: string
          metadata?: Json | null
          read?: boolean | null
          title?: string
          type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_observations: {
        Row: {
          category: string | null
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          is_important: boolean | null
          title: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_important?: boolean | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_important?: boolean | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_permissions: {
        Row: {
          created_at: string | null
          id: string
          permission_level: Database["public"]["Enums"]["permission_level"]
          resource: Database["public"]["Enums"]["resource_type"]
          restrictions: Json | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          permission_level?: Database["public"]["Enums"]["permission_level"]
          resource: Database["public"]["Enums"]["resource_type"]
          restrictions?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          permission_level?: Database["public"]["Enums"]["permission_level"]
          resource?: Database["public"]["Enums"]["resource_type"]
          restrictions?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_targets: {
        Row: {
          created_at: string | null
          current_value: number | null
          end_date: string
          id: string
          is_achieved: boolean | null
          name: string
          period: Database["public"]["Enums"]["target_period"]
          start_date: string
          target_value: number
          type: Database["public"]["Enums"]["target_type"]
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_value?: number | null
          end_date: string
          id?: string
          is_achieved?: boolean | null
          name: string
          period: Database["public"]["Enums"]["target_period"]
          start_date: string
          target_value: number
          type: Database["public"]["Enums"]["target_type"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_value?: number | null
          end_date?: string
          id?: string
          is_achieved?: boolean | null
          name?: string
          period?: Database["public"]["Enums"]["target_period"]
          start_date?: string
          target_value?: number
          type?: Database["public"]["Enums"]["target_type"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      venda_closer_manual: {
        Row: {
          closer_id: string
          created_at: string
          created_by: string | null
          motivo: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          closer_id: string
          created_at?: string
          created_by?: string | null
          motivo: string
          transaction_id: string
        }
        Update: {
          closer_id?: string
          created_at?: string
          created_by?: string | null
          motivo?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venda_closer_manual_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venda_closer_manual_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "hubla_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venda_closer_manual_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "mkt_sale_attribution"
            referencedColumns: ["sale_id"]
          },
          {
            foreignKeyName: "venda_closer_manual_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_linhas_marcadas_como_eco"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venda_closer_manual_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_venda_dono"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "venda_closer_manual_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_vendas_base"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venda_closer_manual_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "vw_vendas_painel"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_broadcast_targets: {
        Row: {
          broadcast_id: string
          contact_name: string | null
          conversation_id: string | null
          created_at: string
          deal_id: string | null
          enviado_em: string | null
          erro: string | null
          id: string
          message_id: string | null
          motivo_ignorado: string | null
          owner_profile_id: string | null
          phone_e164: string
          phone_key: string | null
          status: string
          tentativas: number
          twilio_message_sid: string | null
          variaveis: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          broadcast_id: string
          contact_name?: string | null
          conversation_id?: string | null
          created_at?: string
          deal_id?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          message_id?: string | null
          motivo_ignorado?: string | null
          owner_profile_id?: string | null
          phone_e164: string
          phone_key?: string | null
          status?: string
          tentativas?: number
          twilio_message_sid?: string | null
          variaveis?: NonNullable<Json>
        }
        Update: {
          broadcast_id?: string
          contact_name?: string | null
          conversation_id?: string | null
          created_at?: string
          deal_id?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          message_id?: string | null
          motivo_ignorado?: string | null
          owner_profile_id?: string | null
          phone_e164?: string
          phone_key?: string | null
          status?: string
          tentativas?: number
          twilio_message_sid?: string | null
          variaveis?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "wa_broadcast_targets_broadcast_id_fkey"
            columns: ["broadcast_id"]
            isOneToOne: false
            referencedRelation: "wa_broadcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_broadcast_targets_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "wa_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_broadcast_targets_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "wa_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_broadcasts: {
        Row: {
          bu: string | null
          cancelado_em: string | null
          cancelado_por: string | null
          concluido_em: string | null
          content_sid: string
          created_at: string
          criado_por: string
          escopo: string
          filtro: NonNullable<Json>
          id: string
          iniciado_em: string | null
          limite_alvos: number | null
          motivo_cancelamento: string | null
          nome: string
          sender_number: string | null
          status: string
          template_nome: string | null
          template_preview: string | null
          total_alvos: number
          total_enviados: number
          total_falhas: number
          total_ignorados: number
          updated_at: string
          variaveis_fixas: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          bu?: string | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          content_sid: string
          created_at?: string
          criado_por: string
          escopo?: string
          filtro?: NonNullable<Json>
          id?: string
          iniciado_em?: string | null
          limite_alvos?: number | null
          motivo_cancelamento?: string | null
          nome: string
          sender_number?: string | null
          status?: string
          template_nome?: string | null
          template_preview?: string | null
          total_alvos?: number
          total_enviados?: number
          total_falhas?: number
          total_ignorados?: number
          updated_at?: string
          variaveis_fixas?: NonNullable<Json>
        }
        Update: {
          bu?: string | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          concluido_em?: string | null
          content_sid?: string
          created_at?: string
          criado_por?: string
          escopo?: string
          filtro?: NonNullable<Json>
          id?: string
          iniciado_em?: string | null
          limite_alvos?: number | null
          motivo_cancelamento?: string | null
          nome?: string
          sender_number?: string | null
          status?: string
          template_nome?: string | null
          template_preview?: string | null
          total_alvos?: number
          total_enviados?: number
          total_falhas?: number
          total_ignorados?: number
          updated_at?: string
          variaveis_fixas?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "wa_broadcasts_sender_number_fkey"
            columns: ["sender_number"]
            isOneToOne: false
            referencedRelation: "wa_senders"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      wa_conversations: {
        Row: {
          assigned_at: string | null
          assigned_reason: string | null
          assigned_to: string | null
          contact_name: string | null
          created_at: string
          created_by: string | null
          deal_id: string | null
          first_contact_at: string | null
          id: string
          last_direction: string | null
          last_inbound_at: string | null
          last_message_at: string | null
          last_message_preview: string | null
          pedido_saida_em: string | null
          phone_e164: string
          sender_number: string | null
          status: string
          unread_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          assigned_reason?: string | null
          assigned_to?: string | null
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          first_contact_at?: string | null
          id?: string
          last_direction?: string | null
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_message_preview?: string | null
          pedido_saida_em?: string | null
          phone_e164: string
          sender_number?: string | null
          status?: string
          unread_count?: number
          updated_at?: string
        }
        Update: {
          assigned_at?: string | null
          assigned_reason?: string | null
          assigned_to?: string | null
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          first_contact_at?: string | null
          id?: string
          last_direction?: string | null
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_message_preview?: string | null
          pedido_saida_em?: string | null
          phone_e164?: string
          sender_number?: string | null
          status?: string
          unread_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wa_conversations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wa_conversations_sender_number_fkey"
            columns: ["sender_number"]
            isOneToOne: false
            referencedRelation: "wa_senders"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      wa_messages: {
        Row: {
          body: string | null
          conversation_id: string
          created_at: string
          delivered_at: string | null
          direction: string
          error_message: string | null
          external_status: string | null
          id: string
          media_duration_seconds: number | null
          media_filename: string | null
          media_path: string | null
          media_size_bytes: number | null
          media_type: string | null
          read_at: string | null
          sent_by_name: string | null
          sent_by_user_id: string | null
          status: string | null
          twilio_message_sid: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          conversation_id: string
          created_at?: string
          delivered_at?: string | null
          direction: string
          error_message?: string | null
          external_status?: string | null
          id?: string
          media_duration_seconds?: number | null
          media_filename?: string | null
          media_path?: string | null
          media_size_bytes?: number | null
          media_type?: string | null
          read_at?: string | null
          sent_by_name?: string | null
          sent_by_user_id?: string | null
          status?: string | null
          twilio_message_sid?: string | null
        }
        Update: {
          body?: string | null
          conversation_id?: string
          created_at?: string
          delivered_at?: string | null
          direction?: string
          error_message?: string | null
          external_status?: string | null
          id?: string
          media_duration_seconds?: number | null
          media_filename?: string | null
          media_path?: string | null
          media_size_bytes?: number | null
          media_type?: string | null
          read_at?: string | null
          sent_by_name?: string | null
          sent_by_user_id?: string | null
          status?: string | null
          twilio_message_sid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wa_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "wa_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_send_budget: {
        Row: {
          atualizado_em: string
          cooldown_dias: number
          pausar_se_falha_percentual: number
          phone_e164: string
          reserva_atendimento_diaria: number
          ritmo_por_minuto: number
          teto_diario: number
          teto_observado: number | null
          teto_observado_codigo: string | null
          teto_observado_em: string | null
          teto_por_usuario_diario: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cooldown_dias?: number
          pausar_se_falha_percentual?: number
          phone_e164: string
          reserva_atendimento_diaria?: number
          ritmo_por_minuto?: number
          teto_diario?: number
          teto_observado?: number | null
          teto_observado_codigo?: string | null
          teto_observado_em?: string | null
          teto_por_usuario_diario?: number
        }
        Update: {
          atualizado_em?: string
          cooldown_dias?: number
          pausar_se_falha_percentual?: number
          phone_e164?: string
          reserva_atendimento_diaria?: number
          ritmo_por_minuto?: number
          teto_diario?: number
          teto_observado?: number | null
          teto_observado_codigo?: string | null
          teto_observado_em?: string | null
          teto_por_usuario_diario?: number
        }
        Relationships: [
          {
            foreignKeyName: "wa_send_budget_sender_fk"
            columns: ["phone_e164"]
            isOneToOne: true
            referencedRelation: "wa_senders"
            referencedColumns: ["phone_e164"]
          },
        ]
      }
      wa_senders: {
        Row: {
          ativo: boolean
          created_at: string
          display_name: string | null
          observacao: string | null
          operado_por: string
          papel: string
          phone_e164: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          display_name?: string | null
          observacao?: string | null
          operado_por?: string
          papel: string
          phone_e164: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          display_name?: string | null
          observacao?: string | null
          operado_por?: string
          papel?: string
          phone_e164?: string
        }
        Relationships: []
      }
      webhook_configs: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          error_count: number | null
          events: string[]
          headers: Json | null
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          method: string | null
          name: string
          origin_id: string | null
          stage_ids: string[] | null
          success_count: number | null
          updated_at: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          error_count?: number | null
          events?: string[]
          headers?: Json | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          method?: string | null
          name: string
          origin_id?: string | null
          stage_ids?: string[] | null
          success_count?: number | null
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          error_count?: number | null
          events?: string[]
          headers?: Json | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          method?: string | null
          name?: string
          origin_id?: string | null
          stage_ids?: string[] | null
          success_count?: number | null
          updated_at?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_configs_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_endpoints: {
        Row: {
          auth_header_name: string | null
          auth_header_value: string | null
          auto_tags: string[] | null
          created_at: string | null
          created_by: string | null
          description: string | null
          field_mapping: Json | null
          fixed_owner_email: string | null
          fixed_owner_profile_id: string | null
          id: string
          is_active: boolean | null
          last_lead_at: string | null
          leads_received: number | null
          name: string
          origin_id: string | null
          required_fields: string[] | null
          slug: string
          stage_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_header_name?: string | null
          auth_header_value?: string | null
          auto_tags?: string[] | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          field_mapping?: Json | null
          fixed_owner_email?: string | null
          fixed_owner_profile_id?: string | null
          id?: string
          is_active?: boolean | null
          last_lead_at?: string | null
          leads_received?: number | null
          name: string
          origin_id?: string | null
          required_fields?: string[] | null
          slug: string
          stage_id?: string | null
          updated_at?: string | null
        }
        Update: {
          auth_header_name?: string | null
          auth_header_value?: string | null
          auto_tags?: string[] | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          field_mapping?: Json | null
          fixed_owner_email?: string | null
          fixed_owner_profile_id?: string | null
          id?: string
          is_active?: boolean | null
          last_lead_at?: string | null
          leads_received?: number | null
          name?: string
          origin_id?: string | null
          required_fields?: string[] | null
          slug?: string
          stage_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_endpoints_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "crm_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_endpoints_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "local_pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          created_at: string
          error_message: string | null
          event_data: NonNullable<Json>
          event_type: string
          id: string
          processed_at: string | null
          processing_time_ms: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          event_data: NonNullable<Json>
          event_type: string
          id?: string
          processed_at?: string | null
          processing_time_ms?: number | null
          status?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_data?: NonNullable<Json>
          event_type?: string
          id?: string
          processed_at?: string | null
          processing_time_ms?: number | null
          status?: string
        }
        Relationships: []
      }
      webhook_ingest_failures: {
        Row: {
          attempts: number
          created_at: string
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          failure_reason: string
          hubla_id: string | null
          id: string
          last_error: string | null
          product_name: string | null
          raw_payload: NonNullable<Json>
          resolved_at: string | null
          resolved_deal_id: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          failure_reason: string
          hubla_id?: string | null
          id?: string
          last_error?: string | null
          product_name?: string | null
          raw_payload: NonNullable<Json>
          resolved_at?: string | null
          resolved_deal_id?: string | null
          source: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          failure_reason?: string
          hubla_id?: string | null
          id?: string
          last_error?: string | null
          product_name?: string | null
          raw_payload?: NonNullable<Json>
          resolved_at?: string | null
          resolved_deal_id?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      weekly_metrics: {
        Row: {
          a010_revenue: number | null
          a010_sales: number | null
          ads_cost: number | null
          approval_notes: string | null
          approval_status: string | null
          approved_at: string | null
          approved_by: string | null
          captacao_revenue: number | null
          captacao_sales: number | null
          cir: number | null
          clint_revenue: number | null
          clube_arremate_revenue: number | null
          clube_arremate_sales: number | null
          contract_revenue: number | null
          contract_sales: number | null
          cpl: number | null
          cplr: number | null
          created_at: string | null
          custo_real: number | null
          efeito_alavanca_revenue: number | null
          efeito_alavanca_sales: number | null
          end_date: string
          faturamento_clint: number | null
          faturamento_total: number | null
          formacao_revenue: number | null
          formacao_sales: number | null
          id: string
          imersao_revenue: number | null
          imersao_sales: number | null
          imersao_socios_revenue: number | null
          imersao_socios_sales: number | null
          incorporador_50k: number | null
          mentoria_caixa_revenue: number | null
          mentoria_caixa_sales: number | null
          mentoria_grupo_caixa_revenue: number | null
          mentoria_grupo_caixa_sales: number | null
          ob_construir: number | null
          ob_construir_alugar_revenue: number | null
          ob_construir_alugar_sales: number | null
          ob_construir_revenue: number | null
          ob_construir_sales: number | null
          ob_evento_revenue: number | null
          ob_evento_sales: number | null
          ob_vitalicio: number | null
          ob_vitalicio_revenue: number | null
          ob_vitalicio_sales: number | null
          office_cost: number | null
          operating_cost: number | null
          operating_profit: number | null
          outros_revenue: number | null
          outros_sales: number | null
          p2_revenue: number | null
          p2_sales: number | null
          parceria_revenue: number | null
          parceria_sales: number | null
          projetos_revenue: number | null
          projetos_sales: number | null
          real_cost: number | null
          renovacao_revenue: number | null
          renovacao_sales: number | null
          roas: number | null
          roi: number | null
          sdr_ia_ig: number | null
          socios_revenue: number | null
          socios_sales: number | null
          stage_01_actual: number | null
          stage_01_rate: number | null
          stage_01_target: number | null
          stage_02_actual: number | null
          stage_02_rate: number | null
          stage_02_target: number | null
          stage_03_actual: number | null
          stage_03_rate: number | null
          stage_03_target: number | null
          stage_04_actual: number | null
          stage_04_rate: number | null
          stage_04_target: number | null
          stage_05_actual: number | null
          stage_05_rate: number | null
          stage_05_target: number | null
          stage_06_actual: number | null
          stage_06_rate: number | null
          stage_06_target: number | null
          stage_07_actual: number | null
          stage_07_rate: number | null
          stage_07_target: number | null
          stage_08_actual: number | null
          stage_08_rate: number | null
          stage_08_target: number | null
          start_date: string
          team_cost: number | null
          total_cost: number | null
          total_revenue: number | null
          ultrameta_clint: number | null
          ultrameta_liquido: number | null
          updated_at: string | null
          week_label: string
        }
        ComputedFields: never
        Insert: {
          a010_revenue?: number | null
          a010_sales?: number | null
          ads_cost?: number | null
          approval_notes?: string | null
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          captacao_revenue?: number | null
          captacao_sales?: number | null
          cir?: number | null
          clint_revenue?: number | null
          clube_arremate_revenue?: number | null
          clube_arremate_sales?: number | null
          contract_revenue?: number | null
          contract_sales?: number | null
          cpl?: number | null
          cplr?: number | null
          created_at?: string | null
          custo_real?: number | null
          efeito_alavanca_revenue?: number | null
          efeito_alavanca_sales?: number | null
          end_date: string
          faturamento_clint?: number | null
          faturamento_total?: number | null
          formacao_revenue?: number | null
          formacao_sales?: number | null
          id?: string
          imersao_revenue?: number | null
          imersao_sales?: number | null
          imersao_socios_revenue?: number | null
          imersao_socios_sales?: number | null
          incorporador_50k?: number | null
          mentoria_caixa_revenue?: number | null
          mentoria_caixa_sales?: number | null
          mentoria_grupo_caixa_revenue?: number | null
          mentoria_grupo_caixa_sales?: number | null
          ob_construir?: number | null
          ob_construir_alugar_revenue?: number | null
          ob_construir_alugar_sales?: number | null
          ob_construir_revenue?: number | null
          ob_construir_sales?: number | null
          ob_evento_revenue?: number | null
          ob_evento_sales?: number | null
          ob_vitalicio?: number | null
          ob_vitalicio_revenue?: number | null
          ob_vitalicio_sales?: number | null
          office_cost?: number | null
          operating_cost?: number | null
          operating_profit?: number | null
          outros_revenue?: number | null
          outros_sales?: number | null
          p2_revenue?: number | null
          p2_sales?: number | null
          parceria_revenue?: number | null
          parceria_sales?: number | null
          projetos_revenue?: number | null
          projetos_sales?: number | null
          real_cost?: number | null
          renovacao_revenue?: number | null
          renovacao_sales?: number | null
          roas?: number | null
          roi?: number | null
          sdr_ia_ig?: number | null
          socios_revenue?: number | null
          socios_sales?: number | null
          stage_01_actual?: number | null
          stage_01_rate?: number | null
          stage_01_target?: number | null
          stage_02_actual?: number | null
          stage_02_rate?: number | null
          stage_02_target?: number | null
          stage_03_actual?: number | null
          stage_03_rate?: number | null
          stage_03_target?: number | null
          stage_04_actual?: number | null
          stage_04_rate?: number | null
          stage_04_target?: number | null
          stage_05_actual?: number | null
          stage_05_rate?: number | null
          stage_05_target?: number | null
          stage_06_actual?: number | null
          stage_06_rate?: number | null
          stage_06_target?: number | null
          stage_07_actual?: number | null
          stage_07_rate?: number | null
          stage_07_target?: number | null
          stage_08_actual?: number | null
          stage_08_rate?: number | null
          stage_08_target?: number | null
          start_date: string
          team_cost?: number | null
          total_cost?: number | null
          total_revenue?: number | null
          ultrameta_clint?: number | null
          ultrameta_liquido?: number | null
          updated_at?: string | null
          week_label: string
        }
        Update: {
          a010_revenue?: number | null
          a010_sales?: number | null
          ads_cost?: number | null
          approval_notes?: string | null
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          captacao_revenue?: number | null
          captacao_sales?: number | null
          cir?: number | null
          clint_revenue?: number | null
          clube_arremate_revenue?: number | null
          clube_arremate_sales?: number | null
          contract_revenue?: number | null
          contract_sales?: number | null
          cpl?: number | null
          cplr?: number | null
          created_at?: string | null
          custo_real?: number | null
          efeito_alavanca_revenue?: number | null
          efeito_alavanca_sales?: number | null
          end_date?: string
          faturamento_clint?: number | null
          faturamento_total?: number | null
          formacao_revenue?: number | null
          formacao_sales?: number | null
          id?: string
          imersao_revenue?: number | null
          imersao_sales?: number | null
          imersao_socios_revenue?: number | null
          imersao_socios_sales?: number | null
          incorporador_50k?: number | null
          mentoria_caixa_revenue?: number | null
          mentoria_caixa_sales?: number | null
          mentoria_grupo_caixa_revenue?: number | null
          mentoria_grupo_caixa_sales?: number | null
          ob_construir?: number | null
          ob_construir_alugar_revenue?: number | null
          ob_construir_alugar_sales?: number | null
          ob_construir_revenue?: number | null
          ob_construir_sales?: number | null
          ob_evento_revenue?: number | null
          ob_evento_sales?: number | null
          ob_vitalicio?: number | null
          ob_vitalicio_revenue?: number | null
          ob_vitalicio_sales?: number | null
          office_cost?: number | null
          operating_cost?: number | null
          operating_profit?: number | null
          outros_revenue?: number | null
          outros_sales?: number | null
          p2_revenue?: number | null
          p2_sales?: number | null
          parceria_revenue?: number | null
          parceria_sales?: number | null
          projetos_revenue?: number | null
          projetos_sales?: number | null
          real_cost?: number | null
          renovacao_revenue?: number | null
          renovacao_sales?: number | null
          roas?: number | null
          roi?: number | null
          sdr_ia_ig?: number | null
          socios_revenue?: number | null
          socios_sales?: number | null
          stage_01_actual?: number | null
          stage_01_rate?: number | null
          stage_01_target?: number | null
          stage_02_actual?: number | null
          stage_02_rate?: number | null
          stage_02_target?: number | null
          stage_03_actual?: number | null
          stage_03_rate?: number | null
          stage_03_target?: number | null
          stage_04_actual?: number | null
          stage_04_rate?: number | null
          stage_04_target?: number | null
          stage_05_actual?: number | null
          stage_05_rate?: number | null
          stage_05_target?: number | null
          stage_06_actual?: number | null
          stage_06_rate?: number | null
          stage_06_target?: number | null
          stage_07_actual?: number | null
          stage_07_rate?: number | null
          stage_07_target?: number | null
          stage_08_actual?: number | null
          stage_08_rate?: number | null
          stage_08_target?: number | null
          start_date?: string
          team_cost?: number | null
          total_cost?: number | null
          total_revenue?: number | null
          ultrameta_clint?: number | null
          ultrameta_liquido?: number | null
          updated_at?: string | null
          week_label?: string
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          contact_avatar: string | null
          contact_id: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          deal_id: string | null
          id: string
          instance_id: string | null
          is_group: boolean | null
          last_message: string | null
          last_message_at: string | null
          owner_id: string | null
          remote_jid: string
          unread_count: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_avatar?: string | null
          contact_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          id?: string
          instance_id?: string | null
          is_group?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          owner_id?: string | null
          remote_jid: string
          unread_count?: number | null
          updated_at?: string
        }
        Update: {
          contact_avatar?: string | null
          contact_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          id?: string
          instance_id?: string | null
          is_group?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          owner_id?: string | null
          remote_jid?: string
          unread_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "crm_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversations_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_instances: {
        Row: {
          client_token: string | null
          connected_at: string | null
          created_at: string
          created_by: string | null
          id: string
          instance_id: string
          name: string
          phone_number: string | null
          status: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_token?: string | null
          connected_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          instance_id: string
          name?: string
          phone_number?: string | null
          status?: string
          token: string
          updated_at?: string
        }
        Update: {
          client_token?: string | null
          connected_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          instance_id?: string
          name?: string
          phone_number?: string | null
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          delivered_at: string | null
          direction: string
          id: string
          message_id_whatsapp: string | null
          metadata: Json | null
          read_at: string | null
          sender_id: string | null
          sender_name: string | null
          sent_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          delivered_at?: string | null
          direction?: string
          id?: string
          message_id_whatsapp?: string | null
          metadata?: Json | null
          read_at?: string | null
          sender_id?: string | null
          sender_name?: string | null
          sent_at?: string
          status?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          delivered_at?: string | null
          direction?: string
          id?: string
          message_id_whatsapp?: string | null
          metadata?: Json | null
          read_at?: string | null
          sender_id?: string | null
          sender_name?: string | null
          sent_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      working_days_calendar: {
        Row: {
          ano_mes: string
          created_at: string | null
          dias_extras_trabalhados: NonNullable<Json>
          dias_uteis_base: number
          dias_uteis_closer: number | null
          dias_uteis_final: number
          feriados_nacionais: Json | null
          id: string
          ifood_mensal_calculado: number | null
          ifood_valor_dia: number
          observacoes: string | null
          paradas_empresa: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ano_mes: string
          created_at?: string | null
          dias_extras_trabalhados?: NonNullable<Json>
          dias_uteis_base?: number
          dias_uteis_closer?: number | null
          dias_uteis_final?: number
          feriados_nacionais?: Json | null
          id?: string
          ifood_mensal_calculado?: never
          ifood_valor_dia?: number
          observacoes?: string | null
          paradas_empresa?: Json | null
          updated_at?: string | null
        }
        Update: {
          ano_mes?: string
          created_at?: string | null
          dias_extras_trabalhados?: NonNullable<Json>
          dias_uteis_base?: number
          dias_uteis_closer?: number | null
          dias_uteis_final?: number
          feriados_nacionais?: Json | null
          id?: string
          ifood_mensal_calculado?: never
          ifood_valor_dia?: number
          observacoes?: string | null
          paradas_empresa?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      consorcio_cobranca_cotas: {
        Row: {
          abertas_qtd: number | null
          abertas_valor: number | null
          aguardando_promessa: boolean | null
          cancelado_em: string | null
          card_id: string | null
          cliente: string | null
          cota: string | null
          data_promessa: string | null
          dias_atraso: number | null
          grupo: string | null
          mcf_pagas_qtd: number | null
          mcf_pagas_valor: number | null
          motivo: string | null
          pagas_qtd: number | null
          pagas_valor: number | null
          parcelas_geradas: number | null
          prazo: number | null
          proxima_acao_em: string | null
          responsavel: string | null
          responsavel_id: string | null
          status_cota: string | null
          telefone: string | null
          ultima_data_paga: string | null
          ultima_paga: number | null
          ultimo_contato_em: string | null
          ultimo_contato_por: string | null
          ultimo_resultado: string | null
          valor_credito: number | null
          vencidas_cancelamento_cliente_qtd: number | null
          vencidas_cancelamento_cliente_valor: number | null
          vencidas_cancelamento_mcf_qtd: number | null
          vencidas_cancelamento_mcf_valor: number | null
          vencidas_cancelamento_qtd: number | null
          vencidas_cancelamento_valor: number | null
          vencidas_qtd: number | null
          vencidas_valor: number | null
          vendedor: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "consorcio_cobranca_responsavel_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consorcio_cobranca_responsavel_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "user_performance_summary"
            referencedColumns: ["user_id"]
          },
        ]
      }
      deal_current_stages: {
        Row: {
          current_stage: string | null
          current_stage_lower: string | null
          deal_id: string | null
          last_stage_change: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      deal_task_stats_monthly: {
        Row: {
          completed_by: string | null
          completion_rate: number | null
          month: string | null
          overdue_completed: number | null
          tasks_canceled: number | null
          tasks_completed: number | null
          tasks_pending: number | null
          tasks_total: number | null
          template_id: string | null
          type: Database["public"]["Enums"]["activity_task_type"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "deal_tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "activity_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_recordings_lista: {
        Row: {
          analysis_status: string | null
          closer_id: string | null
          created_at: string | null
          duration_minutes: number | null
          ended_at: string | null
          host_email: string | null
          id: string | null
          ingest_status: string | null
          language: string | null
          match_method: string | null
          meetgeek_meeting_id: string | null
          meeting_slot_id: string | null
          source: string | null
          started_at: string | null
          title: string | null
          transcript_chars: number | null
          transcript_purged_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          analysis_status?: string | null
          closer_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          host_email?: string | null
          id?: string | null
          ingest_status?: string | null
          language?: string | null
          match_method?: string | null
          meetgeek_meeting_id?: string | null
          meeting_slot_id?: string | null
          source?: string | null
          started_at?: string | null
          title?: string | null
          transcript_chars?: number | null
          transcript_purged_at?: string | null
          updated_at?: string | null
        }
        Update: {
          analysis_status?: string | null
          closer_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          ended_at?: string | null
          host_email?: string | null
          id?: string | null
          ingest_status?: string | null
          language?: string | null
          match_method?: string | null
          meetgeek_meeting_id?: string | null
          meeting_slot_id?: string | null
          source?: string | null
          started_at?: string | null
          title?: string | null
          transcript_chars?: number | null
          transcript_purged_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_recordings_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_recordings_meeting_slot_id_fkey"
            columns: ["meeting_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      mkt_funnel_events: {
        Row: {
          canal: string | null
          first_ad_id: string | null
          first_paid_at: string | null
          id: number | null
          last_ad_id: string | null
          occurred_at: string | null
          origem: string | null
          pago_ok: boolean | null
          person: string | null
          produto: string | null
          tipo: string | null
          valido: boolean | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_funnel_events_v1_old: {
        Row: {
          first_ad_id: string | null
          first_paid_at: string | null
          id: number | null
          last_ad_id: string | null
          occurred_at: string | null
          person: string | null
          ref_id: string | null
          tipo: string | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_funnel_events_v2_old: {
        Row: {
          canal: string | null
          first_ad_id: string | null
          first_paid_at: string | null
          id: number | null
          last_ad_id: string | null
          occurred_at: string | null
          origem: string | null
          pago_ok: boolean | null
          person: string | null
          tipo: string | null
          valido: boolean | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_funnel_events_v3_old: {
        Row: {
          canal: string | null
          first_ad_id: string | null
          first_paid_at: string | null
          id: number | null
          last_ad_id: string | null
          occurred_at: string | null
          origem: string | null
          pago_ok: boolean | null
          person: string | null
          tipo: string | null
          valido: boolean | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_funnel_person: {
        Row: {
          ad_id: string | null
          adset_id: string | null
          campaign_id: string | null
          canal: string | null
          canal_conhecimento: string | null
          cliente_antes: boolean | null
          contrato_at: string | null
          contrato_reembolsado: boolean | null
          contrato_reembolsado_at: string | null
          entrada_at: string | null
          first_channel: string | null
          first_organic_at: string | null
          first_paid_at: string | null
          first_touch_at: string | null
          liq_contrato: number | null
          liq_entrada: number | null
          liq_parceria: number | null
          origem: string | null
          parceria_at: string | null
          person: string | null
          placement: string | null
          r1_agendada_at: string | null
          r1_realizada_at: string | null
          r2_agendada_at: string | null
          r2_realizada_at: string | null
          touches: number | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_funnel_person_v1_old: {
        Row: {
          ad_id: string | null
          adset_id: string | null
          campaign_id: string | null
          canal: string | null
          canal_conhecimento: string | null
          cliente_antes: boolean | null
          contrato_at: string | null
          entrada_at: string | null
          first_channel: string | null
          first_organic_at: string | null
          first_paid_at: string | null
          first_touch_at: string | null
          liq_contrato: number | null
          liq_entrada: number | null
          liq_parceria: number | null
          origem: string | null
          parceria_at: string | null
          person: string | null
          placement: string | null
          r1_agendada_at: string | null
          r1_realizada_at: string | null
          r2_agendada_at: string | null
          r2_realizada_at: string | null
          touches: number | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_identity: {
        Row: {
          contact_id: string | null
          key: string | null
          key_type: string | null
          via: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_paid_touch_person: {
        Row: {
          ad_id: string | null
          occurred_at: string | null
          person: string | null
          touchpoint_id: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_person_attribution: {
        Row: {
          attributed_channel: string | null
          email_norm: string | null
          first_ad_id: string | null
          first_adset_id: string | null
          first_campaign_id: string | null
          first_channel: string | null
          first_organic_at: string | null
          first_paid_at: string | null
          first_paid_product: string | null
          first_placement: string | null
          first_touch_at: string | null
          first_utm_campaign: string | null
          first_utm_content: string | null
          first_utm_medium: string | null
          has_organic_form: boolean | null
          has_paid: boolean | null
          last_ad_id: string | null
          last_campaign_id: string | null
          last_paid_at: string | null
          last_touch_at: string | null
          last_utm_content: string | null
          organic_canal: string | null
          organic_origem: string | null
          phone_norm: string | null
          touches: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_person_canon: {
        Row: {
          contact_id: string | null
          person: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_sale_attribution: {
        Row: {
          attributed_channel: string | null
          email: string | null
          first_ad_id: string | null
          first_adset_id: string | null
          first_campaign_id: string | null
          first_channel: string | null
          first_organic_at: string | null
          first_paid_at: string | null
          first_paid_touchpoint_id: number | null
          first_placement: string | null
          first_touch_at: string | null
          first_utm_campaign: string | null
          first_utm_content: string | null
          first_utm_medium: string | null
          last_ad_id: string | null
          last_campaign_id: string | null
          last_paid_at: string | null
          last_utm_content: string | null
          net_value: number | null
          organic_canal: string | null
          organic_matched_by: string | null
          organic_origem: string | null
          paid_matched_by: string | null
          product_name: string | null
          sale_date: string | null
          sale_id: string | null
          source: string | null
          touches: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_sale_person: {
        Row: {
          etapa: string | null
          occurred_at: string | null
          person: string | null
          produto: string | null
          ref_id: string | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_sale_person_v2: {
        Row: {
          occurred_at: string | null
          person: string | null
          produto: string | null
          ref_id: string | null
          tipo: string | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_sync_status: {
        Row: {
          ads_upserted: number | null
          dias_para_token_expirar: number | null
          error: string | null
          finished_at: string | null
          id: number | null
          rows_upserted: number | null
          since_date: string | null
          started_at: string | null
          status: string | null
          token_expires_at: string | null
          ultimo_dia_com_custo: string | null
          until_date: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_touch_contact: {
        Row: {
          contact_id: string | null
          touchpoint_id: number | null
          via: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      mkt_tracking_health: {
        Row: {
          ad_id_com_custo: number | null
          com_ad_id: number | null
          com_utm: number | null
          compras_entrada: number | null
          macro_nao_resolvida: number | null
          mes: string | null
          pct_com_anuncio: number | null
          source: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      user_performance_summary: {
        Row: {
          commission_rate: number | null
          department: string | null
          email: string | null
          fixed_salary: number | null
          full_name: string | null
          hire_date: string | null
          is_active: boolean | null
          ote: number | null
          position: string | null
          role: Database["public"]["Enums"]["app_role"] | null
          status: Database["public"]["Enums"]["user_status"] | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_a010_reconciliation: {
        Row: {
          day: string | null
          source: string | null
          transactions: number | null
          transactions_orphan: number | null
          transactions_with_deal: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_automation_confirmacao_r1_health: {
        Row: {
          day: string | null
          qtd: number | null
          reason: string | null
          status: Database["public"]["Enums"]["automation_status"] | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_cliente_consolidado: {
        Row: {
          cliente_cpf: string | null
          cliente_email: string | null
          cliente_nome: string | null
          cliente_telefone: string | null
          historico_compras: Json | null
          primeira_compra: string | null
          qtd_bus: number | null
          qtd_gateways: number | null
          qtd_linhas_produto: number | null
          qtd_produtos: number | null
          tem_reembolso: boolean | null
          total_bruto_produtos: number | null
          total_liquido_pago: number | null
          ultima_compra: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_closer_reuniao_avaliada: {
        Row: {
          aderencia_pct: number | null
          bu: string | null
          closer_email: string | null
          closer_id: string | null
          closer_nome: string | null
          contract_paid_at: string | null
          deal_id: string | null
          dia: string | null
          etapas: Json | null
          icp_segment: string | null
          meeting_slot_id: string | null
          meeting_type: string | null
          nota_geral: number | null
          recording_id: string | null
          reembolsado: boolean | null
          review_id: string | null
          scheduled_at: string | null
          script_versao: number | null
          vendeu: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "meeting_ai_reviews_closer_id_fkey"
            columns: ["closer_id"]
            isOneToOne: false
            referencedRelation: "closers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_ai_reviews_meeting_slot_id_fkey"
            columns: ["meeting_slot_id"]
            isOneToOne: false
            referencedRelation: "meeting_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_ai_reviews_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "meeting_recordings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_ai_reviews_recording_id_fkey"
            columns: ["recording_id"]
            isOneToOne: false
            referencedRelation: "meeting_recordings_lista"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_slot_attendees_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "crm_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_ig_midias: {
        Row: {
          alcance: number | null
          comentarios: number | null
          compartilhamentos: number | null
          compartilhamentos_pct: number | null
          curtidas: number | null
          dia_semana: number | null
          engajamento_pct: number | null
          hora_brt: number | null
          ig_user_id: string | null
          interacoes: number | null
          legenda: string | null
          media_id: string | null
          metricas_em: string | null
          metricas_erro: string | null
          metricas_erro_em: string | null
          metricas_falhas: number | null
          permalink: string | null
          produto: string | null
          publicado_brt: string | null
          publicado_em: string | null
          raw: Json | null
          roteiro_gancho: string | null
          roteiro_id: string | null
          roteiro_pilar: string | null
          roteiro_tema: string | null
          salvamentos: number | null
          salvamentos_pct: number | null
          seguidores_ganhos: number | null
          shortcode: string | null
          sincronizado_em: string | null
          taxa_pulo: number | null
          tempo_medio_ms: number | null
          tempo_total_ms: number | null
          thumbnail_url: string | null
          tipo: string | null
          views: number | null
          visitas_perfil: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ig_midias_ig_user_id_fkey"
            columns: ["ig_user_id"]
            isOneToOne: false
            referencedRelation: "ig_contas"
            referencedColumns: ["ig_user_id"]
          },
        ]
      }
      vw_linhas_marcadas_como_eco: {
        Row: {
          customer_email: string | null
          dedupe_reason: string | null
          id: string | null
          net_value: number | null
          product_price: number | null
          produto: string | null
          sale_date: string | null
          source: string | null
          tem_contraparte_a001_a009: boolean | null
        }
        ComputedFields: never
        Insert: {
          customer_email?: string | null
          dedupe_reason?: string | null
          id?: string | null
          net_value?: number | null
          product_price?: number | null
          produto?: never
          sale_date?: string | null
          source?: string | null
          tem_contraparte_a001_a009?: never
        }
        Update: {
          customer_email?: string | null
          dedupe_reason?: string | null
          id?: string | null
          net_value?: number | null
          product_price?: number | null
          produto?: never
          sale_date?: string | null
          source?: string | null
          tem_contraparte_a001_a009?: never
        }
        Relationships: []
      }
      vw_produtos_cadastrados_sem_bu: {
        Row: {
          clientes: number | null
          gateways: string | null
          is_active: boolean | null
          liquido: number | null
          preco_medio_cobrado: number | null
          primeira_venda: string | null
          product_configuration_id: string | null
          product_name: string | null
          reference_price: number | null
          ultima_venda: string | null
          vendas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_produtos_nao_cadastrados: {
        Row: {
          maior_preco_bruto: number | null
          primeira_venda: string | null
          product_name: string | null
          qtd_vendas: number | null
          source: string | null
          ultima_venda: string | null
          valor_liquido: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_venda_dono: {
        Row: {
          dono_fonte: string | null
          dono_key: string | null
          venda_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_venda_por_produto: {
        Row: {
          bruto_produto: number | null
          bu: string | null
          cliente_cpf: string | null
          cliente_email: string | null
          cliente_nome: string | null
          cliente_telefone: string | null
          dias_entre_pagamentos: number | null
          gateway: string | null
          liquido_pago: number | null
          pagamentos: number | null
          parcelas_contratadas: number | null
          primeiro_pagamento: string | null
          produto: string | null
          qtd_pedidos_no_gateway: number | null
          tem_reembolso: boolean | null
          ultimo_pagamento: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_vendas_base: {
        Row: {
          customer_document: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          email_norm: string | null
          gateway_sale_id: string | null
          gross_override: number | null
          hubla_id: string | null
          id: string | null
          installment_number: number | null
          linked_attendee_id: string | null
          net_value: number | null
          product_category: string | null
          product_name: string | null
          product_price: number | null
          produto_cadastrado: boolean | null
          produto_canonico: string | null
          reference_price: number | null
          sale_date: string | null
          sale_origin: string | null
          sale_status: string | null
          source: string | null
          target_bu: string | null
          total_installments: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "hubla_transactions_linked_attendee_id_fkey"
            columns: ["linked_attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_vendas_painel: {
        Row: {
          customer_document: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          email_norm: string | null
          gateway_sale_id: string | null
          gross_override: number | null
          hubla_id: string | null
          id: string | null
          installment_number: number | null
          linked_attendee_id: string | null
          net_value: number | null
          product_category: string | null
          product_name: string | null
          product_price: number | null
          reference_price: number | null
          sale_date: string | null
          sale_origin: string | null
          sale_status: string | null
          source: string | null
          total_installments: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "hubla_transactions_linked_attendee_id_fkey"
            columns: ["linked_attendee_id"]
            isOneToOne: false
            referencedRelation: "meeting_slot_attendees"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_templates: {
        Row: {
          body_preview: string | null
          category: string | null
          content_sid: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_active: boolean | null
          language: string | null
          name: string | null
          updated_at: string | null
          variables: string[] | null
        }
        ComputedFields: never
        Insert: {
          body_preview?: string | null
          category?: string | null
          content_sid?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          language?: string | null
          name?: string | null
          updated_at?: string | null
          variables?: never
        }
        Update: {
          body_preview?: string | null
          category?: string | null
          content_sid?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          language?: string | null
          name?: string | null
          updated_at?: string | null
          variables?: never
        }
        Relationships: []
      }
    }
    Functions: {
      _actor_name: { Args: { _uid: string }; Returns: string }
      _assert_stage_admin: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _auditoria_dia_util: { Args: { p_data: string }; Returns: boolean }
      _auditoria_dias_uteis_anteriores: {
        Args: { p_ref: string }
        Returns: string[]
      }
      _auditoria_proximo_dia_util: { Args: { p_data: string }; Returns: string }
      _c360_ident: {
        Args: { _contact_id: string }
        Returns: {
          contact_ids: string[]
          emails: string[]
          phones: string[]
        }[]
      }
      _c360_pode_ver: { Args: { _ids: string[] }; Returns: boolean }
      _card_id_for_subscription: { Args: { _sub: string }; Returns: string }
      _percentual_comissao: {
        Args: { numero_parcela: number; tipo_produto: string }
        Returns: number
      }
      _presenca_pessoas: {
        Args: { p_bu: string; p_data: string }
        Returns: {
          conta: boolean
          corr_em: string
          corr_motivo: string
          corr_por: string
          corr_presente: boolean
          meta: number
          nome: string
          origem: string
          papel: string
          pessoa_id: string
          presente: boolean
          presente_login: boolean
          primeiro_acesso: string
          profile_id: string
          regra: string
          tipo: string
        }[]
      }
      _rdo_m: {
        Args: {
          p_agregacao: string
          p_dia: number
          p_mes: number
          p_meta: number
          p_obs?: string
        }
        Returns: Json
      }
      _tmp_prof: { Args: Record<PropertyKey, never>; Returns: string }
      _wa_aplicar_pausa: {
        Args: {
          p_motivo: string
          p_pausar: boolean
          p_por: string
          p_por_nome: string
        }
        Returns: Json
      }
      academia_abrir_extensao: { Args: { _frente_id: string }; Returns: string }
      academia_app_equipe: { Args: Record<PropertyKey, never>; Returns: Json }
      academia_app_trilha: { Args: Record<PropertyKey, never>; Returns: Json }
      academia_assinar_marco: {
        Args: { _milestone_id: string; _observacoes?: string; _papel: string }
        Returns: undefined
      }
      academia_atribuir_trilhas: {
        Args: { _template_ids: string[]; _user_id: string }
        Returns: Json
      }
      academia_buscar_usuarios: {
        Args: { _busca: string }
        Returns: {
          email: string
          full_name: string
          id: string
        }[]
      }
      academia_check_badges: { Args: { _uid: string }; Returns: undefined }
      academia_desmarcar_tarefa: {
        Args: { _user_task_id: string }
        Returns: undefined
      }
      academia_enviar_tarefa: {
        Args: { _evidencia_url?: string; _user_task_id: string }
        Returns: string
      }
      academia_fase_concluida: {
        Args: { _codigo: string; _user_track_id: string }
        Returns: boolean
      }
      academia_fase_liberada: {
        Args: { _phase_id: string; _user_track_id: string }
        Returns: boolean
      }
      academia_gerar_trilha: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      academia_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      academia_is_gestor_de: { Args: { _uid: string }; Returns: boolean }
      academia_is_padrinho_de: { Args: { _uid: string }; Returns: boolean }
      academia_media_turma: { Args: Record<PropertyKey, never>; Returns: Json }
      academia_nivel_por_xp: { Args: { _xp: number }; Returns: string }
      academia_nomes: {
        Args: { _ids: string[] }
        Returns: {
          full_name: string
          id: string
        }[]
      }
      academia_notificar: {
        Args: {
          _corpo: string
          _link: string
          _tipo: string
          _titulo: string
          _uid: string
        }
        Returns: undefined
      }
      academia_pode_ver: { Args: { _uid: string }; Returns: boolean }
      academia_produto_nivel_ok: {
        Args: { _nivel: number; _produto: string; _uid: string }
        Returns: boolean
      }
      academia_quiz_conferir: {
        Args: { _question_id: string; _resposta: number }
        Returns: Json
      }
      academia_quiz_finalizar: {
        Args: { _quiz_id: string; _respostas: Json }
        Returns: Json
      }
      academia_quiz_perguntas: {
        Args: { _quiz_id: string }
        Returns: {
          alternativas: Json
          enunciado: string
          id: string
          ordem: number
        }[]
      }
      academia_relatorios: { Args: Record<PropertyKey, never>; Returns: Json }
      academia_validar_tarefa: {
        Args: { _aprovar: boolean; _comentario?: string; _user_task_id: string }
        Returns: undefined
      }
      admin_deactivate_crm_stage: {
        Args: {
          p_motivo?: string
          p_move_to_stage_id?: string
          p_stage_id: string
        }
        Returns: Json
      }
      admin_delete_crm_stage: { Args: { p_stage_id: string }; Returns: Json }
      admin_reactivate_crm_stage: {
        Args: { p_stage_id: string }
        Returns: Json
      }
      admin_reorder_crm_stages: {
        Args: { p_origin_id: string; p_stage_ids: string[] }
        Returns: Json
      }
      admin_stage_overview: {
        Args: { p_origin_id: string }
        Returns: {
          automacoes: number
          color: string
          deals_arquivados: number
          deals_ativos: number
          id: string
          is_active: boolean
          is_won_stage: boolean
          pode_excluir: boolean
          regras_replicacao: number
          stage_name: string
          stage_order: number
          tem_espelho_local: boolean
          ultimo_movimento: string
          webhooks: number
        }[]
      }
      agendador_ajuste_info: { Args: { p_attendee_id: string }; Returns: Json }
      app_dias_uteis: {
        Args: { p_fim: string; p_ini: string }
        Returns: number
      }
      app_pascoa: { Args: { p_ano: number }; Returns: string }
      apply_no_show_approval_effects: {
        Args: { p_validation_id: string }
        Returns: undefined
      }
      apply_retroactive_cargo_change: {
        Args: {
          p_cargo_catalogo_id: string
          p_employee_id: string
          p_motivo?: string
          p_update_comp_plans?: boolean
          p_valid_from: string
        }
        Returns: Json
      }
      ar_extract_product_code: { Args: { p_name: string }; Returns: string }
      ar_gerente_conta_por_titulo: {
        Args: { p_titulo_id?: string }
        Returns: {
          area: string
          gerente_email: string
          gerente_nome: string
          gerente_telefone: string
          recebido_em: string
          titulo_id: string
        }[]
      }
      ar_get_reference_price: { Args: { p_code: string }; Returns: number }
      asaas_caucao_recon: { Args: { p_cobrancas: Json }; Returns: Json }
      assign_partner_to_gr: {
        Args: {
          p_bu?: string
          p_contact_id?: string
          p_customer_email: string
          p_customer_name: string
          p_customer_phone: string
          p_deal_id?: string
          p_product: string
          p_transaction_id: string
          p_value: number
        }
        Returns: string
      }
      atribuicao_closer_vendas: {
        Args: { p_bu?: string; p_ids: string[] }
        Returns: Json
      }
      auditoria_contato_d0: { Args: { p_ref?: string }; Returns: Json }
      auditoria_cron_disparar: { Args: { p_body?: Json }; Returns: undefined }
      auditoria_leads_sem_interacao: { Args: { p_ref?: string }; Returns: Json }
      auditoria_noshow: { Args: { p_ref?: string }; Returns: Json }
      auto_move_deal_to_em_contato: {
        Args: {
          p_deal_id: string
          p_description?: string
          p_metadata?: Json
          p_source: string
        }
        Returns: boolean
      }
      autolink_orphan_a000_transactions: {
        Args: { p_limit?: number }
        Returns: Json
      }
      briefing_marcar_manual: {
        Args: { p_deal_id: string }
        Returns: undefined
      }
      build_consorcio_sale_webhook_payload: {
        Args: {
          card: Omit<
            Database["public"]["Tables"]["consortium_cards"]["Row"],
            Database["public"]["Tables"]["consortium_cards"]["ComputedFields"]
          >
          event_name: string
        }
        Returns: Json
      }
      build_sale_webhook_payload: {
        Args: {
          _event: string
          _tx: Omit<
            Database["public"]["Tables"]["hubla_transactions"]["Row"],
            Database["public"]["Tables"]["hubla_transactions"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      call_is_visible: {
        Args: { _created_at: string; _user_id: string }
        Returns: boolean
      }
      can_access_consorcio_pii: { Args: { _user_id: string }; Returns: boolean }
      can_edit_bi_consorcio_meta: {
        Args: { _user_id: string }
        Returns: boolean
      }
      can_edit_bi_incorporador_meta: {
        Args: { _user_id: string }
        Returns: boolean
      }
      can_edit_bi_solar_meta: { Args: { _user_id: string }; Returns: boolean }
      can_manage_ar: { Args: { _user_id: string }; Returns: boolean }
      can_reverter_etapa_consorcio: {
        Args: { _user_id: string }
        Returns: boolean
      }
      can_self_manage_agenda: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      canais_entrada_lista: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      canal_da_etiqueta: {
        Args: { p_tag: string }
        Returns: {
          canal: string
          prioridade: number
        }[]
      }
      canal_do_produto: { Args: { p_nome: string }; Returns: string }
      canal_entrada_vendas: { Args: { p_ids: string[] }; Returns: Json }
      capacidade_dia: { Args: { p_bu: string; p_data: string }; Returns: Json }
      carrinho_acompanhamento_salvar: {
        Args: {
          p_campos: Json
          p_contrato_attendee_id: string
          p_deal_id: string
        }
        Returns: {
          contrato_attendee_id: string
          deal_id: string | null
          desistencia: boolean
          motivo: string | null
          observacao: string | null
          origem: string
          proximo_contato: string | null
          reembolso_solicitado: boolean
          safra_id: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "carrinho_acompanhamento"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      carrinho_nome_tokens: { Args: { p: string }; Returns: string[] }
      carrinho_pode_configurar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      carrinho_pode_editar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      carrinho_pode_ver: { Args: Record<PropertyKey, never>; Returns: boolean }
      carrinho_rolar_pendentes: {
        Args: { p_dia?: string; p_dry_run?: boolean }
        Returns: {
          contrato_attendee_id: string
          lead_name: string
          r2_data: string
          safra_destino: string
          safra_origem: string
          status_reuniao: string
        }[]
      }
      carrinho_rotulo_produto: { Args: { p_nome: string }; Returns: string }
      carrinho_safra_leads: {
        Args: { p_safra_id: string }
        Returns: {
          acompanhamento_atualizado_em: string
          acompanhamento_atualizado_por: string
          closer_r1: string
          closer_r2: string
          contact_id: string
          contract_paid_at: string
          contrato_attendee_id: string
          data_compra: string
          deal_id: string
          desistencia: boolean
          email: string
          lead_name: string
          motivo: string
          movimento: string
          observacao: string
          parceria_data: string
          parceria_liquido: number
          parceria_produtos: string
          parceria_quando: string
          parceria_rotulo: string
          proximo_contato: string
          r2_attendee_id: string
          r2_data: string
          r2_meeting_id: string
          r2_no_shows: number
          r2_posicao: string
          r2_status_nome: string
          r2_tentativas: number
          reembolsado_em: string
          safra_vinculo_id: string
          safra_vinculo_label: string
          sdr_name: string
          situacao: string
          status_reuniao: string
          telefone: string
        }[]
      }
      carrinho_safra_linhas: {
        Args: { p_safra_id: string }
        Returns: {
          acompanhamento_atualizado_em: string
          acompanhamento_atualizado_por: string
          closer_r1: string
          closer_r2: string
          contact_id: string
          contract_paid_at: string
          contrato_attendee_id: string
          data_compra: string
          deal_id: string
          desistencia: boolean
          email: string
          lead_name: string
          motivo: string
          movimento: string
          observacao: string
          origem: string
          parceria_data: string
          parceria_liquido: number
          parceria_produtos: string
          parceria_quando: string
          parceria_rotulo: string
          proximo_contato: string
          r2_attendee_id: string
          r2_data: string
          r2_meeting_id: string
          r2_no_shows: number
          r2_posicao: string
          r2_status_nome: string
          r2_tentativas: number
          reembolsado_em: string
          reembolso_solicitado: boolean
          safra_vinculo_id: string
          safra_vinculo_label: string
          sdr_name: string
          situacao: string
          status_reuniao: string
          telefone: string
        }[]
      }
      carrinho_safra_lista: {
        Args: { p_safra_id: string }
        Returns: {
          acompanhamento_atualizado_em: string
          acompanhamento_atualizado_por: string
          closer_r1: string
          closer_r2: string
          contact_id: string
          contract_paid_at: string
          contrato_attendee_id: string
          data_compra: string
          deal_id: string
          desistencia: boolean
          email: string
          lead_name: string
          motivo: string
          movimento: string
          observacao: string
          origem: string
          parceria_data: string
          parceria_liquido: number
          parceria_produtos: string
          parceria_quando: string
          parceria_rotulo: string
          proximo_contato: string
          r2_attendee_id: string
          r2_data: string
          r2_encontrada_por: string
          r2_meeting_id: string
          r2_no_shows: number
          r2_posicao: string
          r2_status_nome: string
          r2_tentativas: number
          reembolsado_em: string
          reembolso_solicitado: boolean
          safra_vinculo_id: string
          safra_vinculo_label: string
          sdr_name: string
          situacao: string
          status_reuniao: string
          telefone: string
        }[]
      }
      carrinho_safra_para_data: {
        Args: { p_bu?: string; p_data: string }
        Returns: {
          bu: string
          created_at: string
          created_by: string | null
          data_final: string
          data_inicial: string
          editada_manual: boolean
          fechamento_carrinho: string
          id: string
          observacao: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "carrinho_safras"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      carrinho_safra_salvar: {
        Args: {
          p_data_final: string
          p_data_inicial: string
          p_fechamento: string
          p_id: string
          p_observacao?: string
        }
        Returns: {
          bu: string
          created_at: string
          created_by: string | null
          data_final: string
          data_inicial: string
          editada_manual: boolean
          fechamento_carrinho: string
          id: string
          observacao: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "carrinho_safras"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      caucoes_efetivas: {
        Args: { p_bu?: string; p_from: string; p_to: string }
        Returns: {
          attendee_id: string
          closer_bu: string
          closer_id: string
          closer_name: string
          contract_paid_at: string
          deal_id: string
          eff_date: string
          fonte: string
          lead_name: string
          origin_id: string
          refunded_at: string
          sdr_email: string
          sdr_id: string
          sdr_name: string
          segment: string
          valor: number
        }[]
      }
      caucoes_efetivas_v2_teste: {
        Args: { p_bu?: string; p_from: string; p_to: string }
        Returns: {
          attendee_id: string
          closer_bu: string
          closer_id: string
          closer_name: string
          contract_paid_at: string
          deal_id: string
          eff_date: string
          fonte: string
          lead_name: string
          origin_id: string
          refunded_at: string
          sdr_email: string
          sdr_id: string
          sdr_name: string
          segment: string
          valor: number
        }[]
      }
      caucoes_orfas: {
        Args: { p_from: string; p_to: string }
        Returns: {
          customer_email: string
          customer_name: string
          linked_deal_id: string
          net_value: number
          product_name: string
          sale_date: string
          source: string
          transaction_id: string
          tx_date: string
        }[]
      }
      caucoes_orfas_v2_teste: {
        Args: { p_from: string; p_to: string }
        Returns: {
          customer_email: string
          customer_name: string
          linked_deal_id: string
          net_value: number
          product_name: string
          sale_date: string
          source: string
          transaction_id: string
          tx_date: string
        }[]
      }
      ceo_painel: { Args: Record<PropertyKey, never>; Returns: Json }
      ceo_painel_atualizar: {
        Args: { p_completo?: boolean }
        Returns: undefined
      }
      ceo_painel_bloco: {
        Args: { p_fim: string; p_ini: string }
        Returns: Json
      }
      ceo_painel_extras: {
        Args: { p_fim: string; p_ini: string }
        Returns: Json
      }
      check_duplicate_contact_by_identity: {
        Args: { p_email?: string; p_phone?: string }
        Returns: {
          contact_email: string
          contact_id: string
          contact_name: string
          contact_phone: string
          match_type: string
        }[]
      }
      check_duplicate_deal_by_identity: {
        Args: { p_email: string; p_origin_id: string; p_phone_suffix: string }
        Returns: string
      }
      classify_credito_icp: { Args: { p_answers: Json }; Returns: string }
      cleanup_stuck_automation_queue: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cliente_360: { Args: { _contact_id: string }; Returns: Json }
      cliente_360_extra: { Args: { _contact_id: string }; Returns: Json }
      cliente_timeline: {
        Args: { _contact_id: string }
        Returns: {
          ator: string
          bu: string
          deal_id: string
          detalhe: string
          tipo: string
          titulo: string
          ts: string
        }[]
      }
      closer_frases_avaliacao: {
        Args: {
          _ate: string
          _closer_id: string
          _de: string
          _icp_segment?: string
          _meeting_type?: string
        }
        Returns: {
          frase: string
          review_id: string
          tipo: string
        }[]
      }
      closers_do_usuario: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      compute_cobranca_stage: { Args: { _titulo_id: string }; Returns: string }
      consorcio_boletos_periodo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          boleto_id: string
          card_id: string
          cliente: string
          codigo_barras: string
          cota: string
          data_pagamento: string
          data_vencimento: string
          documento: string
          grupo: string
          installment_id: string
          linha_digitavel: string
          nosso_numero: string
          numero_parcela: number
          pagador_nome: string
          pagamento_confirmado_em: string
          pagamento_confirmado_por: string
          pagamento_confirmado_por_nome: string
          pagamento_fonte: string
          qtd_itens: number
          situacao: string
          status: string
          storage_path: string
          tem_individual_antigo: boolean
          tipo: string
          valor_boleto: number
          valor_parcela: number
        }[]
      }
      consorcio_boletos_vencimento: {
        Args: { p_vencimento: string }
        Returns: {
          boleto_id: string
          card_id: string
          cliente: string
          codigo_barras: string
          cota: string
          data_pagamento: string
          data_vencimento: string
          documento: string
          grupo: string
          installment_id: string
          linha_digitavel: string
          nosso_numero: string
          numero_parcela: number
          pagador_nome: string
          pagamento_confirmado_em: string
          pagamento_confirmado_por: string
          pagamento_confirmado_por_nome: string
          pagamento_fonte: string
          qtd_itens: number
          situacao: string
          status: string
          storage_path: string
          tem_individual_antigo: boolean
          tipo: string
          valor_boleto: number
          valor_parcela: number
        }[]
      }
      consorcio_boletos_vencimentos: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          data_vencimento: string
          parcelas: number
        }[]
      }
      consorcio_chave_cliente: {
        Args: { _cnpj: string; _cpf: string; _id: string; _nome: string }
        Returns: string
      }
      consorcio_chave_nome: { Args: { _nome: string }; Returns: string }
      consorcio_cobradores: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
      consorcio_cobranca_acesso: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      consorcio_cobranca_detalhe: { Args: { p_card_id: string }; Returns: Json }
      consorcio_cobranca_etapa_calcular: {
        Args: {
          p_contato: string
          p_dias: number
          p_hoje: string
          p_manual: string
          p_movido: string
          p_promessa: string
          p_resultado: string
          p_status: string
          p_vencidas: number
        }
        Returns: string
      }
      consorcio_cobranca_fila: {
        Args: {
          p_aba?: string
          p_atraso?: string
          p_busca?: string
          p_grupo?: string
          p_mcf?: string
          p_mes?: string
          p_pagina?: number
          p_responsavel?: string
          p_sem_contato?: number
          p_vendedor?: string
        }
        Returns: Json
      }
      consorcio_cobranca_grade_resumo: {
        Args: { p_card_id: string }
        Returns: Json
      }
      consorcio_cobranca_mover: {
        Args: { p_card_id: string; p_etapa: string }
        Returns: string
      }
      consorcio_cobranca_placar: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      consorcio_cobranca_quadro: {
        Args: {
          p_atraso?: string
          p_busca?: string
          p_etapa?: string
          p_grupo?: string
          p_pagina?: number
          p_responsavel?: string
          p_sem_contato?: number
        }
        Returns: Json
      }
      consorcio_cobranca_quadro_base: {
        Args: { p_ignorar_contato?: string }
        Returns: {
          dados: Json
          etapa: string
          participou: boolean
        }[]
      }
      consorcio_cobranca_quadro_placar: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      consorcio_cobranca_quadro_sincronizar: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      consorcio_cobranca_recuperado: { Args: { p_mes?: string }; Returns: Json }
      consorcio_cobranca_recuperado_detalhe: {
        Args: { p_mes: string; p_pessoa?: string }
        Returns: Json
      }
      consorcio_corrigir_vinculo_cota: {
        Args: {
          p_card_id: string
          p_confirmar_duplicado?: boolean
          p_deal_id: string
          p_registration_id?: string
        }
        Returns: Json
      }
      consorcio_desfazer_fora_funil: { Args: { p_id: string }; Returns: Json }
      consorcio_desfazer_parcela_inicial: {
        Args: { p_motivo: string; p_registro_id: string }
        Returns: Json
      }
      consorcio_gerar_parcelas: {
        Args: { p_card_id: string; p_parcelas: Json }
        Returns: number
      }
      consorcio_name_key: { Args: { p_name: string }; Returns: string }
      consorcio_parcelas_cota: {
        Args: { p_ate?: number; p_card_id: string; p_de?: number }
        Returns: {
          boleto_agrupado: boolean
          boleto_codigo_barras: string
          boleto_id: string
          boleto_linha_digitavel: string
          boleto_qtd_itens: number
          boleto_sent_at: string
          boleto_status: string
          boleto_storage_path: string
          boleto_valor: number
          boleto_vencimento: string
          card_id: string
          conferido_embracon_em: string
          conferido_embracon_ref: string
          data_pagamento: string
          data_vencimento: string
          id: string
          numero_parcela: number
          observacao: string
          pagamento_confirmado_em: string
          pagamento_confirmado_nome: string
          pagamento_confirmado_por: string
          pagamento_fonte: string
          status: string
          tipo: string
          valor_comissao: number
          valor_estimado: boolean
          valor_parcela: number
        }[]
      }
      consorcio_periodo_mes: { Args: { p: string }; Returns: string }
      consorcio_pessoa_nome_key: { Args: { p_name: string }; Returns: string }
      consorcio_producao_gerada: {
        Args: { p_bu?: string; p_fim: string; p_ini: string }
        Returns: Json
      }
      consorcio_relatorio_cota: { Args: { p_card_id: string }; Returns: Json }
      consorcio_resumo_cotas: {
        Args: {
          p_busca?: string
          p_grupo?: string
          p_limit?: number
          p_offset?: number
          p_quem_paga?: string
          p_responsavel?: string
          p_so_atraso?: boolean
          p_status?: string
        }
        Returns: {
          bloco_atual: number
          card_id: string
          cliente: string
          cota: string
          grupo: string
          mcf_aberto: number
          parcelas_geradas: number
          prazo: number
          proxima_numero: number
          proxima_quem_paga: string
          proxima_valor: number
          proxima_vencimento: string
          responsavel: string
          status_cota: string
          total: number
          ultima_paga: number
          vencidas_qtd: number
          vencidas_valor: number
        }[]
      }
      consorcio_reversao_status: {
        Args: { p_registro_ids: string[] }
        Returns: {
          card_existe: boolean
          card_id: string
          contemplacao: boolean
          dash_anunciado: boolean
          mes_fechado: boolean
          mes_referencia: string
          parcela_paga: boolean
          registro_id: string
          sem_data_reserva: boolean
          transferencia: boolean
        }[]
      }
      consorcio_reverter_etapa_5_para_4: {
        Args: { p_motivo: string; p_registro_id: string }
        Returns: Json
      }
      consorcio_sincronizar_stage_cota: {
        Args: { _deal_id: string }
        Returns: string
      }
      consorcio_situacao_cotas: {
        Args: { p_card_ids: string[] }
        Returns: {
          card_id: string
          parcelas_pagas: number
          tem_atraso: boolean
          total_parcelas: number
        }[]
      }
      consorcio_vendas_realizadas: {
        Args: { p_bu?: string; p_fim: string; p_ini: string }
        Returns: number
      }
      corrigir_agendador_reuniao: {
        Args: { p_attendee_id: string; p_booked_by: string }
        Returns: Json
      }
      credito_360_lista: {
        Args: Record<PropertyKey, never>
        Returns: {
          analista: string
          contact_id: string
          data_ref: string
          entrada_em: string
          faixa: string
          gerente: string
          nome: string
          numero_os: string
          produto_entrada: string
          status_os: string
          tem_preanalise: boolean
          valor: number
        }[]
      }
      credito_avancar_etapa: {
        Args: { p_acao: string; p_deal_id: string; p_motivo?: string }
        Returns: Json
      }
      credito_comprovantes_pode: { Args: { p_user: string }; Returns: boolean }
      credito_e_do_time: { Args: { p_uid: string }; Returns: boolean }
      credito_extrair_dados_pessoais: {
        Args: { p_answers: Json; p_deal_id: string }
        Returns: Json
      }
      credito_renda_total: { Args: { p_answers: Json }; Returns: number }
      crm_bus_da_origem: { Args: { _origin_id: string }; Returns: string[] }
      crm_deal_merge_custom_fields: {
        Args: { _deal_id: string; _patch: Json }
        Returns: Json
      }
      crm_owner_opcoes: {
        Args: { _origin_id: string }
        Returns: {
          bus: string[]
          email: string
          fora_da_bu: boolean
          full_name: string
          id: string
          role: string
          tipo: string
        }[]
      }
      crm_owner_opcoes_ids: {
        Args: { _ids: string[] }
        Returns: {
          bus: string[]
          email: string
          fora_da_bu: boolean
          full_name: string
          id: string
          role: string
          tipo: string
        }[]
      }
      custom_access_token_hook: { Args: { event: Json }; Returns: Json }
      deal_eh_pos_venda: { Args: { _deal_id: string }; Returns: boolean }
      deal_situacao_contrato: { Args: { p_deal_id: string }; Returns: Json }
      decisao_recompra_a010: {
        Args: { p_compra_em?: string; p_deal_id: string }
        Returns: {
          bloqueio: string
          mover_para_novo_lead: boolean
          precisa_dono: boolean
        }[]
      }
      delete_deal_cascade: { Args: { p_deal_id: string }; Returns: undefined }
      desvincular_venda_direta: {
        Args: { p_transaction_id: string }
        Returns: Json
      }
      desvincular_venda_do_participante: {
        Args: { p_transaction_id: string }
        Returns: Json
      }
      detect_ghost_appointments: { Args: { days_back?: number }; Returns: Json }
      discador_opcoes_filtro: { Args: { _bu: string }; Returns: Json }
      discador_publico: {
        Args: {
          _apenas_contar?: boolean
          _ate?: string
          _bu: string
          _de?: string
          _limite?: number
          _stage_ids?: string[]
          _tags?: string[]
          _tipo_data?: string
        }
        Returns: Json
      }
      documentos_pendentes_aceite: {
        Args: Record<PropertyKey, never>
        Returns: {
          arquivo_path: string | null
          arquivo_url: string | null
          ativo: boolean
          created_at: string
          descricao: string | null
          exige_aceite: boolean
          id: string
          publicado_por: string | null
          texto_aceite: string | null
          titulo: string
          updated_at: string
          versao: number
        }[]
        SetofOptions: {
          from: "*"
          to: "documentos_internos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      dono_esta_ativo: { Args: { p_email: string }; Returns: boolean }
      donos_das_vendas: { Args: { p_ids: string[] }; Returns: Json }
      e_produto_parceria: { Args: { p: string }; Returns: boolean }
      e_produto_war_room: { Args: { p_name: string }; Returns: boolean }
      eh_produto_parceria: { Args: { p_nome: string }; Returns: boolean }
      email_event_norm: { Args: { p_raw: string }; Returns: string }
      email_events_ingest: {
        Args: { p_items: Json; p_via?: string }
        Returns: Json
      }
      email_events_purge_payload: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      email_publico_crm_json: {
        Args: { p_criado_antes: string }
        Returns: Json
      }
      email_publico_incorporador: {
        Args: { p_dias?: number; p_dias_min?: number; p_estagios?: string[] }
        Returns: {
          deal_id: string
          email: string
          estagio: string
          nome: string
          primeiro_nome: string
          sdr_ativo: boolean
          sdr_nome: string
          sdr_tel: string
          ultimo_movimento: string
        }[]
      }
      email_publico_incorporador_json: {
        Args: { p_dias?: number; p_dias_min?: number; p_estagios?: string[] }
        Returns: Json
      }
      email_publico_incorporador_json_v2: {
        Args: {
          p_criado_antes: string
          p_dias: number
          p_dias_min: number
          p_estagios: string[]
        }
        Returns: Json
      }
      embracon_indices_class: {
        Args: { p_fonte?: string; p_mes: string }
        Returns: {
          breakdown: Json
          cotas_para_meta: number
          denominador: number
          denominador_mcf: number
          falta_para_meta: number
          fonte: string
          indice: string
          indice_valor: number
          indice_valor_mcf: number
          indice_valor_oficial: number
          janela_fim: string
          janela_inicio: string
          mes_apuracao: string
          meta: number
          numerador: number
          numerador_canceladas: number
          numerador_inadimplentes: number
          qtd_cotas: number
          tem_importacao: boolean
        }[]
      }
      equipe_agora: { Args: { p_data?: string }; Returns: Json }
      evaluate_sdr_reschedule: {
        Args: { _bu: string; _deal_id: string; _meeting_type?: string }
        Returns: Json
      }
      export_all_contacts_page: {
        Args: { p_limit: number; p_offset: number }
        Returns: {
          bu: string
          clint_id: string
          created_at: string
          custom_fields: string
          deal_created_at: string
          deal_id: string
          deal_stage_moved_at: string
          email: string
          etapa: string
          etapa_color: string
          id: string
          is_archived: boolean
          merged_at: string
          merged_into_contact_id: string
          name: string
          notes: string
          organization_name: string
          origin_id: string
          origin_name: string
          phone: string
          tags: string
          updated_at: string
        }[]
      }
      extrair_renda_mensal: { Args: { _texto: string }; Returns: number }
      find_or_create_crm_contact: {
        Args: {
          p_clint_id?: string
          p_email: string
          p_name: string
          p_origin_id: string
          p_phone: string
          p_tags?: string[]
        }
        Returns: string
      }
      generate_indicacao_parcelas: {
        Args: { p_indicacao_id: string }
        Returns: undefined
      }
      generate_patrimonio_number: {
        Args: { p_tipo: Database["public"]["Enums"]["asset_type"] }
        Returns: string
      }
      gerente_primeiro_contato: {
        Args: { _fim?: string; _inicio?: string }
        Returns: {
          clientes: number
          com_contato: number
          gerente: string
          gerente_id: string
          media_dias: number
        }[]
      }
      get_a010_orphan_emails: {
        Args: { p_limit?: number; p_origin_id: string; p_since: string }
        Returns: {
          contact_id: string
          contact_name: string
          contact_phone: string
          email: string
        }[]
      }
      get_agenda_fatos_consorcio: {
        Args: { end_date: string; start_date: string }
        Returns: {
          attendee_status: string
          closer_id: string
          closer_name: string
          deal_id: string
          fato: string
          meeting_day: string
          origin_name: string
          sdr_email: string
          sdr_name: string
        }[]
      }
      get_agenda_totais_consorcio: {
        Args: { end_date: string; start_date: string }
        Returns: {
          agendamentos: number
          contratos: number
          no_shows: number
          origin_name: string
          r1_agendada: number
          r1_realizada: number
        }[]
      }
      get_all_hubla_transactions: {
        Args: {
          p_end_date?: string
          p_limit?: number
          p_products?: string[]
          p_search?: string
          p_start_date?: string
        }
        Returns: {
          customer_email: string
          customer_name: string
          customer_phone: string
          gross_override: number
          hubla_id: string
          id: string
          installment_number: number
          linked_attendee_id: string
          net_value: number
          product_category: string
          product_name: string
          product_price: number
          reference_price: number
          sale_date: string
          sale_origin: string
          sale_status: string
          source: string
          total_installments: number
        }[]
      }
      get_bi_incorporador_weekly_rankings: {
        Args: { _month_ref?: string }
        Returns: Json
      }
      get_bi_public_consorcio: { Args: { _token: string }; Returns: Json }
      get_bi_public_incorporador: { Args: { _token: string }; Returns: Json }
      get_carrinho_r2_attendees: {
        Args: {
          p_apply_contract_cutoff?: boolean
          p_previous_cutoff?: string
          p_week_start: string
          p_window_end: string
          p_window_start: string
        }
        Returns: {
          attendee_id: string
          attendee_name: string
          attendee_phone: string
          attendee_status: string
          carrinho_status: string
          carrinho_updated_at: string
          carrinho_week_start: string
          contact_email: string
          contact_id: string
          contact_name: string
          contact_phone: string
          contract_paid_at: string
          contract_source: string
          deal_id: string
          deal_name: string
          dentro_corte: boolean
          effective_contract_date: string
          is_encaixado: boolean
          meeting_slot_id: string
          meeting_status: string
          partner_name: string
          phone_dedup_key: string
          r1_closer_id: string
          r1_closer_name: string
          r1_contract_paid_at: string
          r1_scheduled_at: string
          r2_closer_color: string
          r2_closer_id: string
          r2_closer_name: string
          r2_status_color: string
          r2_status_id: string
          r2_status_name: string
          scheduled_at: string
        }[]
      }
      get_channel_funnel_metrics: {
        Args: { bu_filter?: string; end_date: string; start_date: string }
        Returns: Json
      }
      get_closer_breakdown_metrics: {
        Args: { bu_filter?: string; end_date: string; start_date: string }
        Returns: Json
      }
      get_closer_daily_contracts: {
        Args: { p_closer_id: string; p_date: string }
        Returns: {
          attendee_id: string
          contract_paid_at: string
          deal_id: string
          lead_name: string
          product_name: string
          value: number
        }[]
      }
      get_closer_daily_meetings: {
        Args: { p_closer_id: string; p_date: string }
        Returns: {
          attendee_id: string
          deal_id: string
          lead_name: string
          scheduled_at: string
          status: string
          tags: string[]
        }[]
      }
      get_compras_do_cliente: {
        Args: { p_email: string }
        Returns: {
          bruto: number
          bu: string
          gateway: string
          id: string
          liquido: number
          parcela: number
          produto: string
          reembolsado: boolean
          sale_date: string
          status: string
          total_parcelas: number
        }[]
      }
      get_consorcio_commission_summary: {
        Args: { p_card_ids: string[] }
        Returns: {
          comissao_pendente: number
          comissao_recebida: number
          comissao_total: number
        }[]
      }
      get_contact_with_meetings: {
        Args: { p_email?: string; p_phone_suffix?: string }
        Returns: {
          contact_id: string
          contact_name: string
          deals_count: number
          meetings_count: number
        }[]
      }
      get_daily_view_incorporador:
        | {
            Args: {
              p_closer_meta_contratos?: number
              p_closer_meta_reunioes?: number
              p_date: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_closer_meta_contratos?: number
              p_closer_meta_reunioes?: number
              p_date: string
              p_extra_closer_ids?: string[]
              p_extra_sdr_ids?: string[]
              p_hidden_closer_ids?: string[]
              p_hidden_sdr_ids?: string[]
            }
            Returns: Json
          }
      get_distinct_products: {
        Args: Record<PropertyKey, never>
        Returns: {
          product_name: string
          transaction_count: number
        }[]
      }
      get_duplicate_contact_emails: {
        Args: { limit_count?: number }
        Returns: {
          contact_count: number
          email: string
        }[]
      }
      get_duplicate_contact_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          contact_id: string
        }[]
      }
      get_duplicate_contact_phones: {
        Args: { limit_count?: number }
        Returns: {
          contact_count: number
          phone_suffix: string
        }[]
      }
      get_effective_price: {
        Args: { p_product_config_id: string; p_sale_date: string }
        Returns: number
      }
      get_first_transaction_dates: {
        Args: Record<PropertyKey, never>
        Returns: {
          customer_email: string
          first_sale_date: string
          first_transaction_id: string
          product_key: string
        }[]
      }
      get_first_transaction_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
        }[]
      }
      get_funnel_r1_attendees_aligned: {
        Args: { bu_filter?: string; end_date: string; start_date: string }
        Returns: {
          deal_id: string
          is_noshow: boolean
          is_realized: boolean
          meeting_day: string
          scheduled_at: string
          sdr_email: string
        }[]
      }
      get_hubla_transactions_by_bu: {
        Args: {
          p_bu: string
          p_end_date?: string
          p_limit?: number
          p_search?: string
          p_start_date?: string
        }
        Returns: {
          customer_email: string
          customer_name: string
          customer_phone: string
          gross_override: number
          hubla_id: string
          id: string
          installment_number: number
          linked_attendee_id: string
          net_value: number
          product_category: string
          product_name: string
          product_price: number
          reference_price: number
          sale_date: string
          sale_origin: string
          sale_status: string
          source: string
          total_installments: number
        }[]
      }
      get_incorporador_transactions:
        | {
            Args: { p_limit?: number; p_search?: string }
            Returns: {
              count_in_dashboard: boolean
              customer_email: string
              customer_name: string
              customer_phone: string
              hubla_id: string
              id: string
              installment_number: number
              is_offer: boolean
              net_value: number
              product_category: string
              product_name: string
              product_price: number
              raw_data: Json
              sale_date: string
              sale_status: string
              source: string
              total_installments: number
            }[]
          }
        | {
            Args: {
              p_end_date?: string
              p_limit?: number
              p_search?: string
              p_start_date?: string
            }
            Returns: {
              count_in_dashboard: boolean
              customer_email: string
              customer_name: string
              customer_phone: string
              hubla_id: string
              id: string
              installment_number: number
              is_offer: boolean
              net_value: number
              product_category: string
              product_name: string
              product_price: number
              raw_data: Json
              sale_date: string
              sale_status: string
              source: string
              total_installments: number
            }[]
          }
        | {
            Args: {
              p_end_date?: string
              p_limit?: number
              p_products?: string[]
              p_search?: string
              p_start_date?: string
            }
            Returns: {
              count_in_dashboard: boolean
              customer_email: string
              customer_name: string
              customer_phone: string
              hubla_id: string
              id: string
              installment_number: number
              is_offer: boolean
              net_value: number
              product_category: string
              product_name: string
              product_price: number
              raw_data: Json
              sale_date: string
              sale_status: string
              source: string
              total_installments: number
            }[]
          }
        | {
            Args: {
              p_end_date?: string
              p_limit?: number
              p_products?: string[]
              p_search?: string
              p_start_date?: string
            }
            Returns: {
              count_in_dashboard: boolean
              customer_email: string
              customer_name: string
              customer_phone: string
              hubla_id: string
              id: string
              installment_number: number
              is_offer: boolean
              net_value: number
              product_category: string
              product_name: string
              product_price: number
              raw_data: Json
              sale_date: string
              sale_status: string
              source: string
              total_installments: number
            }[]
          }
      get_mcf_pay_codes_for_deal: {
        Args: { p_deal_id: string }
        Returns: {
          closer_bu: string
          closer_code: string
          closer_email: string
          fonte: string
          sdr_code: string
          sdr_email: string
        }[]
      }
      get_merge_groups: {
        Args: { p_batch_size?: number }
        Returns: {
          contact_ids: string[]
          phone_suffix: string
        }[]
      }
      get_merge_groups_strict: {
        Args: { p_batch_size?: number }
        Returns: {
          contact_ids: string[]
          phone_suffix: string
        }[]
      }
      get_next_gr_for_assignment: { Args: { p_bu?: string }; Returns: string }
      get_next_lead_owner: { Args: { p_origin_id: string }; Returns: string }
      get_novo_lead_count:
        | { Args: { target_date: string }; Returns: Json }
        | {
            Args: { target_date: string; valid_emails?: string[] }
            Returns: Json
          }
      get_outside_detection_for_deals: {
        Args: { p_deal_ids: string[] }
        Returns: {
          deal_id: string
          is_outside: boolean
          product_name: string
        }[]
      }
      get_outside_offer_backfill_pending: {
        Args: { p_since?: string }
        Returns: {
          contact_id: string
          customer_email: string
          customer_name: string
          customer_phone: string
          deal_id: string
          first_sale_date: string
          motivo: string
          offer_label: string
          origin_name: string
          owner_id: string
          stage_name: string
          tags: string[]
        }[]
      }
      get_pendentes_audit_incorporador: {
        Args: { p_end: string; p_start: string }
        Returns: Json
      }
      get_process_rule: {
        Args: { _bu: string; _role: string; _rule_key: string }
        Returns: Json
      }
      get_sdr_all_movements_v2: {
        Args: {
          end_date: string
          sdr_email_filter?: string
          start_date: string
        }
        Returns: {
          closer: string
          conta: boolean
          contact_email: string
          contact_name: string
          contact_phone: string
          current_owner: string
          data_agendamento: string
          deal_id: string
          deal_name: string
          from_stage: string
          intermediador: string
          origin_name: string
          probability: number
          status_atual: string
          tipo: string
          total_movimentacoes: number
        }[]
      }
      get_sdr_call_daily_summary: {
        Args: { p_end: string; p_sdr_user_id: string; p_start: string }
        Returns: {
          attempts: number
          day: string
          effective: number
          qualified: number
          total_seconds: number
        }[]
      }
      get_sdr_cockpit_count: { Args: { p_owner_id: string }; Returns: number }
      get_sdr_cockpit_queue: {
        Args: { p_limit?: number; p_offset?: number; p_owner_id: string }
        Returns: {
          activity_count: number
          call_attempts: number
          contact_name: string
          contact_phone: string
          deal_id: string
          last_contact_at: string
          next_action_date: string
          next_action_type: string
          priority_score: number
          stage_moved_at: string
          stage_name: string
          urgency: string
        }[]
      }
      get_sdr_daily_bookings: {
        Args: { p_date: string; p_sdr_email: string }
        Returns: {
          attendee_id: string
          closer_name: string
          deal_id: string
          lead_name: string
          lead_phone: string
          scheduled_at: string
          status: string
          tags: string[]
        }[]
      }
      get_sdr_meetings_from_agenda:
        | {
            Args: {
              bu_filter?: string
              end_date: string
              sdr_email_filter?: string
              start_date: string
            }
            Returns: {
              attendee_id: string
              attendee_status: string
              booked_at: string
              closer: string
              conta_no_show: boolean
              contact_email: string
              contact_name: string
              contact_phone: string
              data_agendamento: string
              deal_id: string
              deal_name: string
              intermediador: string
              meeting_slot_id: string
              ordem_no_show: number
              origin_name: string
              probability: number
              scheduled_at: string
              sdr_email: string
              status_atual: string
              tipo: string
              total_no_shows_deal: number
            }[]
          }
        | {
            Args: {
              bu_filter?: string
              end_date: string
              include_cancelled?: boolean
              sdr_email_filter?: string
              start_date: string
            }
            Returns: {
              attendee_id: string
              attendee_status: string
              booked_at: string
              closer: string
              conta_no_show: boolean
              contact_email: string
              contact_name: string
              contact_phone: string
              contract_paid_at: string
              data_agendamento: string
              deal_id: string
              deal_name: string
              intermediador: string
              meeting_slot_id: string
              ordem_no_show: number
              origin_name: string
              probability: number
              scheduled_at: string
              sdr_email: string
              status_atual: string
              tipo: string
              total_no_shows_deal: number
            }[]
          }
      get_sdr_meetings_from_agenda_aligned: {
        Args: {
          bu_filter?: string
          end_date: string
          include_cancelled?: boolean
          sdr_email_filter?: string
          start_date: string
        }
        Returns: {
          attendee_id: string
          attendee_status: string
          booked_at: string
          closer: string
          conta_kpi: boolean
          conta_no_show: boolean
          contact_email: string
          contact_name: string
          contact_phone: string
          data_agendamento: string
          deal_id: string
          deal_name: string
          intermediador: string
          meeting_slot_id: string
          ordem_no_show: number
          origin_name: string
          probability: number
          scheduled_at: string
          sdr_email: string
          status_atual: string
          tipo: string
          total_no_shows_deal: number
        }[]
      }
      get_sdr_meetings_v2: {
        Args: {
          end_date: string
          sdr_email_filter?: string
          start_date: string
        }
        Returns: Json
      }
      get_sdr_metrics_from_agenda: {
        Args: {
          bu_filter?: string
          end_date: string
          sdr_email_filter?: string
          segment_filter?: string
          start_date: string
        }
        Returns: Json
      }
      get_sdr_metrics_from_agenda_consorcio: {
        Args: {
          end_date: string
          sdr_email_filter?: string
          start_date: string
        }
        Returns: Json
      }
      get_sdr_metrics_v2: {
        Args: {
          end_date: string
          sdr_email_filter?: string
          start_date: string
        }
        Returns: Json
      }
      get_sdr_metrics_v3: {
        Args: {
          end_date: string
          sdr_email_filter?: string
          start_date: string
        }
        Returns: {
          ganho: number
          lq: number
          no_show: number
          novo_lead: number
          perdido: number
          r1_agendada: number
          r1_realizada: number
          sdr_email: string
          total_agendamentos: number
        }[]
      }
      get_sdr_pendentes_drilldown: {
        Args: {
          bu_filter?: string
          end_date: string
          sdr_email_filter?: string
          start_date: string
        }
        Returns: {
          out_attendee_id: string
          out_attendee_status: string
          out_closer: string
          out_contact_email: string
          out_contact_name: string
          out_contact_phone: string
          out_deal_id: string
          out_deal_name: string
          out_intermediador: string
          out_meeting_slot_id: string
          out_origin_name: string
          out_pendente_reason: string
          out_scheduled_at: string
          out_sdr_email: string
          out_status_atual: string
        }[]
      }
      get_sdrs_for_squad_in_period: {
        Args: { p_end: string; p_squad: string; p_start: string }
        Returns: {
          current_squad: string
          email: string
          is_currently_in_squad: boolean
          name: string
          sdr_id: string
          was_in_squad_during_period: boolean
        }[]
      }
      get_team_dashboard_public: { Args: { _token: string }; Returns: Json }
      get_totais_por_cliente: {
        Args: { p_emails: string[] }
        Returns: {
          cliente_email: string
          primeira_compra: string
          produtos: string[]
          qtd_pagamentos: number
          qtd_produtos: number
          tem_reembolso: boolean
          total_liquido_pago: number
          ultima_compra: string
        }[]
      }
      get_tv_consorcio_public: { Args: { _token: string }; Returns: Json }
      get_tv_funnel_metrics: { Args: { target_date: string }; Returns: Json }
      get_tv_incorporador_public: { Args: { _token: string }; Returns: Json }
      get_tv_sdr_metrics: { Args: { target_date: string }; Returns: Json }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_vendas_diretas_do_participante: {
        Args: { p_attendee_id: string }
        Returns: {
          bruto: number
          comprador_email: string
          comprador_nome: string
          gateway: string
          id: string
          liquido: number
          metodo: string
          produto: string
          sale_date: string
          vinculada_em: string
          vinculada_por: string
        }[]
      }
      get_vendas_diretas_sem_vinculo: {
        Args: { p_attendee_id: string; p_busca?: string; p_limit?: number }
        Returns: {
          bruto: number
          comprador_email: string
          comprador_nome: string
          comprador_telefone: string
          gateway: string
          id: string
          liquido: number
          produto: string
          sale_date: string
          score: number
        }[]
      }
      get_vendas_do_participante: {
        Args: { p_attendee_id: string }
        Returns: {
          bruto: number
          comprador_email: string
          comprador_nome: string
          gateway: string
          id: string
          liquido: number
          metodo: string
          produto: string
          sale_date: string
          vinculada_em: string
          vinculada_por: string
        }[]
      }
      get_vendas_sem_vinculo: {
        Args: { p_attendee_id: string; p_busca?: string; p_limit?: number }
        Returns: {
          bruto: number
          comprador_cpf: string
          comprador_email: string
          comprador_nome: string
          comprador_telefone: string
          eh_parceria: boolean
          gateway: string
          id: string
          liquido: number
          match_cpf: boolean
          match_email: boolean
          match_nome: boolean
          match_telefone: boolean
          parcela: number
          produto: string
          sale_date: string
          score: number
          total_parcelas: number
        }[]
      }
      gov_assinatura_decidir_servico: {
        Args: {
          p_comentario: string
          p_decisao: string
          p_etapa: string
          p_ip: string
          p_metodo: string
          p_ua: string
          p_uid: string
        }
        Returns: Json
      }
      gov_assinatura_trilha: {
        Args: { p_id: string; p_tipo: string }
        Returns: Json
      }
      gov_cadeia_hierarquica: {
        Args: { _employee_id: string }
        Returns: {
          employee_id: string
          nivel: number
          nome: string
        }[]
      }
      gov_cargo_salvar: {
        Args: {
          p_departamento_id: string
          p_descricao: string
          p_faixa_max: number
          p_faixa_min: number
          p_id: string
          p_nivel: number
          p_nome: string
          p_reporta_a: string
        }
        Returns: string
      }
      gov_desligamento_contexto: {
        Args: { p_employee?: string; p_tipo?: string }
        Returns: Json
      }
      gov_desligamento_detalhe: { Args: { p_id: string }; Returns: Json }
      gov_desligamento_proprio: {
        Args: { p_employee: string }
        Returns: boolean
      }
      gov_desligamento_salvar: {
        Args: { p_dados: Json }
        Returns: {
          created_at: string
          data_prevista: string | null
          departamento_id: string | null
          descricao: string
          employee_id: string
          enviado_em: string | null
          evidencias: string[]
          extras: string[]
          feedbacks_construtivos: string[]
          id: string
          justificativa: string
          justificativa_reforcada: string
          motivo: string
          remocoes: NonNullable<Json>
          sem_evidencia_recente: boolean
          signatarios: NonNullable<Json>
          solicitante_employee_id: string | null
          solicitante_user_id: string
          status: string
          tipo: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "gov_desligamentos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      gov_desligamento_validar_remocao: {
        Args: { p_chave: string; p_id: string }
        Returns: undefined
      }
      gov_dossie_anexo_permitido: {
        Args: { p_escrita?: boolean; p_nome: string }
        Returns: boolean
      }
      gov_dossie_gestor: { Args: { p_employee: string }; Returns: boolean }
      gov_estrutura_em: { Args: { p_data?: string }; Returns: Json }
      gov_estrutura_mover: {
        Args: { p_id: string; p_novo_pai: string; p_tipo: string }
        Returns: undefined
      }
      gov_is_rh_admin: { Args: { _uid: string }; Returns: boolean }
      gov_meu_employee: { Args: Record<PropertyKey, never>; Returns: string }
      gov_minhas_aprovacoes: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_ocupante_cargo: { Args: { _cargo_id: string }; Returns: string }
      gov_requisicao_opcoes: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_responsavel_setor: {
        Args: { _departamento_id: string }
        Returns: string
      }
      gov_setor_do_colaborador: {
        Args: { _employee_id: string }
        Returns: string
      }
      gov_setor_salvar: {
        Args: {
          p_id: string
          p_nome: string
          p_parent_id: string
          p_responsavel: string
        }
        Returns: string
      }
      gov_superior_imediato: { Args: { _employee_id: string }; Returns: string }
      gov_vinculo_atribuir: {
        Args: {
          p_cargo_id: string
          p_data_inicio: string
          p_employee_id: string
          p_interino?: boolean
          p_observacao?: string
        }
        Returns: string
      }
      gov_vinculo_encerrar: {
        Args: { p_data_fim: string; p_vinculo_id: string }
        Returns: undefined
      }
      gravar_snapshot_relatorio_diario: {
        Args: { p_data: string }
        Returns: number
      }
      harvey_buscar_contatos: {
        Args: { _q: string }
        Returns: {
          cpf: string
          created_at: string
          email: string
          id: string
          name: string
          phone: string
        }[]
      }
      harvey_credito_receber: {
        Args: { _assinatura_ok?: boolean; _item: Json; _tipo: string }
        Returns: Json
      }
      harvey_credito_reprocessar: { Args: { _id?: string }; Returns: Json }
      harvey_pendencia_candidatos: { Args: { _id: string }; Returns: Json }
      harvey_pendencia_criar_contato: { Args: { _id: string }; Returns: Json }
      harvey_pendencia_ignorar: {
        Args: { _id: string; _motivo: string }
        Returns: undefined
      }
      harvey_pendencia_vincular: {
        Args: { _contact_id: string; _id: string }
        Returns: Json
      }
      has_agenda_capability: {
        Args: { _capability: string; _user_id: string }
        Returns: boolean
      }
      has_approved_reschedule_request: {
        Args: { _deal_id: string }
        Returns: boolean
      }
      has_mcf_atendimento_access: {
        Args: { _user_id: string }
        Returns: boolean
      }
      has_recent_r1: {
        Args: { _days: number; _deal_id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      ig_auto_desligar: { Args: Record<PropertyKey, never>; Returns: undefined }
      ig_auto_frear: { Args: { p_motivo: string }; Returns: undefined }
      ig_auto_ligar: { Args: Record<PropertyKey, never>; Returns: undefined }
      ig_auto_optin: {
        Args: { p_disparo_id: string; p_ig_user_id: string; p_igsid: string }
        Returns: {
          out_motivo: string
          out_ok: boolean
        }[]
      }
      ig_auto_optin_por_mensagem: {
        Args: { p_ig_user_id: string; p_igsid: string; p_mid?: string }
        Returns: {
          out_id: string
        }[]
      }
      ig_auto_optout: {
        Args: { p_ig_user_id: string; p_igsid: string }
        Returns: undefined
      }
      ig_auto_pode: { Args: { p_user: string }; Returns: boolean }
      ig_auto_registrar_chamada: {
        Args: { p_ig_user_id: string }
        Returns: undefined
      }
      ig_auto_reservar: {
        Args: {
          p_autor_id: string
          p_autor_username: string
          p_comentado_em: string
          p_comment_id: string
          p_ig_user_id: string
          p_media_id: string
          p_regra_id: string
          p_texto: string
        }
        Returns: {
          out_id: string
          out_motivo: string
          out_resultado: string
        }[]
      }
      ig_auto_retomar: {
        Args: { p_ig_user_id: string; p_limite: number }
        Returns: {
          out_id: string
        }[]
      }
      ig_auto_retomar_dm2: {
        Args: { p_limite: number }
        Returns: {
          out_id: string
        }[]
      }
      ig_fila_antigas: {
        Args: {
          p_corte: string
          p_dias_retencao: number
          p_ig_user_id: string
          p_limite: number
          p_max_falhas: number
        }
        Returns: {
          media_id: string
          metricas_em: string
          metricas_erro_em: string
          metricas_falhas: number
          produto: string
          publicado_em: string
        }[]
      }
      ig_pode: { Args: { p_user: string }; Returns: boolean }
      investigacao_lead: {
        Args: { p_bu?: string; p_termo: string }
        Returns: Json
      }
      investigacao_reunioes: {
        Args: { p_bu?: string; p_from: string; p_to: string }
        Returns: Json
      }
      is_bu_manager: { Args: { _user_id: string }; Returns: boolean }
      is_closer_do_usuario: { Args: { _closer_id: string }; Returns: boolean }
      is_fechamento_leader: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_month_locked: { Args: { _ano_mes: string }; Returns: boolean }
      is_my_closer: { Args: { _closer_id: string }; Returns: boolean }
      is_my_employee_folder: { Args: { _folder: string }; Returns: boolean }
      is_own_closer: { Args: { _closer_id: string }; Returns: boolean }
      is_own_sdr: { Args: { _sdr_id: string }; Returns: boolean }
      is_r1_force_approver: { Args: { _uid: string }; Returns: boolean }
      jornada_calcular: { Args: { p_deal_id: string }; Returns: Json }
      jornada_compra_cpf: {
        Args: { p_cpf: string }
        Returns: {
          comprador_nome: string
          data_compra: string
        }[]
      }
      jornada_cpf_candidatos: {
        Args: Record<PropertyKey, never>
        Returns: {
          comprador_nome: string
          contato_id: string
          contato_nome: string
          cpf: string
          deal_id: string
          metodo: string
        }[]
      }
      jornada_definir_etapa: {
        Args: { p_deal_id: string; p_etapa_id: string; p_observacao?: string }
        Returns: undefined
      }
      jornada_etapa_alvo: {
        Args: {
          p_atual: string
          p_cf: Json
          p_deal: string
          p_owner: string
          p_stage: string
        }
        Returns: string
      }
      jornada_resolver_cpf: {
        Args: { p_cpf: string }
        Returns: {
          deal_id: string
        }[]
      }
      kanban_busca_outras_pipelines: {
        Args: {
          p_excluir_origin_ids: string[]
          p_filtros?: Json
          p_limit?: number
        }
        Returns: Json
      }
      kanban_canais_entrada: {
        Args: { p_filtros?: Json; p_origin_ids: string[] }
        Returns: {
          codigo: string
          cor: string
          ordem: number
          rotulo: string
          total: number
        }[]
      }
      kanban_canal_de: {
        Args: { p_a010: boolean; p_custom: Json; p_tags: string[] }
        Returns: string
      }
      kanban_canal_entrada: {
        Args: { p_custom: Json; p_data_source: string; p_tags: string[] }
        Returns: string
      }
      kanban_contagem: {
        Args: {
          p_colunas_ids: string[]
          p_colunas_nomes: string[]
          p_filtros: Json
          p_origin_ids: string[]
        }
        Returns: {
          stage_id: string
          total: number
        }[]
      }
      kanban_donos: {
        Args: { p_filtros?: Json; p_origin_ids: string[] }
        Returns: {
          owner_id: string
          owner_profile_id: string
        }[]
      }
      kanban_eh_sem_interesse: { Args: { p: string }; Returns: boolean }
      kanban_filtrados: {
        Args: {
          p_colunas_ids?: string[]
          p_com_metricas?: boolean
          p_filtros?: Json
          p_origin_ids: string[]
          p_stage_id?: string
          p_stage_name?: string
        }
        Returns: {
          atividades: number
          canal: string
          criado_em: string
          id: string
          is_outside: boolean
          ligacoes: number
          ordem_etapa: string
          stage_id: string
          stage_name: string
          ultima_tentativa: string
        }[]
      }
      kanban_lista: {
        Args: {
          p_colunas_ids?: string[]
          p_filtros: Json
          p_limit?: number
          p_offset?: number
          p_ordem?: string
          p_origin_ids: string[]
          p_stage_id?: string
          p_stage_name?: string
        }
        Returns: Json[]
      }
      kanban_norm_tag: { Args: { p: string }; Returns: string }
      kanban_ordem_sql: { Args: { p_ordem: string }; Returns: string }
      kanban_pagina: {
        Args: {
          p_colunas_ids: string[]
          p_filtros: Json
          p_limit?: number
          p_offset?: number
          p_ordem?: string
          p_origin_ids: string[]
          p_stage_id: string
          p_stage_name: string
        }
        Returns: Json[]
      }
      kanban_produtos: {
        Args: { p_filtros?: Json; p_origin_ids: string[] }
        Returns: {
          produto: string
        }[]
      }
      kanban_resumo_deal: {
        Args: { p_deal_id: string; p_stage_id: string }
        Returns: Json
      }
      kanban_resumo_lote: {
        Args: { p_ids: string[] }
        Returns: {
          deal_id: string
          resumo: Json
        }[]
      }
      kanban_rotulo_produto: { Args: { p: string }; Returns: string }
      kanban_status_etapa: { Args: { p: string }; Returns: string }
      kb_buscar: {
        Args: { _escopos?: string[]; _limite?: number; _query: string }
        Returns: {
          contem_numeros: boolean
          conteudo: string
          escopo: string
          path: string
          rank: number
          secao: string
          titulo: string
          via: string
        }[]
      }
      lembrar_proximas_acoes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      leopoldo_outside_aplicar: { Args: { p_tx: string }; Returns: Json }
      link_contacts_to_origins_via_deals: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      list_transferable_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          squad: string[]
        }[]
      }
      listar_agendadores_disponiveis: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          id: string
        }[]
      }
      lock_month: {
        Args: { _ano_mes: string; _reason: string }
        Returns: undefined
      }
      log_card_event: {
        Args: {
          _after?: Json
          _before?: Json
          _boleto_id?: string
          _card_id: string
          _category: Database["public"]["Enums"]["card_activity_category"]
          _description: string
          _document_id?: string
          _event: Database["public"]["Enums"]["card_activity_event"]
          _installment_id?: string
          _metadata?: Json
          _subscription_id?: string
        }
        Returns: string
      }
      map_area_to_bu: { Args: { p_area: string }; Returns: string }
      marcar_reembolso_contrato: {
        Args: {
          p_deal_id: string
          p_dry_run?: boolean
          p_fonte?: string
          p_refunded_at?: string
          p_transaction_id?: string
        }
        Returns: Json
      }
      mcf_code_from_closer: { Args: { p_name: string }; Returns: string }
      mcf_code_from_sdr: { Args: { p_name: string }; Returns: string }
      meetgeek_checar_fila: { Args: Record<PropertyKey, never>; Returns: Json }
      meetgeek_destravar_presos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      meetgeek_parear_gravacao: {
        Args: { _recording_id: string }
        Returns: Json
      }
      meetgeek_purgar_transcricoes: { Args: { _dias?: number }; Returns: Json }
      meetgeek_reivindicar_analise: {
        Args: { _lote?: number }
        Returns: {
          analysis_attempts: number
          closer_id: string
          icp_segment: string
          id: string
          meeting_slot_id: string
          meeting_type: string
        }[]
      }
      meetgeek_reivindicar_ingest: {
        Args: { _lote?: number }
        Returns: {
          id: string
          ingest_attempts: number
          meetgeek_meeting_id: string
        }[]
      }
      merge_duplicate_contacts: {
        Args: { keep_id: string; remove_id: string }
        Returns: undefined
      }
      meta_ads_backfill_tick: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      meta_agendamento_efetiva: {
        Args: { p_ano_mes: string; p_sdr_id: string }
        Returns: {
          fonte: string
          meta_diaria: number
        }[]
      }
      meta_capi_cfg: { Args: { p_key: string }; Returns: string }
      meta_capi_claim: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          contact_id: string | null
          created_at: string
          currency: string | null
          custom_data: NonNullable<Json>
          deal_id: string
          event_id: string
          event_name: string
          event_time: string
          fbtrace_id: string | null
          id: number
          last_error: string | null
          locked_at: string | null
          next_retry_at: string
          response: Json | null
          sent_at: string | null
          source_id: string | null
          source_table: string | null
          status: string
          test_mode: boolean
          value: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "meta_capi_events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      meta_capi_cron_auth: { Args: { p_secret: string }; Returns: boolean }
      meta_capi_enqueue: {
        Args: {
          p_custom: Json
          p_deal_id: string
          p_event_id: string
          p_event_name: string
          p_event_time: string
          p_source_id: string
          p_source_table: string
          p_value: number
        }
        Returns: undefined
      }
      meta_capi_mark: {
        Args: {
          p_error: string
          p_fbtrace: string
          p_id: number
          p_next_retry: string
          p_response: Json
          p_status: string
        }
        Returns: undefined
      }
      meta_capi_optout_add: {
        Args: { p_contact: string; p_motivo?: string; p_origem?: string }
        Returns: undefined
      }
      meta_capi_purge: { Args: Record<PropertyKey, never>; Returns: Json }
      meta_capi_user_data: {
        Args: { p_deal_ids: string[] }
        Returns: {
          city: string
          client_ip: string
          client_ua: string
          contact_root: string
          deal_id: string
          email: string
          fbclid: string
          fbclid_at: string
          fbp: string
          first_name: string
          last_name: string
          phone: string
        }[]
      }
      meta_wa_avancou_funil: { Args: { p_phone_key: string }; Returns: boolean }
      meta_wa_cron_ok: { Args: { p_segredo: string }; Returns: boolean }
      meta_wa_em_cooldown: {
        Args: {
          p_dias: number
          p_ignorar_disparo?: string
          p_phone_key: string
        }
        Returns: boolean
      }
      meta_wa_frear: { Args: { p_motivo: string }; Returns: undefined }
      meta_wa_mascara: { Args: { _tel: string }; Returns: string }
      meta_wa_pessoas_24h: { Args: Record<PropertyKey, never>; Returns: number }
      meta_wa_publico_incorporador: {
        Args: { p_dias?: number; p_dias_min?: number; p_estagios?: string[] }
        Returns: {
          contact_id: string
          deal_id: string
          estagio: string
          nome: string
          phone_key: string
          primeiro_nome: string
          telefone_e164: string
          ultimo_movimento: string
        }[]
      }
      meta_wa_worker_lock: {
        Args: { p_run: string; p_ttl_s?: number }
        Returns: boolean
      }
      meta_wa_worker_unlock: { Args: { p_run: string }; Returns: undefined }
      metas_agendamento_mes: {
        Args: { p_ano_mes: string; p_squad?: string }
        Returns: {
          atualizado_em: string
          cargo: string
          definida_no_mes: boolean
          dias_uteis: number
          email: string
          employee_id: string
          fonte: string
          meta_diaria: number
          meta_mes: number
          nome: string
          pode_editar: boolean
          sdr_id: string
          squad: string
        }[]
      }
      metas_agendamento_por_sdr: {
        Args: { p_ano_mes: string; p_sdr_ids: string[] }
        Returns: {
          dias_uteis: number
          fonte: string
          meta_diaria: number
          sdr_id: string
        }[]
      }
      mkt_atribuicao_refresh_se_mudou: {
        Args: { p_forcar?: boolean }
        Returns: string
      }
      mkt_automacao_pode: { Args: Record<PropertyKey, never>; Returns: boolean }
      mkt_automacao_templates_meta: {
        Args: Record<PropertyKey, never>
        Returns: {
          categoria: string
          meta_language: string
          meta_template_name: string
          motivo_rejeicao: string
          qualidade: string
          sincronizado_em: string
          status: string
          template_id: string
          variaveis: number
        }[]
      }
      mkt_can_view: { Args: { _uid: string }; Returns: boolean }
      mkt_canais_periodo: {
        Args: { p_from: string; p_to: string }
        Returns: {
          canal: string
          contratos: number
          entradas: number
          origem: string
          parcerias: number
          r1_realizadas: number
        }[]
      }
      mkt_channel: {
        Args: { p_ad_id: string; p_origem: string; p_source: string }
        Returns: string
      }
      mkt_email_can_send: { Args: Record<PropertyKey, never>; Returns: boolean }
      mkt_email_can_view: { Args: Record<PropertyKey, never>; Returns: boolean }
      mkt_email_conteudo: {
        Args: { p_mk: string }
        Returns: {
          assunto: string
          destinatario: string
          enviado_em: string
          html: string
          remetente: string
        }[]
      }
      mkt_email_destinatarios: {
        Args: {
          p_busca?: string
          p_chave: string
          p_from: string
          p_limit?: number
          p_offset?: number
          p_to: string
        }
        Returns: {
          aberto: boolean
          bloqueado: boolean
          clicado: boolean
          contact_id: string
          deal_id: string
          descadastro: boolean
          email: string
          entregue: boolean
          enviado_em: string
          hard_bounce: boolean
          lead_nome: string
          mk: string
          soft_bounce: boolean
          spam: boolean
          tem_conteudo: boolean
          total: number
          ultimo_evento: string
        }[]
      }
      mkt_email_estagios: {
        Args: Record<PropertyKey, never>
        Returns: {
          estagio: string
          ordem: number
        }[]
      }
      mkt_email_grupo: {
        Args: { p_campaign_id: string; p_message_id: string; p_nome: string }
        Returns: {
          chave: string
          nome: string
        }[]
      }
      mkt_email_por_envio: {
        Args: { p_from: string; p_to: string }
        Returns: {
          aberturas: number
          chave: string
          cliques: number
          descadastros: number
          entregues: number
          envios: number
          hard_bounce: number
          nome: string
          origem: string
          pct_abertura: number
          pct_clique: number
          pct_hard_bounce: number
          pct_spam: number
          primeiro_evento: string
          spam: number
          ultimo_evento: string
        }[]
      }
      mkt_email_publico_resumo: {
        Args: { p_dias?: number; p_dias_min?: number; p_estagios?: string[] }
        Returns: Json
      }
      mkt_email_resumo: {
        Args: Record<PropertyKey, never>
        Returns: {
          eventos_24h: number
          suprimidos_descadastro: number
          suprimidos_hard_bounce: number
          suprimidos_invalido: number
          suprimidos_spam: number
          suprimidos_total: number
          ultimo_evento: string
          ultimo_recebido: string
        }[]
      }
      mkt_email_saude: {
        Args: { p_from: string; p_grao?: string; p_to: string }
        Returns: {
          aberturas: number
          alerta_bounce: boolean
          alerta_spam: boolean
          cliques: number
          descadastros: number
          entregues: number
          envios: number
          hard_bounce: number
          origem: string
          pct_abertura: number
          pct_clique: number
          pct_descadastro: number
          pct_entrega: number
          pct_hard_bounce: number
          pct_spam: number
          periodo: string
          soft_bounce: number
          spam: number
        }[]
      }
      mkt_fator_investimento: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mkt_funil_anuncios: {
        Args: { p_bu?: string; p_from: string; p_nivel?: string; p_to: string }
        Returns: {
          campanha: string
          checkout_iniciado: number
          cliques_link: number
          compras_pixel: number
          conjunto: string
          conta: string
          contratos: number
          cpc: number
          cpm: number
          ctr: number
          custo_contrato: number
          custo_entrada: number
          custo_parceria: number
          custo_r1_realizada: number
          entradas: number
          impressoes: number
          investimento: number
          leads: number
          liq_parceria: number
          liq_total: number
          lpv: number
          nivel_id: string
          nome: string
          parcerias: number
          r1_agendadas: number
          r1_realizadas: number
          r2_realizadas: number
          roas_liquido: number
          status: string
          taxa_lpv_checkout: number
          thruplays: number
          thumbnail_url: string
          video_3s: number
        }[]
      }
      mkt_funil_contratos: {
        Args: {
          p_data?: string
          p_from: string
          p_grao?: string
          p_origem?: string
          p_to: string
        }
        Returns: {
          brutos: number
          liquidos: number
          periodo: string
          produto: string
          reembolsados: number
        }[]
      }
      mkt_funil_criativos: {
        Args: {
          p_data?: string
          p_from: string
          p_nivel?: string
          p_to: string
          p_toque?: string
        }
        Returns: {
          campanha: string
          checkout_iniciado: number
          cliques_link: number
          compras_pixel: number
          conjunto: string
          conta: string
          contratos: number
          cpc: number
          cpm: number
          ctr: number
          custo_contrato: number
          custo_entrada: number
          custo_parceria: number
          custo_r1_realizada: number
          entradas: number
          impressoes: number
          investimento: number
          leads: number
          liq_parceria: number
          liq_total: number
          lpv: number
          nivel_id: string
          nome: string
          parcerias: number
          r1_agendadas: number
          r1_realizadas: number
          r2_realizadas: number
          roas_liquido: number
          status: string
          taxa_lpv_checkout: number
          thruplays: number
          thumbnail_url: string
          video_3s: number
        }[]
      }
      mkt_funil_criativos_leads: {
        Args: {
          p_data: string
          p_etapa: string
          p_from: string
          p_nivel: string
          p_nivel_id: string
          p_origem: string
          p_to: string
          p_toque: string
        }
        Returns: {
          anuncio: string
          canal: string
          closer_r1: string
          closer_r2: string
          compras: Json
          email: string
          entrou_crm_em: string
          etapa_em: string
          liquido_periodo: number
          nome: string
          origem_crm: string
          origem_detalhe: string
          person: string
          primeiro_toque_em: string
          r1_em: string
          r2_em: string
          sdr: string
          telefone: string
          vendedor: string
        }[]
      }
      mkt_funil_criativos_v2: {
        Args: {
          p_data?: string
          p_from: string
          p_nivel?: string
          p_to: string
          p_toque?: string
        }
        Returns: {
          ad_preview: string
          campanha: string
          checkout_iniciado: number
          cliques_link: number
          compras_pixel: number
          conjunto: string
          conta: string
          contratos: number
          cpc: number
          cpm: number
          ctr: number
          custo_contrato: number
          custo_entrada: number
          custo_parceria: number
          custo_r1_realizada: number
          entradas: number
          impressoes: number
          investimento: number
          leads: number
          liq_parceria: number
          liq_total: number
          lpv: number
          nivel_id: string
          nome: string
          parcerias: number
          r1_agendadas: number
          r1_realizadas: number
          r2_realizadas: number
          roas_liquido: number
          status: string
          taxa_lpv_checkout: number
          thruplays: number
          thumbnail_url: string
          tipo_criativo: string
          video_3s: number
        }[]
      }
      mkt_funil_criativos_v3: {
        Args: {
          p_data?: string
          p_from: string
          p_nivel?: string
          p_origem?: string
          p_to: string
          p_toque?: string
        }
        Returns: {
          ad_preview: string
          campanha: string
          checkout_iniciado: number
          cliques_link: number
          compras_pixel: number
          conjunto: string
          conta: string
          contratos: number
          cpc: number
          cpm: number
          ctr: number
          custo_contrato: number
          custo_entrada: number
          custo_parceria: number
          custo_r1_realizada: number
          entradas: number
          impressoes: number
          investimento: number
          leads: number
          liq_parceria: number
          liq_total: number
          lpv: number
          nivel_id: string
          nome: string
          parcerias: number
          r1_agendadas: number
          r1_realizadas: number
          r2_realizadas: number
          roas_liquido: number
          status: string
          taxa_lpv_checkout: number
          thruplays: number
          thumbnail_url: string
          tipo_criativo: string
          video_3s: number
        }[]
      }
      mkt_funil_periodo: {
        Args: {
          p_data?: string
          p_from: string
          p_grao?: string
          p_to: string
          p_toque?: string
        }
        Returns: {
          checkout_iniciado: number
          cliques_link: number
          compras_pixel: number
          contratos: number
          entradas: number
          impressoes: number
          investimento: number
          investimento_awareness: number
          leads: number
          liq_contrato: number
          liq_entrada: number
          liq_parceria: number
          liq_total: number
          lpv: number
          parcerias: number
          periodo: string
          r1_agendadas: number
          r1_realizadas: number
          r2_realizadas: number
        }[]
      }
      mkt_funil_safras: {
        Args: { p_bu?: string; p_from: string; p_grao?: string; p_to: string }
        Returns: {
          checkout_iniciado: number
          cliques_link: number
          compras_pixel: number
          contratos: number
          entradas: number
          impressoes: number
          investimento: number
          investimento_awareness: number
          leads: number
          liq_contrato: number
          liq_entrada: number
          liq_parceria: number
          liq_total: number
          lpv: number
          parcerias: number
          periodo: string
          r1_agendadas: number
          r1_realizadas: number
          r2_realizadas: number
        }[]
      }
      mkt_funil_v3: {
        Args: {
          p_data?: string
          p_from: string
          p_grao?: string
          p_origem?: string
          p_to: string
          p_toque?: string
        }
        Returns: {
          checkout_iniciado: number
          cliques_link: number
          compras_pixel: number
          contratos: number
          entradas: number
          entradas_a010: number
          entradas_anamnese: number
          entradas_outras: number
          impressoes: number
          investimento: number
          investimento_awareness: number
          leads: number
          liq_contrato: number
          liq_entrada: number
          liq_parceria: number
          liq_total: number
          lpv: number
          parcerias: number
          periodo: string
          r1_agendadas: number
          r1_realizadas: number
          r2_realizadas: number
        }[]
      }
      mkt_gasto_editar: {
        Args: {
          p_categoria: string
          p_data: string
          p_descricao: string
          p_forma_pagamento: string
          p_fornecedor: string
          p_id: string
          p_valor: number
        }
        Returns: undefined
      }
      mkt_gasto_excluir: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      mkt_gasto_lancar: {
        Args: {
          p_categoria: string
          p_comprovante_nome: string
          p_comprovante_path: string
          p_data: string
          p_descricao: string
          p_forma_pagamento: string
          p_fornecedor: string
          p_valor: number
        }
        Returns: string
      }
      mkt_gastos_lider: { Args: { p_user: string }; Returns: boolean }
      mkt_gastos_meta_periodo: {
        Args: { p_from: string; p_to: string }
        Returns: {
          bu: string
          gasto: number
          gasto_com_imposto: number
          tipo: string
          ultimo_dia: string
        }[]
      }
      mkt_gastos_pode: { Args: { p_user: string }; Returns: boolean }
      mkt_gastos_valida: {
        Args: {
          p_categoria: string
          p_data: string
          p_descricao: string
          p_forma_pagamento: string
          p_fornecedor: string
          p_valor: number
        }
        Returns: undefined
      }
      mkt_impressao_fontes: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      mkt_meta_id: { Args: { p: string }; Returns: string }
      mkt_norm_phone: { Args: { p: string }; Returns: string }
      mkt_periodo: { Args: { p_d: string; p_grao: string }; Returns: string }
      mkt_phone_key: { Args: { p: string }; Returns: string }
      mkt_rotulo_origem: { Args: { p: string }; Returns: string }
      mkt_touch_from_sale: {
        Args: {
          r: Omit<
            Database["public"]["Tables"]["hubla_transactions"]["Row"],
            Database["public"]["Tables"]["hubla_transactions"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      mkt_touch_from_webhook: {
        Args: { p_created: string; p_data: Json; p_id: string; p_type: string }
        Returns: undefined
      }
      mkt_url_param: { Args: { p_key: string; p_url: string }; Returns: string }
      mkt_wa_allowlist_salvar: {
        Args: { p_telefones: string[] }
        Returns: Json
      }
      mkt_wa_config_salvar: {
        Args: {
          p_cooldown_dias: number
          p_envio_ativo: boolean
          p_ritmo_por_minuto: number
          p_so_allowlist: boolean
          p_teto_diario: number
        }
        Returns: Json
      }
      mkt_wa_disparo_acao: {
        Args: { p_acao: string; p_agendar_para?: string; p_id: string }
        Returns: Json
      }
      mkt_wa_disparos: { Args: { p_from: string; p_to: string }; Returns: Json }
      mkt_wa_envios: {
        Args: {
          p_busca?: string
          p_disparo?: string
          p_from: string
          p_limit?: number
          p_offset?: number
          p_origem?: string
          p_status?: string
          p_to: string
        }
        Returns: Json
      }
      mkt_wa_estado: { Args: Record<PropertyKey, never>; Returns: Json }
      mkt_wa_preco_salvar: {
        Args: {
          p_categoria: string
          p_valor_brl: number
          p_vigente_desde: string
        }
        Returns: undefined
      }
      mkt_wa_publico_resumo: {
        Args: { p_dias?: number; p_dias_min?: number; p_estagios?: string[] }
        Returns: Json
      }
      mkt_wa_resumo: {
        Args: { p_from: string; p_grao?: string; p_to: string }
        Returns: Json
      }
      montar_contexto_briefing: { Args: { p_deal_id: string }; Returns: Json }
      nome_usuario: { Args: { p_id: string }; Returns: string }
      nomes_compativeis: { Args: { a: string; b: string }; Returns: boolean }
      normalize_document: { Args: { doc: string }; Returns: string }
      normalize_owner_phone: { Args: { _raw: string }; Returns: string }
      oi_classify_origem: {
        Args: {
          p_contact_tags: string[]
          p_deal_tags: string[]
          p_product_name: string
        }
        Returns: string
      }
      oi_is_venda_produto: { Args: { p_name: string }; Returns: boolean }
      oi_norm_nome: { Args: { t: string }; Returns: string }
      oi_norm_tags: { Args: { p_tags: string[] }; Returns: string[] }
      oi_venda_confirmada: {
        Args: {
          p_ate: string
          p_de: string
          p_deal_id: string
          p_email: string
          p_phone: string
        }
        Returns: boolean
      }
      operacional_incorporador: { Args: { p_days?: number }; Returns: Json }
      operacional_incorporador_comissoes: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      operacional_incorporador_daily: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      operacional_incorporador_semana_resultado: {
        Args: { p_inicio: string }
        Returns: Json
      }
      orfaos_a010_2026: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          nome: string
          oferta: string
          primeira_compra: string
          telefone: string
        }[]
      }
      orfaos_outside_2026: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          nome: string
          ofertas: string
          primeira_compra: string
          telefone: string
        }[]
      }
      outside_fora_do_funil: {
        Args: { p_from: string; p_to: string }
        Returns: {
          contrato_em: string
          customer_email: string
          customer_name: string
          net_value: number
          offer_name: string
          source: string
          transaction_id: string
        }[]
      }
      pagamentos_da_venda: { Args: { p_ids: string[] }; Returns: Json }
      painel_app_metas: { Args: { p_preset?: string }; Returns: Json }
      painel_comercial_credito: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      painel_comercial_solar: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      painel_incorporador_totais: {
        Args: { p_fim: string; p_ini: string }
        Returns: Json
      }
      parceria_origens_incorporador: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      parceria_resolver_e_mover: {
        Args: {
          p_dry_run?: boolean
          p_fonte?: string
          p_transaction_id: string
        }
        Returns: Json
      }
      parse_finalidade_obra: { Args: { _resposta: string }; Returns: string }
      parse_renda_estimada: { Args: { p_text: string }; Returns: number }
      patrimonio_pode: { Args: { p_user: string }; Returns: boolean }
      pauta_viral_gravar_ajuste: {
        Args: {
          p_autor: string
          p_campos: Json
          p_modelo: string
          p_resposta: string
          p_roteiro: string
          p_versao: number
        }
        Returns: number
      }
      pauta_viral_gravar_roteiros: {
        Args: {
          p_avisos: string
          p_coleta: string
          p_descartadas: Json
          p_lote: string
          p_modelo: string
          p_roteiros: Json
        }
        Returns: number
      }
      pauta_viral_mudar_status: {
        Args: {
          p_observacao?: string
          p_roteiro_id: string
          p_status: string
          p_url?: string
        }
        Returns: undefined
      }
      pauta_viral_pode: { Args: { p_user: string }; Returns: boolean }
      pauta_viral_upsert_referencias: {
        Args: { p_coleta: string; p_itens: Json }
        Returns: number
      }
      phone_key_br: { Args: { _raw: string }; Returns: string }
      pode_editar_meta_sdr: { Args: { p_sdr_id: string }; Returns: boolean }
      pos_venda_aplicar_anamnese_pendente: {
        Args: { p_deal_id: string }
        Returns: boolean
      }
      pos_venda_concluir_viabilidade: {
        Args: { p_deal_id: string; p_destino: string }
        Returns: Json
      }
      pos_venda_contexto_encaminhamento: {
        Args: { p_deal_id: string }
        Returns: Json
      }
      pos_venda_encaminhar_bu:
        | { Args: { p_bu: string; p_deal_id: string }; Returns: string }
        | {
            Args: { p_bu: string; p_deal_id: string; p_nota: string }
            Returns: string
          }
      pos_venda_escolher_gerente: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      pos_venda_gravacoes_da_reuniao: {
        Args: { p_reuniao_id: string }
        Returns: {
          duration_minutes: number
          highlights: Json
          id: string
          ingest_status: string
          started_at: string
          summary: Json
          title: string
          transcript: Json
        }[]
      }
      pos_venda_html_texto: { Args: { t: string }; Returns: string }
      pos_venda_listar_gerentes: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          id: string
        }[]
      }
      pos_venda_registrar_cliente: {
        Args: {
          p_amount: number
          p_email: string
          p_fonte: string
          p_name: string
          p_paid_at: string
          p_phone: string
          p_product_code: string
          p_product_name: string
          p_transaction_id: string
        }
        Returns: Json
      }
      pos_venda_registrar_nota: {
        Args: { p_deal_id: string; p_nota: string }
        Returns: undefined
      }
      pos_venda_registrar_resumo: {
        Args: { p_reuniao_id: string }
        Returns: string
      }
      pos_venda_registrar_vinculo_terceiro: { Args: { p: Json }; Returns: Json }
      pos_venda_salvar_distribuicao: {
        Args: { p_itens: Json }
        Returns: undefined
      }
      pos_venda_tem_acesso: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      pos_venda_trechos_consorcio: {
        Args: { p_deal_id: string }
        Returns: {
          reuniao_inicio: string
          trecho: string
        }[]
      }
      posvenda_app_resumo: {
        Args: { p_fim: string; p_ini: string }
        Returns: Json
      }
      presenca_e_lider: { Args: { p_bu: string }; Returns: boolean }
      presenca_lista_dia: {
        Args: { p_bu: string; p_data: string }
        Returns: Json
      }
      presenca_pode_ver: { Args: { p_bu: string }; Returns: boolean }
      propagar_qualificacao: {
        Args: {
          _deal_id: string
          _fonte?: string
          _origem?: string
          _respostas: Json
        }
        Returns: Json
      }
      r2_desfecho: {
        Args: { p_bu?: string; p_from: string; p_to: string }
        Returns: {
          attendee_id: string
          closer_r1_name: string
          closer_r2_id: string
          closer_r2_name: string
          deal_id: string
          desfecho: string
          email: string
          estimado: boolean
          lead_name: string
          parceria_data: string
          parceria_liquido: number
          parceria_produto: string
          phone: string
          r1_at: string
          r2_at: string
          status_final: string
        }[]
      }
      r2_desfecho_extras: {
        Args: { p_attendee_ids: string[] }
        Returns: {
          attendee_id: string
          closer_notes: string
          r2_observations: string
          tentativas_pos_r2: number
          ultima_tentativa: string
        }[]
      }
      r2_pendentes_agendar: {
        Args: Record<PropertyKey, never>
        Returns: {
          attendee_name: string
          attendee_phone: string
          contact_email: string
          contact_id: string
          contact_name: string
          contact_phone: string
          contract_paid_at: string
          deal_id: string
          deal_name: string
          dias_desde_contrato: number
          grupo: string
          id: string
          r1_closer_id: string
          r1_closer_name: string
          slot_closer_id: string
          slot_id: string
          slot_scheduled_at: string
          slot_status: string
          status: string
        }[]
      }
      reativar_recompra_a010: {
        Args: { p_compra_em?: string; p_deal_id: string; p_fonte?: string }
        Returns: Json
      }
      recalc_automation_queue_for_deal: {
        Args: {
          p_anchor_kind: string
          p_deal_id: string
          p_new_anchor_at: string
        }
        Returns: undefined
      }
      recalc_hubla_cart_row: {
        Args: { p_parent_hubla_id: string }
        Returns: undefined
      }
      reconcile_hubla_clint_ids: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      recorrencia_e_venda_nova: {
        Args: {
          p_email: string
          p_id: string
          p_inst: number
          p_offer: string
          p_product: string
          p_sale_date: string
          p_total: number
        }
        Returns: boolean
      }
      redact_audit_snapshot: { Args: { _data: Json }; Returns: Json }
      refresh_contact_aliases_busca: {
        Args: { p_contact_id: string }
        Returns: undefined
      }
      refresh_deal_current_stages: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      registrar_aceite_documento: {
        Args: { _documento_id: string; _user_agent: string }
        Returns: undefined
      }
      registrar_contato: {
        Args: {
          p_deal_id: string
          p_nota?: string
          p_proxima_em?: string
          p_proxima_tipo?: string
          p_resultado?: string
        }
        Returns: Json
      }
      registrar_motivo_sem_interesse: {
        Args: {
          p_deal_ids: string[]
          p_justificativa?: string
          p_motivo: string
        }
        Returns: number
      }
      reivindicar_briefing: {
        Args: { p_deal_id: string }
        Returns: {
          conteudo: Json | null
          created_at: string
          deal_id: string
          erro: string | null
          fontes_hash: string | null
          gerado_em: string | null
          modelo: string | null
          momento: string | null
          motivo: string | null
          processado_em: string | null
          processando_desde: string | null
          status: string
          sujo_em: string | null
          tentativas: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "deal_briefing_ia"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reivindicar_briefings: {
        Args: { _lote?: number }
        Returns: {
          conteudo: Json | null
          created_at: string
          deal_id: string
          erro: string | null
          fontes_hash: string | null
          gerado_em: string | null
          modelo: string | null
          momento: string | null
          motivo: string | null
          processado_em: string | null
          processando_desde: string | null
          status: string
          sujo_em: string | null
          tentativas: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "deal_briefing_ia"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      relatorio_closer_etapas: {
        Args: {
          _ate?: string
          _bu?: string
          _closer_id?: string
          _de?: string
          _icp_segment?: string
          _meeting_type?: string
        }
        Returns: {
          avaliacoes: number
          closer_email: string
          closer_id: string
          cumpriu: number
          etapa: string
          falhou: number
          nota_media_etapa: number
          ordem: number
          pct_falha: number
        }[]
      }
      relatorio_closer_resumo: {
        Args: {
          _ate?: string
          _bu?: string
          _de?: string
          _icp_segment?: string
          _meeting_type?: string
        }
        Returns: {
          aderencia_media: number
          closer_email: string
          closer_id: string
          melhor_etapa: string
          melhor_etapa_pct: number
          nota_media: number
          pior_etapa: string
          pior_etapa_pct: number
          pontos_fortes: string[]
          pontos_melhoria: string[]
          reunioes_avaliadas: number
          segunda_pior_etapa: string
          segunda_pior_pct: number
        }[]
      }
      relatorio_closer_serie: {
        Args: {
          _ate?: string
          _bu?: string
          _de?: string
          _gran?: string
          _icp_segment?: string
          _meeting_type?: string
        }
        Returns: {
          aderencia_media: number
          bu: string
          closer_email: string
          closer_id: string
          icp_segment: string
          nota_media: number
          periodo: string
          reunioes: number
          taxa_conversao: number
          vendas: number
        }[]
      }
      relatorio_diario_bu: {
        Args: { p_data: string }
        Returns: {
          agregacao: string
          bu: string
          metrica: string
          status: string
          valor: number
        }[]
      }
      relatorio_diario_operacoes: { Args: { p_data: string }; Returns: Json }
      relatorio_semanal_mcf: {
        Args: { p_fim: string; p_ini: string }
        Returns: Json
      }
      renovacao_oportunidades_lista: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reset_distribution_counters: {
        Args: { p_origin_id: string }
        Returns: undefined
      }
      resolve_actor_email: { Args: { _user_id: string }; Returns: string }
      resolve_actor_name: { Args: { _user_id: string }; Returns: string }
      resolve_deal_owner: {
        Args: { _deal_id: string }
        Returns: {
          email: string
          first_name: string
          full_name: string
          profile_id: string
          telefone: string
        }[]
      }
      resolve_owner_label: { Args: { _owner: string }; Returns: string }
      resolve_stage_name: { Args: { _stage_id: string }; Returns: string }
      resumo_app: { Args: Record<PropertyKey, never>; Returns: Json }
      resumo_app_v2: {
        Args: { p_fim?: string; p_ini?: string; p_preset?: string }
        Returns: Json
      }
      resumo_semanal_closers: {
        Args: { _fim: string; _inicio: string }
        Returns: {
          bu: string
          cartas: number
          closer_id: string
          closer_nome: string
          contratos_pagos: number
          conversao_pct: number
          credito: number
          participantes_atendidos: number
          reunioes_realizadas: number
          vendas_consorcio: number
        }[]
      }
      salvar_briefing: {
        Args: {
          p_conteudo: Json
          p_deal_id: string
          p_erro: string
          p_gerou: boolean
          p_hash: string
          p_modelo: string
          p_momento: string
          p_status: string
        }
        Returns: undefined
      }
      salvar_metas_agendamento: {
        Args: { p_ano_mes: string; p_itens: Json }
        Returns: number
      }
      script_piloto_reunioes: {
        Args: { _dias?: number }
        Returns: {
          aderencia_pct: number
          closer_bu: string
          closer_id: string
          closer_nome: string
          duracao_min: number
          meeting_slot_id: string
          nota_geral: number
          pagos: number
          participantes: Json
          recording_id: string
          scheduled_at: string
          tem_transcricao: boolean
        }[]
      }
      script_publicar_versao: {
        Args: { _etapas: Json; _icp_segment?: string; _meeting_type: string }
        Returns: Json
      }
      script_reavaliacao_progresso: {
        Args: { _meeting_type?: string }
        Returns: Json
      }
      script_reavaliar: { Args: { _meeting_type?: string }; Returns: Json }
      script_resolver: {
        Args: { _icp_segment?: string; _meeting_type: string }
        Returns: {
          criterio: string
          descricao: string
          etapa: string
          icp_segment: string
          obrigatoria: boolean
          ordem: number
          peso: number
          versao: number
        }[]
      }
      script_saude_faixas: {
        Args: { _meeting_type?: string }
        Returns: {
          contratos: number
          faixa: string
          ordem: number
          participantes: number
          reunioes: number
          taxa_pct: number
        }[]
      }
      sdr_ia_agenda_livre: {
        Args: { _bu?: string; _limite?: number }
        Returns: {
          closer_nome: string
          quando: string
          quando_br: string
          slot_id: string
          vagas: number
        }[]
      }
      sdr_ia_agendar: { Args: { _session_id: string }; Returns: string }
      sdr_ia_deal_do_funil: {
        Args: { _bu?: string; _phone_e164: string }
        Returns: {
          bu: string
          deal_id: string
          do_funil: boolean
        }[]
      }
      sdr_ia_gravar_qualificacao: {
        Args: { _deal_id: string; _qual: Json }
        Returns: string
      }
      sdr_ia_horario_valido: { Args: { _ts: string }; Returns: string }
      sdr_ia_nome_seguro: { Args: { _nome: string }; Returns: string }
      sdr_ia_sessoes_para_seguir: {
        Args: { _limite?: number }
        Returns: {
          conversation_id: string
          deal_id: string
          dentro_janela_24h: boolean
          etapa: number
          exige_leitura: boolean
          funcao: string
          instrucao: string
          minutos_desde_inbound: number
          phone_e164: string
          saida_anterior_lida: boolean
          session_id: string
          template_content_sid: string
          tipo: string
        }[]
      }
      sdr_situacao_bu: {
        Args: { p_bu: string; p_ids: string[] }
        Returns: {
          ativo: boolean
          motivo: string
          profile_id: string
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      solicitar_briefing: { Args: { p_deal_id: string }; Returns: Json }
      sonax_casar_evento_com_campanha: {
        Args: { _event_id: string }
        Returns: string
      }
      sonax_duration_seconds: { Args: { raw: string }; Returns: number }
      sonax_match_lead_by_phone: {
        Args: { p_phone: string }
        Returns: {
          contact_id: string
          deal_id: string
        }[]
      }
      sonax_reivindicar_analise: {
        Args: { _lote?: number }
        Returns: {
          call_event_id: string
          deal_id: string
          duracao_segundos: number
          id: string
          id_chamada: string
          tentativas: number
        }[]
      }
      sugerir_vinculo_contrato: {
        Args: { p_bu?: string; p_fim: string; p_ini: string }
        Returns: {
          attendee_id: string
          closer_id: string
          closer_name: string
          criterio: string
          customer_name: string
          deal_id: string
          forca: string
          meeting_type: string
          qtd_candidatos: number
          r1_antes_do_pagamento: boolean
          sale_date: string
          scheduled_at: string
          status_attendee: string
          transaction_id: string
          valor: number
        }[]
      }
      sync_hubla_buyer_to_crm: {
        Args: { p_attendee_id: string }
        Returns: undefined
      }
      telemetria_atividade_dia: {
        Args: { p_dia: string; p_ocioso_min?: number }
        Returns: {
          ativo_seg: number
          email: string
          nome: string
          ocioso_seg: number
          segundo_plano_seg: number
          telas: Json
          user_id: string
        }[]
      }
      telemetria_limpar_presenca: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      telemetria_presenca: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          last_heartbeat: string
          last_interaction_at: string
          nome: string
          route: string
          screen_name: string
          tab_visible: boolean
          user_id: string
        }[]
      }
      transferir_r1_parados: {
        Args: { p_dry_run?: boolean; p_hoje?: string }
        Returns: {
          deal_id: string
          dono_anterior: string
          nome: string
          parado_desde: string
          r1_em: string
          resultado: string
        }[]
      }
      tv_avatar_por_nome: { Args: { _nome: string }; Returns: string }
      tv_consorcio_agenda: {
        Args: { _ate: string; _de: string }
        Returns: Json
      }
      tv_consorcio_blocos_semana: {
        Args: { _ini: string }
        Returns: {
          ate: string
          de: string
          du: number
          idx: number
        }[]
      }
      tv_consorcio_contratos: {
        Args: { _ate: string; _de: string }
        Returns: Json
      }
      tv_consorcio_dias_uteis: { Args: { _ini: string }; Returns: number }
      tv_consorcio_e_dia_util: { Args: { _d: string }; Returns: boolean }
      tv_consorcio_payload: { Args: Record<PropertyKey, never>; Returns: Json }
      tv_consorcio_producao: {
        Args: { _ate: string; _de: string }
        Returns: Json
      }
      tv_consorcio_semanas: {
        Args: { _hoje: string; _ini: string; _meta: number }
        Returns: Json
      }
      tv_consorcio_semanas_producao: {
        Args: { _hoje: string; _ini: string; _meta?: number }
        Returns: Json
      }
      tv_incorporador_closer_ranking_rows: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tv_incorporador_com_avatares: { Args: { _p: Json }; Returns: Json }
      tv_incorporador_contratos: {
        Args: { _ate: string; _de: string }
        Returns: {
          a: number
          b: number
          c: number
          sem_icp: number
          total: number
        }[]
      }
      tv_incorporador_ligacao_ranking_rows: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tv_incorporador_payload: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tv_incorporador_regua_r1: { Args: { _today?: string }; Returns: Json }
      tv_incorporador_sdr_ranking_rows: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tv_incorporador_seg_sums: {
        Args: { _end: string; _seg: string; _start: string }
        Returns: {
          agendamento: number
          contratos: number
          no_shows: number
          r1_agendada: number
          r1_realizada: number
        }[]
      }
      tv_refresh_consorcio_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      tv_refresh_incorporador_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      unaccent: { Args: { "": string }; Returns: string }
      update_overdue_billing_status: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      upsert_deals_smart: { Args: { deals_data: Json }; Returns: undefined }
      user_has_permission: {
        Args: {
          _required_level: Database["public"]["Enums"]["permission_level"]
          _resource: Database["public"]["Enums"]["resource_type"]
          _user_id: string
        }
        Returns: boolean
      }
      usuario_bus_permitidas: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      usuario_pode_ver_bu: { Args: { p_bu: string }; Returns: boolean }
      venda_direta_closer_ok: {
        Args: { p_closer_nome: string; p_offer: string }
        Returns: boolean
      }
      venda_direta_produto_ok: {
        Args: { p_code: string; p_name: string; p_offer: string }
        Returns: boolean
      }
      vendas_diretas_efetivas: {
        Args: { p_bu?: string; p_from: string; p_to: string }
        Returns: {
          attendee_id: string
          bruto: number
          closer_bu: string
          closer_id: string
          closer_name: string
          comprador_nome: string
          deal_id: string
          eff_date: string
          gateway: string
          lead_name: string
          liquido: number
          origin_id: string
          produto: string
          sale_date: string
          sdr_email: string
          sdr_id: string
          sdr_name: string
          transaction_id: string
          vinculada_em: string
        }[]
      }
      vendas_parceria: {
        Args: {
          p_emails?: string[]
          p_from: string
          p_sem_vinculo?: boolean
          p_to?: string
        }
        Returns: {
          count_in_dashboard: boolean
          customer_email: string
          customer_name: string
          customer_phone: string
          excluded_from_cart: boolean
          gross_override: number
          hubla_id: string
          id: string
          installment_number: number
          linked_attendee_id: string
          net_value: number
          product_name: string
          product_price: number
          reference_price: number
          sale_date: string
          sale_status: string
          source: string
          total_installments: number
        }[]
      }
      vincular_venda_ao_participante: {
        Args: { p_attendee_id: string; p_transaction_id: string }
        Returns: Json
      }
      vincular_venda_direta_r1: {
        Args: { p_attendee_id: string; p_transaction_id: string }
        Returns: Json
      }
      visao_diaria_bus: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      wa_abrir_conversa: { Args: { _deal_id: string }; Returns: string }
      wa_broadcast_bus_disponiveis: {
        Args: Record<PropertyKey, never>
        Returns: {
          bu: string
          leads: number
          leads_sem_dono_ativo: number
          sdrs: number
        }[]
      }
      wa_broadcast_criar_de_selecao: {
        Args: { _deal_ids: string[]; _nome: string }
        Returns: string
      }
      wa_broadcast_estagios_disponiveis: {
        Args: { _origin_id?: string }
        Returns: {
          leads: number
          nome: string
          stage_id: string
        }[]
      }
      wa_broadcast_estagios_no_escopo: {
        Args: { _bu?: string; _escopo: string; _origin_id?: string }
        Returns: {
          leads: number
          nome: string
          stage_id: string
        }[]
      }
      wa_broadcast_ignorar_nome_invalido: {
        Args: { _broadcast_id: string }
        Returns: number
      }
      wa_broadcast_montar_publico: {
        Args: { _broadcast_id: string }
        Returns: {
          elegiveis: number
          ignorados: number
          total: number
        }[]
      }
      wa_broadcast_origens_disponiveis: {
        Args: Record<PropertyKey, never>
        Returns: {
          leads: number
          nome: string
          origin_id: string
        }[]
      }
      wa_broadcast_preencher_variaveis: {
        Args: { _broadcast_id: string }
        Returns: number
      }
      wa_broadcast_reservar_lote: {
        Args: { _broadcast_id: string; _quantidade: number }
        Returns: {
          contact_name: string
          deal_id: string
          phone_e164: string
          target_id: string
          variaveis: Json
        }[]
      }
      wa_broadcast_tags_no_escopo: {
        Args: { _bu?: string; _escopo: string; _origin_id?: string }
        Returns: {
          leads: number
          tag: string
        }[]
      }
      wa_broadcast_validar: {
        Args: { _broadcast_id: string }
        Returns: {
          detalhe: string
          problema: string
          quantidade: number
        }[]
      }
      wa_broadcast_validar_escopo: {
        Args: { _broadcast_id: string }
        Returns: undefined
      }
      wa_can_access_conversation: {
        Args: { _conversation_id: string }
        Returns: boolean
      }
      wa_deal_contact: {
        Args: { _deal_id: string }
        Returns: {
          contact_name: string
          phone: string
        }[]
      }
      wa_definir_pausa: {
        Args: { p_motivo?: string; p_pausar: boolean }
        Returns: Json
      }
      wa_dono_ativo: { Args: { _profile_id: string }; Returns: boolean }
      wa_e164_br: { Args: { _raw: string }; Returns: string }
      wa_enviados_1a1_hoje: { Args: { _user_id?: string }; Returns: number }
      wa_enviados_hoje: { Args: { _user_id?: string }; Returns: number }
      wa_enviados_hoje_numero: {
        Args: { _sender: string; _user_id?: string }
        Returns: number
      }
      wa_envio_liberado: { Args: Record<PropertyKey, never>; Returns: boolean }
      wa_envio_status: { Args: Record<PropertyKey, never>; Returns: Json }
      wa_get_or_create_conversation: {
        Args: { _contact_name?: string; _deal_id?: string; _phone_e164: string }
        Returns: string
      }
      wa_is_opted_out: { Args: { _phone: string }; Returns: boolean }
      wa_leads_sem_conversa: {
        Args: { _busca?: string; _limite?: number }
        Returns: {
          atividades: number
          contato: string
          criado_em: string
          deal_id: string
          estagio: string
          phone_e164: string
          produto: string
          telefone: string
        }[]
      }
      wa_match_lead_by_phone: {
        Args: { p_phone: string }
        Returns: {
          contact_id: string
          contatos_encontrados: number
          deal_id: string
          negocios_encontrados: number
        }[]
      }
      wa_nome_utilizavel: { Args: { _nome: string }; Returns: boolean }
      wa_posicao_variavel: {
        Args: { _content_sid: string; _variavel: string }
        Returns: number
      }
      wa_primeiro_nome: { Args: { _nome: string }; Returns: string }
      wa_register_opt_out: {
        Args: { _motivo?: string; _phone: string }
        Returns: undefined
      }
      wa_registrar_teto_observado:
        | { Args: { _codigo: string }; Returns: undefined }
        | { Args: { _codigo: string; _sender: string }; Returns: undefined }
      wa_responsaveis_conversas: {
        Args: Record<PropertyKey, never>
        Returns: {
          assigned_to: string
          nao_lidas: number
          nome: string
          precisa_resposta: number
          total: number
        }[]
      }
      wa_saldo_disparo_hoje: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      wa_saldo_disparo_hoje_numero: {
        Args: { _sender: string }
        Returns: number
      }
      wa_sender_padrao: { Args: Record<PropertyKey, never>; Returns: string }
      wa_window_open: { Args: { _conversation_id: string }; Returns: boolean }
      war_room_autovincular: {
        Args: { p_dry_run?: boolean; p_transaction_id: string }
        Returns: Json
      }
    }
    Enums: {
      activity_task_status: "pending" | "done" | "canceled"
      activity_task_type: "call" | "whatsapp" | "email" | "meeting" | "other"
      alert_level: "info" | "warning" | "critical"
      app_role:
        | "admin"
        | "manager"
        | "viewer"
        | "sdr"
        | "closer"
        | "coordenador"
        | "rh"
        | "financeiro"
        | "closer_sombra"
        | "gr"
        | "marketing"
        | "assistente_administrativo"
        | "cobranca_consorcio"
        | "gerente_relacionamento"
      asset_event_type:
        | "comprado"
        | "liberado"
        | "transferido"
        | "manutencao"
        | "devolucao"
        | "baixa"
      asset_status:
        | "em_estoque"
        | "em_uso"
        | "em_manutencao"
        | "devolvido"
        | "baixado"
      asset_type:
        | "notebook"
        | "desktop"
        | "monitor"
        | "celular"
        | "tablet"
        | "impressora"
        | "outro"
      assignment_status: "ativo" | "devolvido" | "transferido"
      auction_status: "ativo" | "encerrado" | "cancelado"
      automation_anchor:
        | "enqueue_time"
        | "meeting_start"
        | "meeting_end"
        | "contract_paid_at"
      automation_channel: "whatsapp" | "email" | "sms"
      automation_status:
        | "pending"
        | "processing"
        | "sent"
        | "delivered"
        | "read"
        | "replied"
        | "failed"
        | "cancelled"
      automation_step_kind: "confirmation" | "reminder" | "followup" | "custom"
      automation_trigger: "enter" | "exit"
      billing_agreement_status:
        | "em_aberto"
        | "em_andamento"
        | "cumprido"
        | "quebrado"
      billing_history_type:
        | "entrada_paga"
        | "parcela_paga"
        | "parcela_atrasada"
        | "boleto_gerado"
        | "tentativa_cobranca"
        | "acordo_realizado"
        | "cancelamento"
        | "quitacao"
        | "observacao"
      billing_installment_status:
        | "pendente"
        | "pago"
        | "atrasado"
        | "cancelado"
        | "reembolso"
        | "nao_sera_pago"
      billing_payment_method:
        | "pix"
        | "credit_card"
        | "bank_slip"
        | "boleto"
        | "outro"
        | "boleto_parcelado"
        | "cartao_parcelado"
        | "pix_parcelado"
      billing_quitacao_status: "em_aberto" | "parcialmente_pago" | "quitado"
      billing_subscription_status:
        | "em_dia"
        | "atrasada"
        | "cancelada"
        | "finalizada"
        | "quitada"
      card_activity_category:
        | "parcela"
        | "boleto"
        | "documento"
        | "carta"
        | "sistema"
        | "transferencia"
      card_activity_event:
        | "installment_paid"
        | "installment_reverted"
        | "installment_value_changed"
        | "installment_due_changed"
        | "installment_form_changed"
        | "installment_created"
        | "installment_deleted"
        | "installment_recalculated"
        | "boleto_uploaded"
        | "boleto_replaced"
        | "boleto_deleted"
        | "boleto_sent"
        | "document_uploaded"
        | "document_deleted"
        | "card_created"
        | "card_field_changed"
        | "card_status_changed"
        | "card_deleted"
        | "transfer_started"
        | "transfer_phase_changed"
        | "transfer_pricing_updated"
        | "transfer_buyer_updated"
        | "transfer_credit_updated"
        | "transfer_official_updated"
        | "transfer_financial_changed"
        | "transfer_completed"
        | "transfer_cancelled"
        | "pos_contemplacao_decision"
      checkin_room_status:
        | "novo"
        | "em_atendimento"
        | "aguardando_cliente"
        | "concluido"
      checkin_sender: "customer" | "staff" | "system"
      cobranca_acao_tipo:
        | "boleto_enviado"
        | "lead_respondeu"
        | "sem_retorno"
        | "pago_confirmado"
      contract_pos_venda_status:
        | "desistiu_antes_r2"
        | "nao_responde"
        | "tentando_agendar"
        | "agendado"
        | "r2_realizada"
        | "no_show"
        | "desistiu_apos_r2"
        | "aprovado"
      flag_category:
        | "desempenho"
        | "comportamento"
        | "frequencia"
        | "financeiro"
        | "compliance"
        | "outros"
      flag_type: "red" | "yellow" | "green"
      permission_level: "none" | "view" | "edit" | "full"
      playbook_categoria:
        | "onboarding"
        | "processo"
        | "politica"
        | "script"
        | "treinamento"
        | "outro"
      playbook_read_status: "nao_lido" | "lido" | "confirmado"
      playbook_role:
        | "sdr"
        | "closer"
        | "coordenador"
        | "gestor_sdr"
        | "gestor_closer"
        | "master"
        | "admin"
        | "manager"
        | "viewer"
      playbook_tipo_conteudo: "arquivo" | "link" | "texto"
      pos_contemplacao_decisao:
        | "manter"
        | "a_venda"
        | "em_transferencia"
        | "transferida"
      project_status: "a_fazer" | "em_andamento" | "concluido" | "cancelado"
      resource_type:
        | "dashboard"
        | "receita"
        | "custos"
        | "projetos"
        | "credito"
        | "leilao"
        | "alertas"
        | "relatorios"
        | "configuracoes"
        | "efeito_alavanca"
        | "crm"
        | "fechamento_sdr"
        | "tv_sdr"
        | "usuarios"
        | "financeiro"
        | "patrimonio"
        | "agenda_r2"
        | "marketing_dashboard_ads"
        | "marketing_campanhas"
        | "marketing_aquisicao_a010"
        | "marketing_config_links"
        | "marketing_documentos"
      target_period: "mensal" | "trimestral" | "anual"
      target_type: "receita" | "vendas" | "leads" | "conversao" | "custom"
      transaction_status: "pago" | "pendente" | "cancelado"
      transaction_type: "receita" | "custo"
      transfer_analise_status:
        | "pendente"
        | "em_analise"
        | "aprovado"
        | "reprovado"
      transfer_financial_status: "previsto" | "recebido" | "pago" | "cancelado"
      transfer_financial_tipo:
        | "entrada_comprador"
        | "repasse_consorciado"
        | "comissao_empresa"
        | "taxa_administradora"
      transfer_status_fase:
        | "precificacao"
        | "comprador"
        | "analise_credito"
        | "documentacao"
        | "transferencia_oficial"
        | "financeiro"
        | "concluida"
        | "cancelada"
      transfer_tipo_contemplacao:
        | "sorteio_50"
        | "sorteio_25"
        | "lance_50"
        | "lance_25"
        | "lance_fixo"
      user_file_type:
        | "contrato_trabalho"
        | "politica_comissao"
        | "metas"
        | "outro"
        | "termo_responsabilidade"
      user_status: "ativo" | "ferias" | "inativo" | "pendente_aprovacao"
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
    Enums: {
      activity_task_status: ["pending", "done", "canceled"],
      activity_task_type: ["call", "whatsapp", "email", "meeting", "other"],
      alert_level: ["info", "warning", "critical"],
      app_role: [
        "admin",
        "manager",
        "viewer",
        "sdr",
        "closer",
        "coordenador",
        "rh",
        "financeiro",
        "closer_sombra",
        "gr",
        "marketing",
        "assistente_administrativo",
        "cobranca_consorcio",
        "gerente_relacionamento",
      ],
      asset_event_type: [
        "comprado",
        "liberado",
        "transferido",
        "manutencao",
        "devolucao",
        "baixa",
      ],
      asset_status: [
        "em_estoque",
        "em_uso",
        "em_manutencao",
        "devolvido",
        "baixado",
      ],
      asset_type: [
        "notebook",
        "desktop",
        "monitor",
        "celular",
        "tablet",
        "impressora",
        "outro",
      ],
      assignment_status: ["ativo", "devolvido", "transferido"],
      auction_status: ["ativo", "encerrado", "cancelado"],
      automation_anchor: [
        "enqueue_time",
        "meeting_start",
        "meeting_end",
        "contract_paid_at",
      ],
      automation_channel: ["whatsapp", "email", "sms"],
      automation_status: [
        "pending",
        "processing",
        "sent",
        "delivered",
        "read",
        "replied",
        "failed",
        "cancelled",
      ],
      automation_step_kind: ["confirmation", "reminder", "followup", "custom"],
      automation_trigger: ["enter", "exit"],
      billing_agreement_status: [
        "em_aberto",
        "em_andamento",
        "cumprido",
        "quebrado",
      ],
      billing_history_type: [
        "entrada_paga",
        "parcela_paga",
        "parcela_atrasada",
        "boleto_gerado",
        "tentativa_cobranca",
        "acordo_realizado",
        "cancelamento",
        "quitacao",
        "observacao",
      ],
      billing_installment_status: [
        "pendente",
        "pago",
        "atrasado",
        "cancelado",
        "reembolso",
        "nao_sera_pago",
      ],
      billing_payment_method: [
        "pix",
        "credit_card",
        "bank_slip",
        "boleto",
        "outro",
        "boleto_parcelado",
        "cartao_parcelado",
        "pix_parcelado",
      ],
      billing_quitacao_status: ["em_aberto", "parcialmente_pago", "quitado"],
      billing_subscription_status: [
        "em_dia",
        "atrasada",
        "cancelada",
        "finalizada",
        "quitada",
      ],
      card_activity_category: [
        "parcela",
        "boleto",
        "documento",
        "carta",
        "sistema",
        "transferencia",
      ],
      card_activity_event: [
        "installment_paid",
        "installment_reverted",
        "installment_value_changed",
        "installment_due_changed",
        "installment_form_changed",
        "installment_created",
        "installment_deleted",
        "installment_recalculated",
        "boleto_uploaded",
        "boleto_replaced",
        "boleto_deleted",
        "boleto_sent",
        "document_uploaded",
        "document_deleted",
        "card_created",
        "card_field_changed",
        "card_status_changed",
        "card_deleted",
        "transfer_started",
        "transfer_phase_changed",
        "transfer_pricing_updated",
        "transfer_buyer_updated",
        "transfer_credit_updated",
        "transfer_official_updated",
        "transfer_financial_changed",
        "transfer_completed",
        "transfer_cancelled",
        "pos_contemplacao_decision",
      ],
      checkin_room_status: [
        "novo",
        "em_atendimento",
        "aguardando_cliente",
        "concluido",
      ],
      checkin_sender: ["customer", "staff", "system"],
      cobranca_acao_tipo: [
        "boleto_enviado",
        "lead_respondeu",
        "sem_retorno",
        "pago_confirmado",
      ],
      contract_pos_venda_status: [
        "desistiu_antes_r2",
        "nao_responde",
        "tentando_agendar",
        "agendado",
        "r2_realizada",
        "no_show",
        "desistiu_apos_r2",
        "aprovado",
      ],
      flag_category: [
        "desempenho",
        "comportamento",
        "frequencia",
        "financeiro",
        "compliance",
        "outros",
      ],
      flag_type: ["red", "yellow", "green"],
      permission_level: ["none", "view", "edit", "full"],
      playbook_categoria: [
        "onboarding",
        "processo",
        "politica",
        "script",
        "treinamento",
        "outro",
      ],
      playbook_read_status: ["nao_lido", "lido", "confirmado"],
      playbook_role: [
        "sdr",
        "closer",
        "coordenador",
        "gestor_sdr",
        "gestor_closer",
        "master",
        "admin",
        "manager",
        "viewer",
      ],
      playbook_tipo_conteudo: ["arquivo", "link", "texto"],
      pos_contemplacao_decisao: [
        "manter",
        "a_venda",
        "em_transferencia",
        "transferida",
      ],
      project_status: ["a_fazer", "em_andamento", "concluido", "cancelado"],
      resource_type: [
        "dashboard",
        "receita",
        "custos",
        "projetos",
        "credito",
        "leilao",
        "alertas",
        "relatorios",
        "configuracoes",
        "efeito_alavanca",
        "crm",
        "fechamento_sdr",
        "tv_sdr",
        "usuarios",
        "financeiro",
        "patrimonio",
        "agenda_r2",
        "marketing_dashboard_ads",
        "marketing_campanhas",
        "marketing_aquisicao_a010",
        "marketing_config_links",
        "marketing_documentos",
      ],
      target_period: ["mensal", "trimestral", "anual"],
      target_type: ["receita", "vendas", "leads", "conversao", "custom"],
      transaction_status: ["pago", "pendente", "cancelado"],
      transaction_type: ["receita", "custo"],
      transfer_analise_status: [
        "pendente",
        "em_analise",
        "aprovado",
        "reprovado",
      ],
      transfer_financial_status: ["previsto", "recebido", "pago", "cancelado"],
      transfer_financial_tipo: [
        "entrada_comprador",
        "repasse_consorciado",
        "comissao_empresa",
        "taxa_administradora",
      ],
      transfer_status_fase: [
        "precificacao",
        "comprador",
        "analise_credito",
        "documentacao",
        "transferencia_oficial",
        "financeiro",
        "concluida",
        "cancelada",
      ],
      transfer_tipo_contemplacao: [
        "sorteio_50",
        "sorteio_25",
        "lance_50",
        "lance_25",
        "lance_fixo",
      ],
      user_file_type: [
        "contrato_trabalho",
        "politica_comissao",
        "metas",
        "outro",
        "termo_responsabilidade",
      ],
      user_status: ["ativo", "ferias", "inativo", "pendente_aprovacao"],
    },
  },
} as const
