/**
 * Supabase database schema types for GROVE.
 * These mirror the Supabase Postgres table schemas.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      commitments: {
        Row: {
          id: string
          on_chain_address: string
          creator: string
          title: string
          description: string
          category: string
          frequency: string
          duration_days: number
          start_date: string
          end_date: string
          check_in_deadline_hour: number
          stake_sol: string
          stake_usdc: string
          total_stake_usd_equivalent: number
          slash_destination: string
          charity_address: string | null
          slash_percent_per_miss: number
          pod_size: number
          required_approvals: number
          status: string
          total_check_ins_required: number
          completed_check_ins: number
          missed_check_ins: number
          current_streak: number
          longest_streak: number
          skr_reward_per_checkin: string
          pending_skr_reward: string
          proof_requirements: string
          created_at: string
        }
        Insert: {
          id?: string
          on_chain_address: string
          creator: string
          title: string
          description: string
          category: string
          frequency: string
          duration_days: number
          start_date: string
          end_date: string
          check_in_deadline_hour: number
          stake_sol?: string
          stake_usdc?: string
          total_stake_usd_equivalent?: number
          slash_destination: string
          charity_address?: string | null
          slash_percent_per_miss: number
          pod_size: number
          required_approvals: number
          status: string
          total_check_ins_required: number
          completed_check_ins?: number
          missed_check_ins?: number
          current_streak?: number
          longest_streak?: number
          skr_reward_per_checkin: string
          pending_skr_reward: string
          proof_requirements: string
          created_at?: string
        }
        Update: {
          id?: string
          on_chain_address?: string
          creator?: string
          title?: string
          description?: string
          category?: string
          frequency?: string
          duration_days?: number
          start_date?: string
          end_date?: string
          check_in_deadline_hour?: number
          stake_sol?: string
          stake_usdc?: string
          total_stake_usd_equivalent?: number
          slash_destination?: string
          charity_address?: string | null
          slash_percent_per_miss?: number
          pod_size?: number
          required_approvals?: number
          status?: string
          total_check_ins_required?: number
          completed_check_ins?: number
          missed_check_ins?: number
          current_streak?: number
          longest_streak?: number
          skr_reward_per_checkin?: string
          pending_skr_reward?: string
          proof_requirements?: string
          created_at?: string
        }
        Relationships: []
      }
      check_in_records: {
        Row: {
          id: string
          on_chain_address: string
          commitment_id: string
          commitment_address: string
          creator: string
          check_in_number: number
          scheduled_date: string
          submitted_at: string | null
          proof_media_uri: string | null
          proof_media_type: string | null
          proof_note: string | null
          status: string
          approvals_received: number
          rejections_received: number
          verification_deadline: string
          tx_signature: string | null
        }
        Insert: {
          id?: string
          on_chain_address: string
          commitment_id: string
          commitment_address: string
          creator: string
          check_in_number: number
          scheduled_date: string
          submitted_at?: string | null
          proof_media_uri?: string | null
          proof_media_type?: string | null
          proof_note?: string | null
          status: string
          approvals_received?: number
          rejections_received?: number
          verification_deadline: string
          tx_signature?: string | null
        }
        Update: {
          id?: string
          on_chain_address?: string
          commitment_id?: string
          commitment_address?: string
          creator?: string
          check_in_number?: number
          scheduled_date?: string
          submitted_at?: string | null
          proof_media_uri?: string | null
          proof_media_type?: string | null
          proof_note?: string | null
          status?: string
          approvals_received?: number
          rejections_received?: number
          verification_deadline?: string
          tx_signature?: string | null
        }
        Relationships: []
      }
      verification_votes: {
        Row: {
          id: string
          check_in_record_id: string
          voter: string
          vote: string
          rejection_reason: string | null
          tx_signature: string
          voted_at: string
        }
        Insert: {
          id?: string
          check_in_record_id: string
          voter: string
          vote: string
          rejection_reason?: string | null
          tx_signature: string
          voted_at?: string
        }
        Update: {
          id?: string
          check_in_record_id?: string
          voter?: string
          vote?: string
          rejection_reason?: string | null
          tx_signature?: string
          voted_at?: string
        }
        Relationships: []
      }
      pod_members: {
        Row: {
          id: string
          commitment_id: string
          member_wallet: string
          display_name: string | null
          avatar_uri: string | null
          role: string
          invite_accepted_at: string | null
          trust_score: number
          total_verifications: number
          correct_verifications: number
          joined_at: string
        }
        Insert: {
          id?: string
          commitment_id: string
          member_wallet: string
          display_name?: string | null
          avatar_uri?: string | null
          role: string
          invite_accepted_at?: string | null
          trust_score?: number
          total_verifications?: number
          correct_verifications?: number
          joined_at?: string
        }
        Update: {
          id?: string
          commitment_id?: string
          member_wallet?: string
          display_name?: string | null
          avatar_uri?: string | null
          role?: string
          invite_accepted_at?: string | null
          trust_score?: number
          total_verifications?: number
          correct_verifications?: number
          joined_at?: string
        }
        Relationships: []
      }
      pod_invites: {
        Row: {
          id: string
          commitment_id: string
          invited_by: string
          invited_wallet: string
          status: string
          expires_at: string
          created_at: string
        }
        Insert: {
          id?: string
          commitment_id: string
          invited_by: string
          invited_wallet: string
          status: string
          expires_at: string
          created_at?: string
        }
        Update: {
          id?: string
          commitment_id?: string
          invited_by?: string
          invited_wallet?: string
          status?: string
          expires_at?: string
          created_at?: string
        }
        Relationships: []
      }
      slash_events: {
        Row: {
          id: string
          commitment_id: string
          check_in_record_id: string
          slashed_wallet: string
          slash_amount_sol: string
          slash_amount_usdc: string
          destination_type: string
          destination_address: string
          tx_signature: string
          occurred_at: string
        }
        Insert: {
          id?: string
          commitment_id: string
          check_in_record_id: string
          slashed_wallet: string
          slash_amount_sol: string
          slash_amount_usdc: string
          destination_type: string
          destination_address: string
          tx_signature: string
          occurred_at?: string
        }
        Update: {
          id?: string
          commitment_id?: string
          check_in_record_id?: string
          slashed_wallet?: string
          slash_amount_sol?: string
          slash_amount_usdc?: string
          destination_type?: string
          destination_address?: string
          tx_signature?: string
          occurred_at?: string
        }
        Relationships: []
      }
      skr_reward_entries: {
        Row: {
          id: string
          wallet: string
          amount_skr: string
          commitment_id: string
          commitment_title: string
          source: string
          tx_signature: string | null
          earned_at: string
          claimed: boolean
        }
        Insert: {
          id?: string
          wallet: string
          amount_skr: string
          commitment_id: string
          commitment_title: string
          source: string
          tx_signature?: string | null
          earned_at?: string
          claimed?: boolean
        }
        Update: {
          id?: string
          wallet?: string
          amount_skr?: string
          commitment_id?: string
          commitment_title?: string
          source?: string
          tx_signature?: string | null
          earned_at?: string
          claimed?: boolean
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          wallet: string
          display_name: string | null
          avatar_uri: string | null
          bio: string | null
          total_commitments: number
          completed_commitments: number
          total_skr_earned: string
          created_at: string
        }
        Insert: {
          wallet: string
          display_name?: string | null
          avatar_uri?: string | null
          bio?: string | null
          total_commitments?: number
          completed_commitments?: number
          total_skr_earned?: string
          created_at?: string
        }
        Update: {
          wallet?: string
          display_name?: string | null
          avatar_uri?: string | null
          bio?: string | null
          total_commitments?: number
          completed_commitments?: number
          total_skr_earned?: string
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
