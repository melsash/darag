import { useCallback } from 'react';
import { StudentSession } from '../types/game';

const STUDENT_SESSION_KEY = 'daraGame_studentSession';
const MAX_SESSION_AGE = 24 * 60 * 60 * 1000; // 24 hours

export function useStudentSession() {
  const saveStudentSession = useCallback((sessionData: Omit<StudentSession, 'userRole' | 'timestamp'>) => {
    try {
      const studentSession: StudentSession = {
        ...sessionData,
        userRole: 'student',
        timestamp: Date.now(),
      };
      localStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(studentSession));
      console.log('✅ Student session saved');
    } catch (error) {
      console.error('❌ Failed to save student session:', error);
    }
  }, []);

  const loadStudentSession = useCallback((): StudentSession | null => {
    try {
      const savedSession = localStorage.getItem(STUDENT_SESSION_KEY);
      if (savedSession) {
        const session = JSON.parse(savedSession) as StudentSession;
        
        // Check if session is not too old
        if (Date.now() - session.timestamp < MAX_SESSION_AGE) {
          return session;
        } else {
          console.log('🕐 Student session expired, clearing...');
          clearStudentSession();
        }
      }
    } catch (error) {
      console.error('❌ Failed to load student session:', error);
      clearStudentSession();
    }
    return null;
  }, []);

  const clearStudentSession = useCallback(() => {
    try {
      localStorage.removeItem(STUDENT_SESSION_KEY);
      console.log('🗑️ Student session cleared');
    } catch (error) {
      console.error('❌ Failed to clear student session:', error);
    }
  }, []);

  const checkStudentSession = useCallback((): StudentSession | null => {
    const savedSession = loadStudentSession();
    if (savedSession) {
      console.log('🔍 Found saved student session');
      return savedSession;
    }
    return null;
  }, [loadStudentSession]);

  return {
    saveStudentSession,
    loadStudentSession,
    clearStudentSession,
    checkStudentSession,
  };
}