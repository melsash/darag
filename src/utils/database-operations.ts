import { supabase } from './supabase/client';
import { Database } from '../types/database';
import { DaraStudent, ThinkingStyleResult } from '../types/dara-id';

type Student = Database['public']['Tables']['students']['Row'];
type StudentInsert = Database['public']['Tables']['students']['Insert'];
type StudentUpdate = Database['public']['Tables']['students']['Update'];

type QuizHistory = Database['public']['Tables']['quiz_history']['Row'];
type QuizHistoryInsert = Database['public']['Tables']['quiz_history']['Insert'];

type GameSession = Database['public']['Tables']['game_sessions']['Row'];
type GameSessionInsert = Database['public']['Tables']['game_sessions']['Insert'];
type GameSessionUpdate = Database['public']['Tables']['game_sessions']['Update'];

type GameParticipant = Database['public']['Tables']['game_participants']['Row'];
type GameParticipantInsert = Database['public']['Tables']['game_participants']['Insert'];
type GameParticipantUpdate = Database['public']['Tables']['game_participants']['Update'];

// Student operations
export class StudentService {
  // Create a new student
  static async createStudent(studentData: {
    daraId: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: 'male' | 'female' | 'other';
    school: string;
    phoneNumber: string;
    passcode: string;
    thinkingStyle: ThinkingStyleResult;
    avatarType: string;
    avatarUrl?: string;
  }): Promise<{ success: boolean; data?: Student; error?: string }> {
    try {
      const insertData: StudentInsert = {
        dara_id: studentData.daraId,
        first_name: studentData.firstName,
        last_name: studentData.lastName,
        date_of_birth: studentData.dateOfBirth,
        gender: studentData.gender,
        school: studentData.school,
        phone_number: studentData.phoneNumber,
        passcode: studentData.passcode,
        thinking_style: studentData.thinkingStyle,
        avatar_type: studentData.avatarType,
        avatar_url: studentData.avatarUrl || null,
        coins: 0
      };

      const { data, error } = await supabase
        .from('students')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error creating student:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error creating student:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Get student by Dara ID
  static async getStudentByDaraId(daraId: string): Promise<{ success: boolean; data?: Student; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('dara_id', daraId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return { success: false, error: 'Student not found' };
        }
        console.error('Error getting student:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error getting student:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Authenticate student
  static async authenticateStudent(daraId: string, passcode: string): Promise<{ success: boolean; data?: Student; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('dara_id', daraId)
        .eq('passcode', passcode)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return { success: false, error: 'Invalid Dara ID or passcode' };
        }
        console.error('Error authenticating student:', error);
        return { success: false, error: error.message };
      }

      // Update last active time
      await supabase
        .from('students')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', data.id);

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error authenticating student:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Update student
  static async updateStudent(id: string, updates: StudentUpdate): Promise<{ success: boolean; data?: Student; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('students')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating student:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error updating student:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Get student quiz history
  static async getStudentQuizHistory(studentId: string): Promise<{ success: boolean; data?: QuizHistory[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('quiz_history')
        .select('*')
        .eq('student_id', studentId)
        .order('completed_at', { ascending: false });

      if (error) {
        console.error('Error getting quiz history:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (error) {
      console.error('Unexpected error getting quiz history:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Add quiz to history
  static async addQuizToHistory(quizData: {
    studentId: string;
    quizId: string;
    quizTitle: string;
    score: number;
    totalQuestions: number;
    correctAnswers: number;
    timeSpent: number;
  }): Promise<{ success: boolean; data?: QuizHistory; error?: string }> {
    try {
      const insertData: QuizHistoryInsert = {
        student_id: quizData.studentId,
        quiz_id: quizData.quizId,
        quiz_title: quizData.quizTitle,
        score: quizData.score,
        total_questions: quizData.totalQuestions,
        correct_answers: quizData.correctAnswers,
        time_spent: quizData.timeSpent
      };

      const { data, error } = await supabase
        .from('quiz_history')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error adding quiz to history:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error adding quiz to history:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }
}

// Game session operations
export class GameSessionService {
  // Create a new game session
  static async createGameSession(sessionData: {
    quizId: string;
    quizTitle?: string;
    teacherId: string;
    maxParticipants?: number;
  }): Promise<{ success: boolean; data?: GameSession; error?: string }> {
    try {
      const gamePin = Math.floor(100000 + Math.random() * 900000).toString();
      
      const insertData: GameSessionInsert = {
        game_pin: gamePin,
        quiz_id: sessionData.quizId,
        quiz_title: sessionData.quizTitle || null,
        teacher_id: sessionData.teacherId,
        max_participants: sessionData.maxParticipants || 100
      };

      const { data, error } = await supabase
        .from('game_sessions')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error creating game session:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error creating game session:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Get game session by PIN
  static async getGameSessionByPin(gamePin: string): Promise<{ success: boolean; data?: GameSession; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('game_pin', gamePin)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return { success: false, error: 'Game not found' };
        }
        console.error('Error getting game session:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error getting game session:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Update game session
  static async updateGameSession(id: string, updates: GameSessionUpdate): Promise<{ success: boolean; data?: GameSession; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('game_sessions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating game session:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error updating game session:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }
}

// Game participant operations
export class GameParticipantService {
  // Add participant to game
  static async addParticipant(participantData: {
    gameSessionId: string;
    studentId: string;
    participantId: string;
  }): Promise<{ success: boolean; data?: GameParticipant; error?: string }> {
    try {
      const insertData: GameParticipantInsert = {
        game_session_id: participantData.gameSessionId,
        student_id: participantData.studentId,
        participant_id: participantData.participantId
      };

      const { data, error } = await supabase
        .from('game_participants')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error adding participant:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error adding participant:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Get game participants
  static async getGameParticipants(gameSessionId: string): Promise<{ success: boolean; data?: (GameParticipant & { student: Student })[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('game_participants')
        .select(`
          *,
          student:students(*)
        `)
        .eq('game_session_id', gameSessionId);

      if (error) {
        console.error('Error getting game participants:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (error) {
      console.error('Unexpected error getting game participants:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  // Update participant status
  static async updateParticipantStatus(id: string, status: 'connected' | 'disconnected' | 'waiting'): Promise<{ success: boolean; data?: GameParticipant; error?: string }> {
    try {
      const updates: GameParticipantUpdate = {
        status,
        ...(status === 'disconnected' && { left_at: new Date().toISOString() })
      };

      const { data, error } = await supabase
        .from('game_participants')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating participant status:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Unexpected error updating participant status:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }
}

// Helper function to convert database student to DaraStudent
export function convertDbStudentToDaraStudent(dbStudent: Student): DaraStudent {
  return {
    id: dbStudent.id,
    daraId: dbStudent.dara_id,
    firstName: dbStudent.first_name,
    lastName: dbStudent.last_name,
    dateOfBirth: dbStudent.date_of_birth,
    gender: dbStudent.gender,
    school: dbStudent.school,
    phoneNumber: dbStudent.phone_number,
    passcode: dbStudent.passcode,
    thinkingStyle: dbStudent.thinking_style,
    avatarType: dbStudent.avatar_type as any,
    avatarUrl: dbStudent.avatar_url || '',
    coins: dbStudent.coins,
    quizHistory: [], // Will be loaded separately
    createdAt: dbStudent.created_at,
    lastActiveAt: dbStudent.last_active_at
  };
}


