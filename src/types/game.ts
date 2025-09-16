export type Screen = 'home' | 'teacher-auth' | 'teacher-dashboard' | 'create-quiz' | 'game-lobby' | 'game-screen' | 'join-game' | 'leaderboard' | 'question-leaderboard' | 'game-history' | 'session-analytics';
export type UserRole = 'teacher' | 'student' | null;

export interface UserData {
  id: string;
  email: string;
  name: string;
  school?: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  questionsCount: number;
  estimatedTime: number;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
  questions: Question[];
}

export interface Question {
  id: string;
  text: string;
  image?: string;
  answers: string[];
  correctIndex: number;
  timeLimit: number;
  explanation?: string;
}

export interface Player {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  correctAnswers: number;
  totalAnswers: number;
  averageTime: number;
  streak: number;
  joinedAt: number;
  lastAnswerCorrect?: boolean;
  lastAnswerTime?: number;
  lastAnswerIndex?: number;
}

export interface SyncState {
  isConnected: boolean;
  isReconnecting: boolean;
  lastSyncTime: Date;
  syncErrors: number;
}

export interface StudentSession {
  currentPlayer: Player;
  gameId: string;
  gamePin: string;
  currentQuiz: Quiz | null;
  userRole: 'student';
  timestamp: number;
  currentScreen: Screen;
}

export interface GameSessionData {
  gameId: string;
  quizId: string;
  quizTitle: string;
  playersCount: number;
  duration: number;
  averageScore: number;
  topScore: number;
  difficulty: Quiz['difficulty'];
  questionsCount: number;
  players: Player[];
}