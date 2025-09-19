// Database types for Dara ID system
export interface Database {
  public: {
    Tables: {
      students: {
        Row: {
          id: string;
          dara_id: string;
          first_name: string;
          last_name: string;
          date_of_birth: string;
          gender: 'male' | 'female' | 'other';
          school: string;
          phone_number: string;
          passcode: string;
          thinking_style: ThinkingStyleResult;
          avatar_type: string;
          avatar_url: string | null;
          coins: number;
          created_at: string;
          updated_at: string;
          last_active_at: string;
        };
        Insert: {
          id?: string;
          dara_id: string;
          first_name: string;
          last_name: string;
          date_of_birth: string;
          gender: 'male' | 'female' | 'other';
          school: string;
          phone_number: string;
          passcode: string;
          thinking_style: ThinkingStyleResult;
          avatar_type: string;
          avatar_url?: string | null;
          coins?: number;
          created_at?: string;
          updated_at?: string;
          last_active_at?: string;
        };
        Update: {
          id?: string;
          dara_id?: string;
          first_name?: string;
          last_name?: string;
          date_of_birth?: string;
          gender?: 'male' | 'female' | 'other';
          school?: string;
          phone_number?: string;
          passcode?: string;
          thinking_style?: ThinkingStyleResult;
          avatar_type?: string;
          avatar_url?: string | null;
          coins?: number;
          created_at?: string;
          updated_at?: string;
          last_active_at?: string;
        };
      };
      quiz_history: {
        Row: {
          id: string;
          student_id: string;
          quiz_id: string;
          quiz_title: string;
          score: number;
          total_questions: number;
          correct_answers: number;
          time_spent: number;
          completed_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          quiz_id: string;
          quiz_title: string;
          score?: number;
          total_questions?: number;
          correct_answers?: number;
          time_spent?: number;
          completed_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          quiz_id?: string;
          quiz_title?: string;
          score?: number;
          total_questions?: number;
          correct_answers?: number;
          time_spent?: number;
          completed_at?: string;
          created_at?: string;
        };
      };
      game_sessions: {
        Row: {
          id: string;
          game_pin: string;
          quiz_id: string;
          quiz_title: string | null;
          teacher_id: string;
          status: 'waiting' | 'active' | 'completed' | 'cancelled';
          max_participants: number;
          created_at: string;
          started_at: string | null;
          ended_at: string | null;
        };
        Insert: {
          id?: string;
          game_pin: string;
          quiz_id: string;
          quiz_title?: string | null;
          teacher_id: string;
          status?: 'waiting' | 'active' | 'completed' | 'cancelled';
          max_participants?: number;
          created_at?: string;
          started_at?: string | null;
          ended_at?: string | null;
        };
        Update: {
          id?: string;
          game_pin?: string;
          quiz_id?: string;
          quiz_title?: string | null;
          teacher_id?: string;
          status?: 'waiting' | 'active' | 'completed' | 'cancelled';
          max_participants?: number;
          created_at?: string;
          started_at?: string | null;
          ended_at?: string | null;
        };
      };
      game_participants: {
        Row: {
          id: string;
          game_session_id: string;
          student_id: string;
          participant_id: string;
          status: 'connected' | 'disconnected' | 'waiting';
          joined_at: string;
          left_at: string | null;
          final_score: number;
          position: number | null;
        };
        Insert: {
          id?: string;
          game_session_id: string;
          student_id: string;
          participant_id: string;
          status?: 'connected' | 'disconnected' | 'waiting';
          joined_at?: string;
          left_at?: string | null;
          final_score?: number;
          position?: number | null;
        };
        Update: {
          id?: string;
          game_session_id?: string;
          student_id?: string;
          participant_id?: string;
          status?: 'connected' | 'disconnected' | 'waiting';
          joined_at?: string;
          left_at?: string | null;
          final_score?: number;
          position?: number | null;
        };
      };
    };
  };
}

// Re-export types from dara-id.ts
export type { ThinkingStyleResult, AvatarType } from './dara-id';


