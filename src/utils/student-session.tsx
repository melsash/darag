import { apiClient } from './api';

export interface StudentSessionData {
  gameId: string;
  gamePin: string;
  playerId: string;
  playerName: string;
  playerAvatar: string;
  quizId: string;
  quizTitle: string;
  currentQuestionIndex: number;
  answers: Record<number, any>;
  score: number;
  isConnected: boolean;
  lastActivity: string;
  sessionStartTime: string;
}

const STORAGE_KEY = 'dara_student_session';
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

export class StudentSessionManager {
  private static instance: StudentSessionManager;
  private sessionData: StudentSessionData | null = null;
  private listeners: Array<(session: StudentSessionData | null) => void> = [];

  static getInstance(): StudentSessionManager {
    if (!StudentSessionManager.instance) {
      StudentSessionManager.instance = new StudentSessionManager();
    }
    return StudentSessionManager.instance;
  }

  private constructor() {
    this.loadSessionFromStorage();
    this.setupActivityTracking();
  }

  // Load session from localStorage on initialization
  private loadSessionFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const sessionData = JSON.parse(stored);
        
        // Check if session is still valid (not expired)
        if (this.isSessionValid(sessionData)) {
          this.sessionData = sessionData;
          console.log('Student session restored from storage:', sessionData);
        } else {
          console.log('Student session expired, clearing storage');
          this.clearSession();
        }
      }
    } catch (error) {
      console.error('Failed to load student session from storage:', error);
      this.clearSession();
    }
  }

  // Check if session is still valid (not expired)
  private isSessionValid(sessionData: StudentSessionData): boolean {
    const lastActivity = new Date(sessionData.lastActivity).getTime();
    const now = Date.now();
    return (now - lastActivity) < SESSION_TIMEOUT;
  }

  // Save session to localStorage
  private saveSessionToStorage(): void {
    if (this.sessionData) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.sessionData));
      } catch (error) {
        console.error('Failed to save student session to storage:', error);
      }
    }
  }

  // Update last activity timestamp
  private updateLastActivity(): void {
    if (this.sessionData) {
      this.sessionData.lastActivity = new Date().toISOString();
      this.saveSessionToStorage();
    }
  }

  // Setup activity tracking to update last activity
  private setupActivityTracking(): void {
    // Update activity on user interactions
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    const updateActivity = () => {
      this.updateLastActivity();
    };

    events.forEach(event => {
      document.addEventListener(event, updateActivity, { passive: true });
    });

    // Update activity every 30 seconds as fallback
    setInterval(() => {
      if (this.sessionData) {
        this.updateLastActivity();
      }
    }, 30000);
  }

  // Create new session
  createSession(sessionData: Omit<StudentSessionData, 'lastActivity' | 'sessionStartTime'>): void {
    this.sessionData = {
      ...sessionData,
      lastActivity: new Date().toISOString(),
      sessionStartTime: new Date().toISOString(),
    };
    this.saveSessionToStorage();
    this.notifyListeners();
    console.log('New student session created:', this.sessionData);
  }

  // Update session data
  updateSession(updates: Partial<StudentSessionData>): void {
    if (this.sessionData) {
      this.sessionData = {
        ...this.sessionData,
        ...updates,
        lastActivity: new Date().toISOString(),
      };
      this.saveSessionToStorage();
      this.notifyListeners();
    }
  }

  // Get current session
  getSession(): StudentSessionData | null {
    return this.sessionData;
  }

  // Check if session exists
  hasSession(): boolean {
    return this.sessionData !== null && this.isSessionValid(this.sessionData);
  }

  // Clear session
  clearSession(): void {
    this.sessionData = null;
    localStorage.removeItem(STORAGE_KEY);
    this.notifyListeners();
    console.log('Student session cleared');
  }

  // Add listener for session changes
  addListener(listener: (session: StudentSessionData | null) => void): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // Notify all listeners
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.sessionData);
      } catch (error) {
        console.error('Error in session listener:', error);
      }
    });
  }

  // Validate session with server
  async validateSession(): Promise<boolean> {
    if (!this.sessionData) {
      return false;
    }

    try {
      // Check if game still exists and is active
      const response = await apiClient.get(`/games/${this.sessionData.gameId}`);
      
      if (response.ok) {
        const gameData = await response.json();
        
        // Check if player is still in the game
        const playerExists = gameData.players?.some(
          (player: any) => player.id === this.sessionData!.playerId
        );

        if (playerExists) {
          // Update session with fresh data
          this.updateSession({
            isConnected: true,
          });
          return true;
        } else {
          console.log('Player not found in game, clearing session');
          this.clearSession();
          return false;
        }
      } else {
        console.log('Game not found or inactive, clearing session');
        this.clearSession();
        return false;
      }
    } catch (error) {
      console.error('Failed to validate session:', error);
      // Keep session for now, but mark as disconnected
      this.updateSession({ isConnected: false });
      return false;
    }
  }

  // Restore session (validate and reconnect)
  async restoreSession(): Promise<boolean> {
    if (!this.hasSession()) {
      return false;
    }

    console.log('Attempting to restore student session...');
    
    const isValid = await this.validateSession();
    
    if (isValid) {
      console.log('Student session restored successfully');
      return true;
    } else {
      console.log('Failed to restore student session');
      return false;
    }
  }

  // Get session summary for debugging
  getSessionSummary(): any {
    if (!this.sessionData) {
      return { hasSession: false };
    }

    return {
      hasSession: true,
      gameId: this.sessionData.gameId,
      gamePin: this.sessionData.gamePin,
      playerName: this.sessionData.playerName,
      quizTitle: this.sessionData.quizTitle,
      currentQuestion: this.sessionData.currentQuestionIndex + 1,
      totalAnswers: Object.keys(this.sessionData.answers).length,
      score: this.sessionData.score,
      isConnected: this.sessionData.isConnected,
      sessionDuration: Date.now() - new Date(this.sessionData.sessionStartTime).getTime(),
      lastActivity: this.sessionData.lastActivity,
    };
  }
}

// Export singleton instance
export const studentSessionManager = StudentSessionManager.getInstance();

// Helper functions
export const saveStudentAnswer = (questionIndex: number, answer: any): void => {
  const session = studentSessionManager.getSession();
  if (session) {
    const answers = { ...session.answers, [questionIndex]: answer };
    studentSessionManager.updateSession({ answers });
  }
};

export const updateStudentScore = (score: number): void => {
  const session = studentSessionManager.getSession();
  if (session) {
    studentSessionManager.updateSession({ score });
  }
};

export const updateCurrentQuestion = (questionIndex: number): void => {
  const session = studentSessionManager.getSession();
  if (session) {
    studentSessionManager.updateSession({ currentQuestionIndex: questionIndex });
  }
};

export const isStudentSessionActive = (): boolean => {
  return studentSessionManager.hasSession();
};

export const getStudentSession = (): StudentSessionData | null => {
  return studentSessionManager.getSession();
};

export const clearStudentSession = (): void => {
  studentSessionManager.clearSession();
};