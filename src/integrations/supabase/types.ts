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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      api_partners: {
        Row: {
          allowed_endpoints: string[]
          api_key: string
          company_name: string
          contact_email: string
          created_at: string
          id: string
          is_active: boolean
          metadata: Json | null
          rate_limit_per_minute: number
          updated_at: string
          webhook_secret: string
          webhook_url: string | null
        }
        Insert: {
          allowed_endpoints?: string[]
          api_key?: string
          company_name: string
          contact_email: string
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: Json | null
          rate_limit_per_minute?: number
          updated_at?: string
          webhook_secret?: string
          webhook_url?: string | null
        }
        Update: {
          allowed_endpoints?: string[]
          api_key?: string
          company_name?: string
          contact_email?: string
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: Json | null
          rate_limit_per_minute?: number
          updated_at?: string
          webhook_secret?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      api_usage_logs: {
        Row: {
          created_at: string
          endpoint: string
          id: string
          ip_address: string | null
          method: string
          partner_id: string
          request_params: Json | null
          response_status: number
          response_time_ms: number | null
        }
        Insert: {
          created_at?: string
          endpoint: string
          id?: string
          ip_address?: string | null
          method?: string
          partner_id: string
          request_params?: Json | null
          response_status: number
          response_time_ms?: number | null
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: string
          ip_address?: string | null
          method?: string
          partner_id?: string
          request_params?: Json | null
          response_status?: number
          response_time_ms?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_usage_logs_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "api_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_reminders: {
        Row: {
          appointment_id: string
          id: string
          reminder_type: string
          sent_at: string
        }
        Insert: {
          appointment_id: string
          id?: string
          reminder_type: string
          sent_at?: string
        }
        Update: {
          appointment_id?: string
          id?: string
          reminder_type?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_reminders_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          created_at: string
          id: string
          notes: string | null
          patient_id: string
          patient_notes: string | null
          payment_id: string | null
          provider_id: string
          provider_notes: string | null
          service_type: string | null
          status: Database["public"]["Enums"]["appointment_status"]
          updated_at: string
        }
        Insert: {
          appointment_date: string
          appointment_time: string
          created_at?: string
          id?: string
          notes?: string | null
          patient_id: string
          patient_notes?: string | null
          payment_id?: string | null
          provider_id: string
          provider_notes?: string | null
          service_type?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          created_at?: string
          id?: string
          notes?: string | null
          patient_id?: string
          patient_notes?: string | null
          payment_id?: string | null
          provider_id?: string
          provider_notes?: string | null
          service_type?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      care_requests: {
        Row: {
          category: string
          chief_complaint: string
          contact_phone: string | null
          created_at: string
          duration: string | null
          id: string
          latitude: number | null
          location_text: string | null
          longitude: number | null
          matched_provider_id: string | null
          metadata: Json
          next_step: string | null
          preferred_provider_type: string | null
          status: string
          symptoms: string | null
          updated_at: string
          urgency: string
          user_id: string
        }
        Insert: {
          category: string
          chief_complaint: string
          contact_phone?: string | null
          created_at?: string
          duration?: string | null
          id?: string
          latitude?: number | null
          location_text?: string | null
          longitude?: number | null
          matched_provider_id?: string | null
          metadata?: Json
          next_step?: string | null
          preferred_provider_type?: string | null
          status?: string
          symptoms?: string | null
          updated_at?: string
          urgency: string
          user_id: string
        }
        Update: {
          category?: string
          chief_complaint?: string
          contact_phone?: string | null
          created_at?: string
          duration?: string | null
          id?: string
          latitude?: number | null
          location_text?: string | null
          longitude?: number | null
          matched_provider_id?: string | null
          metadata?: Json
          next_step?: string | null
          preferred_provider_type?: string | null
          status?: string
          symptoms?: string | null
          updated_at?: string
          urgency?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      confam_enrollments: {
        Row: {
          activated_at: string | null
          address: string | null
          amount_naira: number
          billing_cycle: string
          city: string | null
          created_at: string
          date_of_birth: string | null
          email: string
          expires_at: string | null
          full_name: string
          gender: string | null
          id: string
          payment_reference: string | null
          phone_number: string
          referral_code: string | null
          state: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          activated_at?: string | null
          address?: string | null
          amount_naira: number
          billing_cycle: string
          city?: string | null
          created_at?: string
          date_of_birth?: string | null
          email: string
          expires_at?: string | null
          full_name: string
          gender?: string | null
          id?: string
          payment_reference?: string | null
          phone_number: string
          referral_code?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string | null
          address?: string | null
          amount_naira?: number
          billing_cycle?: string
          city?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string
          expires_at?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          payment_reference?: string | null
          phone_number?: string
          referral_code?: string | null
          state?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      confam_payment_requests: {
        Row: {
          amount: number
          created_at: string
          id: string
          message: string | null
          patient_user_id: string
          payer_email: string | null
          payer_name: string | null
          payer_user_id: string | null
          plan_type: string
          settled_at: string | null
          share_token: string
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          message?: string | null
          patient_user_id: string
          payer_email?: string | null
          payer_name?: string | null
          payer_user_id?: string | null
          plan_type: string
          settled_at?: string | null
          share_token?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          message?: string | null
          patient_user_id?: string
          payer_email?: string | null
          payer_name?: string | null
          payer_user_id?: string | null
          plan_type?: string
          settled_at?: string | null
          share_token?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      confam_renewal_reminders: {
        Row: {
          channel: string
          enrollment_id: string
          id: string
          reminder_type: string
          sent_at: string
        }
        Insert: {
          channel?: string
          enrollment_id: string
          id?: string
          reminder_type: string
          sent_at?: string
        }
        Update: {
          channel?: string
          enrollment_id?: string
          id?: string
          reminder_type?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "confam_renewal_reminders_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "confam_enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_notes: {
        Row: {
          appointment_id: string | null
          chief_complaint: string | null
          consultation_input: string | null
          content: string
          created_at: string
          id: string
          language: string | null
          metadata: Json | null
          note_type: string
          patient_id: string
          provider_id: string
          updated_at: string
        }
        Insert: {
          appointment_id?: string | null
          chief_complaint?: string | null
          consultation_input?: string | null
          content: string
          created_at?: string
          id?: string
          language?: string | null
          metadata?: Json | null
          note_type: string
          patient_id: string
          provider_id: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          chief_complaint?: string | null
          consultation_input?: string | null
          content?: string
          created_at?: string
          id?: string
          language?: string | null
          metadata?: Json | null
          note_type?: string
          patient_id?: string
          provider_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultation_notes_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_vitals: {
        Row: {
          appointment_id: string
          bp_diastolic: number | null
          bp_systolic: number | null
          created_at: string
          id: string
          notes: string | null
          patient_id: string
          provider_id: string
          pulse_bpm: number | null
          respiratory_rate: number | null
          spo2_percent: number | null
          temperature_celsius: number | null
          updated_at: string
        }
        Insert: {
          appointment_id: string
          bp_diastolic?: number | null
          bp_systolic?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          patient_id: string
          provider_id: string
          pulse_bpm?: number | null
          respiratory_rate?: number | null
          spo2_percent?: number | null
          temperature_celsius?: number | null
          updated_at?: string
        }
        Update: {
          appointment_id?: string
          bp_diastolic?: number | null
          bp_systolic?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          patient_id?: string
          provider_id?: string
          pulse_bpm?: number | null
          respiratory_rate?: number | null
          spo2_percent?: number | null
          temperature_celsius?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      dot_hmo_enrollments: {
        Row: {
          address: string
          amount_naira: number
          city: string
          coverage: Database["public"]["Enums"]["dot_hmo_coverage"]
          created_at: string
          date_of_birth: string
          email: string
          first_name: string
          gender: string
          id: string
          nin: string
          notes: string | null
          other_name: string | null
          paid_at: string | null
          payment_method: string
          payment_reference: string | null
          payment_status: Database["public"]["Enums"]["dot_hmo_payment_status"]
          phone_number: string
          plan: Database["public"]["Enums"]["dot_hmo_plan"]
          state: string
          surname: string
          updated_at: string
          user_id: string | null
          welcome_sent_at: string | null
        }
        Insert: {
          address: string
          amount_naira: number
          city: string
          coverage: Database["public"]["Enums"]["dot_hmo_coverage"]
          created_at?: string
          date_of_birth: string
          email: string
          first_name: string
          gender: string
          id?: string
          nin: string
          notes?: string | null
          other_name?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_reference?: string | null
          payment_status?: Database["public"]["Enums"]["dot_hmo_payment_status"]
          phone_number: string
          plan: Database["public"]["Enums"]["dot_hmo_plan"]
          state: string
          surname: string
          updated_at?: string
          user_id?: string | null
          welcome_sent_at?: string | null
        }
        Update: {
          address?: string
          amount_naira?: number
          city?: string
          coverage?: Database["public"]["Enums"]["dot_hmo_coverage"]
          created_at?: string
          date_of_birth?: string
          email?: string
          first_name?: string
          gender?: string
          id?: string
          nin?: string
          notes?: string | null
          other_name?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_reference?: string | null
          payment_status?: Database["public"]["Enums"]["dot_hmo_payment_status"]
          phone_number?: string
          plan?: Database["public"]["Enums"]["dot_hmo_plan"]
          state?: string
          surname?: string
          updated_at?: string
          user_id?: string | null
          welcome_sent_at?: string | null
        }
        Relationships: []
      }
      ehr_audit_events: {
        Row: {
          access_context: string
          access_scope: string[]
          action: Database["public"]["Enums"]["ehr_action"]
          action_reason: string
          actor_role: string
          actor_user_id: string
          anchor_proof_id: string | null
          break_glass_reason: string | null
          consent_id: string | null
          created_at: string
          event_payload: Json
          facility_id: string | null
          fhir_resource_id: string | null
          fhir_resource_type: string | null
          id: string
          patient_id: string
          provider_id: string | null
          record_hash: string
          resource_id: string | null
          source_system: string
          workflow_state: string | null
        }
        Insert: {
          access_context?: string
          access_scope?: string[]
          action: Database["public"]["Enums"]["ehr_action"]
          action_reason: string
          actor_role: string
          actor_user_id: string
          anchor_proof_id?: string | null
          break_glass_reason?: string | null
          consent_id?: string | null
          created_at?: string
          event_payload?: Json
          facility_id?: string | null
          fhir_resource_id?: string | null
          fhir_resource_type?: string | null
          id?: string
          patient_id: string
          provider_id?: string | null
          record_hash: string
          resource_id?: string | null
          source_system?: string
          workflow_state?: string | null
        }
        Update: {
          access_context?: string
          access_scope?: string[]
          action?: Database["public"]["Enums"]["ehr_action"]
          action_reason?: string
          actor_role?: string
          actor_user_id?: string
          anchor_proof_id?: string | null
          break_glass_reason?: string | null
          consent_id?: string | null
          created_at?: string
          event_payload?: Json
          facility_id?: string | null
          fhir_resource_id?: string | null
          fhir_resource_type?: string | null
          id?: string
          patient_id?: string
          provider_id?: string | null
          record_hash?: string
          resource_id?: string | null
          source_system?: string
          workflow_state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ehr_audit_events_anchor_proof_id_fkey"
            columns: ["anchor_proof_id"]
            isOneToOne: false
            referencedRelation: "trust_anchor_proofs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_audit_events_consent_id_fkey"
            columns: ["consent_id"]
            isOneToOne: false
            referencedRelation: "ehr_consents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_audit_events_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "healthcare_facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_audit_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_audit_events_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_audit_events_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "ehr_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      ehr_consents: {
        Row: {
          consent_payload: Json
          consent_receipt_hash: string
          consent_scope_metadata: Json
          created_at: string
          granted_to_facility_id: string | null
          granted_to_provider_id: string | null
          granted_to_user_id: string | null
          id: string
          latest_anchor_proof_id: string | null
          patient_id: string
          purpose_of_use: string
          resource_scopes: string[]
          revoked_at: string | null
          status: Database["public"]["Enums"]["ehr_consent_status"]
          updated_at: string
          valid_from: string
          valid_to: string | null
        }
        Insert: {
          consent_payload?: Json
          consent_receipt_hash: string
          consent_scope_metadata?: Json
          created_at?: string
          granted_to_facility_id?: string | null
          granted_to_provider_id?: string | null
          granted_to_user_id?: string | null
          id?: string
          latest_anchor_proof_id?: string | null
          patient_id: string
          purpose_of_use: string
          resource_scopes?: string[]
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["ehr_consent_status"]
          updated_at?: string
          valid_from?: string
          valid_to?: string | null
        }
        Update: {
          consent_payload?: Json
          consent_receipt_hash?: string
          consent_scope_metadata?: Json
          created_at?: string
          granted_to_facility_id?: string | null
          granted_to_provider_id?: string | null
          granted_to_user_id?: string | null
          id?: string
          latest_anchor_proof_id?: string | null
          patient_id?: string
          purpose_of_use?: string
          resource_scopes?: string[]
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["ehr_consent_status"]
          updated_at?: string
          valid_from?: string
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ehr_consents_granted_to_facility_id_fkey"
            columns: ["granted_to_facility_id"]
            isOneToOne: false
            referencedRelation: "healthcare_facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_consents_granted_to_provider_id_fkey"
            columns: ["granted_to_provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_consents_latest_anchor_proof_id_fkey"
            columns: ["latest_anchor_proof_id"]
            isOneToOne: false
            referencedRelation: "trust_anchor_proofs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_consents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      ehr_resources: {
        Row: {
          clinical_payload: Json
          created_at: string
          external_identifier: string | null
          facility_id: string | null
          fhir_resource_id: string
          fhir_resource_type: string
          id: string
          identifier_system: string | null
          identifier_value: string | null
          interoperability_format: string
          last_action_reason: string | null
          last_actor_user_id: string | null
          latest_anchor_proof_id: string | null
          patient_id: string
          portability_metadata: Json
          provider_id: string | null
          record_hash: string
          source_metadata: Json
          source_system: string
          title: string | null
          updated_at: string
          version_number: number
          workflow_state: string
        }
        Insert: {
          clinical_payload?: Json
          created_at?: string
          external_identifier?: string | null
          facility_id?: string | null
          fhir_resource_id: string
          fhir_resource_type: string
          id?: string
          identifier_system?: string | null
          identifier_value?: string | null
          interoperability_format?: string
          last_action_reason?: string | null
          last_actor_user_id?: string | null
          latest_anchor_proof_id?: string | null
          patient_id: string
          portability_metadata?: Json
          provider_id?: string | null
          record_hash: string
          source_metadata?: Json
          source_system?: string
          title?: string | null
          updated_at?: string
          version_number?: number
          workflow_state?: string
        }
        Update: {
          clinical_payload?: Json
          created_at?: string
          external_identifier?: string | null
          facility_id?: string | null
          fhir_resource_id?: string
          fhir_resource_type?: string
          id?: string
          identifier_system?: string | null
          identifier_value?: string | null
          interoperability_format?: string
          last_action_reason?: string | null
          last_actor_user_id?: string | null
          latest_anchor_proof_id?: string | null
          patient_id?: string
          portability_metadata?: Json
          provider_id?: string | null
          record_hash?: string
          source_metadata?: Json
          source_system?: string
          title?: string | null
          updated_at?: string
          version_number?: number
          workflow_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "ehr_resources_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "healthcare_facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_resources_latest_anchor_proof_id_fkey"
            columns: ["latest_anchor_proof_id"]
            isOneToOne: false
            referencedRelation: "trust_anchor_proofs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_resources_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ehr_resources_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      fixed_savings: {
        Row: {
          amount: number
          created_at: string
          duration: string
          id: string
          interest_rate: number
          maturity_date: string
          maturity_notified: boolean
          start_date: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          duration?: string
          id?: string
          interest_rate?: number
          maturity_date: string
          maturity_notified?: boolean
          start_date?: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          duration?: string
          id?: string
          interest_rate?: number
          maturity_date?: string
          maturity_notified?: boolean
          start_date?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_data_audit_log: {
        Row: {
          changes: Json
          created_at: string
          id: string
          patient_id: string
          provider_id: string
          provider_name: string
        }
        Insert: {
          changes?: Json
          created_at?: string
          id?: string
          patient_id: string
          provider_id: string
          provider_name: string
        }
        Update: {
          changes?: Json
          created_at?: string
          id?: string
          patient_id?: string
          provider_id?: string
          provider_name?: string
        }
        Relationships: []
      }
      healthcare_facilities: {
        Row: {
          address: string | null
          contact_phone: string | null
          created_at: string
          facility_name: string
          facility_type: string
          id: string
          identifier_system: string
          identifier_value: string
          interoperability_metadata: Json
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_phone?: string | null
          created_at?: string
          facility_name: string
          facility_type: string
          id?: string
          identifier_system?: string
          identifier_value: string
          interoperability_metadata?: Json
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_phone?: string | null
          created_at?: string
          facility_name?: string
          facility_type?: string
          id?: string
          identifier_system?: string
          identifier_value?: string
          interoperability_metadata?: Json
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      patients: {
        Row: {
          address: string | null
          allergies: string | null
          blood_group: string | null
          chronic_conditions: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string
          gender: string | null
          genotype: string | null
          height_cm: number | null
          id: string
          latitude: number | null
          longitude: number | null
          nin: string | null
          nok_address: string
          nok_full_name: string
          nok_phone_number: string
          phone_number: string
          updated_at: string
          user_id: string
          weight_kg: number | null
        }
        Insert: {
          address?: string | null
          allergies?: string | null
          blood_group?: string | null
          chronic_conditions?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name: string
          gender?: string | null
          genotype?: string | null
          height_cm?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          nin?: string | null
          nok_address: string
          nok_full_name: string
          nok_phone_number: string
          phone_number: string
          updated_at?: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          address?: string | null
          allergies?: string | null
          blood_group?: string | null
          chronic_conditions?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string
          gender?: string | null
          genotype?: string | null
          height_cm?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          nin?: string | null
          nok_address?: string
          nok_full_name?: string
          nok_phone_number?: string
          phone_number?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          metadata: Json
          method: Database["public"]["Enums"]["payment_method"]
          paid_at: string | null
          provider: Database["public"]["Enums"]["payment_provider"]
          provider_id: string | null
          purpose: Database["public"]["Enums"]["payment_purpose"]
          reference: string
          related_entity_id: string | null
          related_entity_type: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          user_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json
          method: Database["public"]["Enums"]["payment_method"]
          paid_at?: string | null
          provider: Database["public"]["Enums"]["payment_provider"]
          provider_id?: string | null
          purpose: Database["public"]["Enums"]["payment_purpose"]
          reference: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json
          method?: Database["public"]["Enums"]["payment_method"]
          paid_at?: string | null
          provider?: Database["public"]["Enums"]["payment_provider"]
          provider_id?: string | null
          purpose?: Database["public"]["Enums"]["payment_purpose"]
          reference?: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          bank_account_name: string
          bank_account_number: string
          bank_name: string
          id: number
          platform_fee_percent: number
          updated_at: string
        }
        Insert: {
          bank_account_name?: string
          bank_account_number?: string
          bank_name?: string
          id?: number
          platform_fee_percent?: number
          updated_at?: string
        }
        Update: {
          bank_account_name?: string
          bank_account_number?: string
          bank_name?: string
          id?: number
          platform_fee_percent?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_credential_proofs: {
        Row: {
          created_at: string
          credential_details: Json
          credential_type: string
          expires_at: string | null
          id: string
          issuer_name: string
          latest_anchor_proof_id: string | null
          proof_hash: string
          provider_id: string
          source_reference: string | null
          updated_at: string
          verification_status: string
          verified_at: string | null
        }
        Insert: {
          created_at?: string
          credential_details?: Json
          credential_type: string
          expires_at?: string | null
          id?: string
          issuer_name: string
          latest_anchor_proof_id?: string | null
          proof_hash: string
          provider_id: string
          source_reference?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          credential_details?: Json
          credential_type?: string
          expires_at?: string | null
          id?: string
          issuer_name?: string
          latest_anchor_proof_id?: string | null
          proof_hash?: string
          provider_id?: string
          source_reference?: string | null
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provider_credential_proofs_latest_anchor_proof_id_fkey"
            columns: ["latest_anchor_proof_id"]
            isOneToOne: false
            referencedRelation: "trust_anchor_proofs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_credential_proofs_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_facility_affiliations: {
        Row: {
          created_at: string
          facility_id: string
          id: string
          identifier_system: string
          identifier_value: string | null
          provider_id: string
          provider_user_id: string
          relationship_metadata: Json
          role_title: string | null
          trust_status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          facility_id: string
          id?: string
          identifier_system?: string
          identifier_value?: string | null
          provider_id: string
          provider_user_id: string
          relationship_metadata?: Json
          role_title?: string | null
          trust_status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          facility_id?: string
          id?: string
          identifier_system?: string
          identifier_value?: string | null
          provider_id?: string
          provider_user_id?: string
          relationship_metadata?: Json
          role_title?: string | null
          trust_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_facility_affiliations_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "healthcare_facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_facility_affiliations_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_payouts: {
        Row: {
          created_at: string
          gross_amount: number
          id: string
          net_amount: number
          notes: string | null
          paid_at: string | null
          payment_id: string
          payout_method: string | null
          payout_reference: string | null
          platform_fee: number
          provider_id: string
          status: Database["public"]["Enums"]["payout_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          gross_amount: number
          id?: string
          net_amount: number
          notes?: string | null
          paid_at?: string | null
          payment_id: string
          payout_method?: string | null
          payout_reference?: string | null
          platform_fee: number
          provider_id: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          gross_amount?: number
          id?: string
          net_amount?: number
          notes?: string | null
          paid_at?: string | null
          payment_id?: string
          payout_method?: string | null
          payout_reference?: string | null
          platform_fee?: number
          provider_id?: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_payouts_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_payouts_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_ratings: {
        Row: {
          created_at: string
          id: string
          provider_identifier: string
          rating: number
          review_text: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          provider_identifier: string
          rating: number
          review_text?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          provider_identifier?: string
          rating?: number
          review_text?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_referrals: {
        Row: {
          created_at: string
          id: string
          patient_name: string
          patient_notes: string | null
          patient_phone: string | null
          reason: string
          receiving_provider_id: string
          referring_provider_id: string
          status: string
          tracking_token: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          patient_name: string
          patient_notes?: string | null
          patient_phone?: string | null
          reason: string
          receiving_provider_id: string
          referring_provider_id: string
          status?: string
          tracking_token?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          patient_name?: string
          patient_notes?: string | null
          patient_phone?: string | null
          reason?: string
          receiving_provider_id?: string
          referring_provider_id?: string
          status?: string
          tracking_token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_referrals_receiving_provider_id_fkey"
            columns: ["receiving_provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_referrals_referring_provider_id_fkey"
            columns: ["referring_provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_services: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          duration_minutes: number | null
          id: string
          is_active: boolean
          price: number | null
          provider_id: string
          service_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          price?: number | null
          provider_id: string
          service_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          price?: number | null
          provider_id?: string
          service_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_settings: {
        Row: {
          created_at: string
          custom_prompt: string | null
          default_language: string | null
          facility_address: string | null
          facility_name: string | null
          id: string
          provider_id: string
          specialty: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_prompt?: string | null
          default_language?: string | null
          facility_address?: string | null
          facility_name?: string | null
          id?: string
          provider_id: string
          specialty?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_prompt?: string | null
          default_language?: string | null
          facility_address?: string | null
          facility_name?: string | null
          id?: string
          provider_id?: string
          specialty?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      providers: {
        Row: {
          address: string
          available_hours: Json | null
          created_at: string
          full_name: string
          id: string
          latitude: number | null
          license_url: string | null
          longitude: number | null
          nin: string
          phone_number: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          updated_at: string
          user_id: string
          verification_notes: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        Insert: {
          address: string
          available_hours?: Json | null
          created_at?: string
          full_name: string
          id?: string
          latitude?: number | null
          license_url?: string | null
          longitude?: number | null
          nin: string
          phone_number: string
          provider_type: Database["public"]["Enums"]["provider_type"]
          updated_at?: string
          user_id: string
          verification_notes?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          address?: string
          available_hours?: Json | null
          created_at?: string
          full_name?: string
          id?: string
          latitude?: number | null
          license_url?: string | null
          longitude?: number | null
          nin?: string
          phone_number?: string
          provider_type?: Database["public"]["Enums"]["provider_type"]
          updated_at?: string
          user_id?: string
          verification_notes?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          total_earned: number
          total_paid_out: number
          updated_at: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          total_earned?: number
          total_paid_out?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          total_earned?: number
          total_paid_out?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_signups: {
        Row: {
          amount_paid: number
          commission_amount: number
          commission_paid: boolean
          created_at: string
          id: string
          is_fully_paid: boolean
          plan_type: string | null
          referral_code_id: string
          referred_name: string | null
          referred_user_id: string
          updated_at: string
        }
        Insert: {
          amount_paid?: number
          commission_amount?: number
          commission_paid?: boolean
          created_at?: string
          id?: string
          is_fully_paid?: boolean
          plan_type?: string | null
          referral_code_id: string
          referred_name?: string | null
          referred_user_id: string
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          commission_amount?: number
          commission_paid?: boolean
          created_at?: string
          id?: string
          is_fully_paid?: boolean
          plan_type?: string | null
          referral_code_id?: string
          referred_name?: string | null
          referred_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_signups_referral_code_id_fkey"
            columns: ["referral_code_id"]
            isOneToOne: false
            referencedRelation: "referral_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          notes: string | null
          referral_id: string
          status: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          referral_id: string
          status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          referral_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_status_history_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "provider_referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_auto_deductions: {
        Row: {
          amount: number
          created_at: string
          frequency: string
          goal_id: string
          id: string
          is_active: boolean
          last_run_at: string | null
          next_run_at: string
          total_deducted: number
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          frequency?: string
          goal_id: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string
          total_deducted?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          frequency?: string
          goal_id?: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string
          total_deducted?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_auto_deductions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: true
            referencedRelation: "savings_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_goals: {
        Row: {
          category: string
          created_at: string
          deadline: string | null
          icon: string | null
          id: string
          saved_amount: number
          status: string
          target_amount: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          deadline?: string | null
          icon?: string | null
          id?: string
          saved_amount?: number
          status?: string
          target_amount?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          deadline?: string | null
          icon?: string | null
          id?: string
          saved_amount?: number
          status?: string
          target_amount?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trust_anchor_proofs: {
        Row: {
          anchor_adapter: string
          anchor_network: string
          anchor_status: Database["public"]["Enums"]["anchor_status"]
          anchored_at: string | null
          anchored_metadata: Json
          block_reference: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          hash_value: string
          id: string
          proof_kind: Database["public"]["Enums"]["anchor_proof_kind"]
          transaction_ref: string | null
          updated_at: string
        }
        Insert: {
          anchor_adapter?: string
          anchor_network?: string
          anchor_status?: Database["public"]["Enums"]["anchor_status"]
          anchored_at?: string | null
          anchored_metadata?: Json
          block_reference?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          hash_value: string
          id?: string
          proof_kind: Database["public"]["Enums"]["anchor_proof_kind"]
          transaction_ref?: string | null
          updated_at?: string
        }
        Update: {
          anchor_adapter?: string
          anchor_network?: string
          anchor_status?: Database["public"]["Enums"]["anchor_status"]
          anchored_at?: string | null
          anchored_metadata?: Json
          block_reference?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          hash_value?: string
          id?: string
          proof_kind?: Database["public"]["Enums"]["anchor_proof_kind"]
          transaction_ref?: string | null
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
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          description: string | null
          dot_reference: string | null
          id: string
          metadata: Json | null
          recipient_account_no: string | null
          recipient_bank_code: string | null
          recipient_name: string | null
          reference: string | null
          status: string
          type: string
          wallet_id: string
        }
        Insert: {
          amount: number
          balance_after?: number
          created_at?: string
          description?: string | null
          dot_reference?: string | null
          id?: string
          metadata?: Json | null
          recipient_account_no?: string | null
          recipient_bank_code?: string | null
          recipient_name?: string | null
          reference?: string | null
          status?: string
          type: string
          wallet_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          description?: string | null
          dot_reference?: string | null
          id?: string
          metadata?: Json | null
          recipient_account_no?: string | null
          recipient_bank_code?: string | null
          recipient_name?: string | null
          reference?: string | null
          status?: string
          type?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          dot_account_id: number | null
          dot_account_no: string | null
          dot_external_id: string | null
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          dot_account_id?: number | null
          dot_account_no?: string | null
          dot_external_id?: string | null
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          dot_account_id?: number | null
          dot_account_no?: string | null
          dot_external_id?: string | null
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_delivery_log: {
        Row: {
          appointment_id: string
          created_at: string
          delivered_at: string | null
          delivery_status: string
          event_type: string
          id: string
          partner_id: string
          payload: Json
          response_body: string | null
          response_status: number | null
          retry_count: number
        }
        Insert: {
          appointment_id: string
          created_at?: string
          delivered_at?: string | null
          delivery_status?: string
          event_type: string
          id?: string
          partner_id: string
          payload?: Json
          response_body?: string | null
          response_status?: number | null
          retry_count?: number
        }
        Update: {
          appointment_id?: string
          created_at?: string
          delivered_at?: string | null
          delivery_status?: string
          event_type?: string
          id?: string
          partner_id?: string
          payload?: Json
          response_body?: string | null
          response_status?: number | null
          retry_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "webhook_delivery_log_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "api_partners"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      find_nearby_providers: {
        Args: {
          max_distance_km?: number
          patient_lat: number
          patient_lng: number
          provider_type_filter?: string
        }
        Returns: {
          address: string
          distance_km: number
          full_name: string
          id: string
          phone_number: string
          provider_type: string
        }[]
      }
      has_active_ehr_consent: {
        Args: {
          _facility_id?: string
          _patient_id: string
          _provider_user_id: string
          _resource_type?: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      provider_has_appointment_with_patient: {
        Args: { _patient_id: string; _provider_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      anchor_proof_kind:
        | "record_hash"
        | "consent_receipt"
        | "access_log"
        | "provider_credential"
      anchor_status: "pending" | "anchored" | "failed" | "simulated"
      app_role: "admin" | "moderator" | "user" | "super_admin"
      appointment_status:
        | "pending"
        | "confirmed"
        | "completed"
        | "cancelled"
        | "rescheduled"
        | "no_show"
      dot_hmo_coverage: "individual" | "family"
      dot_hmo_payment_status:
        | "pending_payment"
        | "paid"
        | "cancelled"
        | "failed"
      dot_hmo_plan: "coral" | "emerald" | "beryl" | "diamond"
      ehr_action:
        | "create"
        | "update"
        | "read"
        | "verify"
        | "share"
        | "revoke"
        | "anchor"
        | "break_glass"
      ehr_consent_status: "active" | "revoked" | "expired" | "pending"
      payment_method: "card" | "wallet" | "bank"
      payment_provider: "paystack" | "imisipay" | "dot_bank" | "manual"
      payment_purpose:
        | "appointment"
        | "marketplace_service"
        | "hmo_enrollment"
        | "confam_plan"
        | "wallet_topup"
        | "other"
      payment_status: "pending" | "paid" | "failed" | "refunded" | "cancelled"
      payout_status: "queued" | "processing" | "paid" | "failed"
      provider_type:
        | "doctor"
        | "caregiver"
        | "hospital"
        | "lab"
        | "pharmacy"
        | "chemist"
        | "others"
      verification_status: "pending" | "approved" | "rejected"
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
      anchor_proof_kind: [
        "record_hash",
        "consent_receipt",
        "access_log",
        "provider_credential",
      ],
      anchor_status: ["pending", "anchored", "failed", "simulated"],
      app_role: ["admin", "moderator", "user", "super_admin"],
      appointment_status: [
        "pending",
        "confirmed",
        "completed",
        "cancelled",
        "rescheduled",
        "no_show",
      ],
      dot_hmo_coverage: ["individual", "family"],
      dot_hmo_payment_status: [
        "pending_payment",
        "paid",
        "cancelled",
        "failed",
      ],
      dot_hmo_plan: ["coral", "emerald", "beryl", "diamond"],
      ehr_action: [
        "create",
        "update",
        "read",
        "verify",
        "share",
        "revoke",
        "anchor",
        "break_glass",
      ],
      ehr_consent_status: ["active", "revoked", "expired", "pending"],
      payment_method: ["card", "wallet", "bank"],
      payment_provider: ["paystack", "imisipay", "dot_bank", "manual"],
      payment_purpose: [
        "appointment",
        "marketplace_service",
        "hmo_enrollment",
        "confam_plan",
        "wallet_topup",
        "other",
      ],
      payment_status: ["pending", "paid", "failed", "refunded", "cancelled"],
      payout_status: ["queued", "processing", "paid", "failed"],
      provider_type: [
        "doctor",
        "caregiver",
        "hospital",
        "lab",
        "pharmacy",
        "chemist",
        "others",
      ],
      verification_status: ["pending", "approved", "rejected"],
    },
  },
} as const
