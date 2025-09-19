// Dara ID System Types

export interface DaraStudent {
  id: string;
  daraId: string; // Phone number as Dara ID
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  school: string;
  phoneNumber: string;
  passcode: string;
  thinkingStyle: ThinkingStyle;
  avatar: AvatarType;
  coins: number;
  quizHistory: QuizHistoryEntry[];
  createdAt: string;
  lastActiveAt: string;
}

export interface ThinkingStyle {
  creative: number; // 0-5 points
  analytical: number; // 0-4 points
  practical: number; // 0-4 points
  philosophical: number; // 0-5 points
  dominantStyle: 'creative' | 'analytical' | 'practical' | 'philosophical';
  avatarType: AvatarType;
}

export type AvatarType = 
  | 'creative-dreamer'    // Креативный мечтатель
  | 'logical-explorer'    // Логический исследователь
  | 'practical-experimenter' // Практик-экспериментатор
  | 'philosopher-thinker'; // Философ-мыслитель

export interface QuizHistoryEntry {
  id: string;
  gameId: string;
  quizTitle: string;
  subject: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  coinsEarned: number;
  completedAt: string;
  thinkingStyleUsed: AvatarType;
}

export interface ThinkingStyleQuestion {
  id: number;
  text: string;
  type: 'choice' | 'yesno';
  options?: {
    text: string;
    value: string;
    points: {
      creative?: number;
      analytical?: number;
      practical?: number;
      philosophical?: number;
    };
  }[];
  points: {
    creative?: number;
    analytical?: number;
    practical?: number;
    philosophical?: number;
  };
}

export interface StudentRegistrationData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  school: string;
  phoneNumber: string;
  passcode: string;
}

export interface ThinkingStyleAnswers {
  [questionId: number]: string | boolean;
}

export interface DaraIdLoginData {
  daraId: string; // Phone number
  passcode: string;
}


