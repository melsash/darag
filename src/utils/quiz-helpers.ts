import { Quiz, Question } from '../types/game';

// Get questions from current quiz with fallback to mock questions
export function getQuizQuestions(quiz?: Quiz | null): Question[] {
  console.log('🔍 getQuizQuestions called:', {
    hasQuiz: !!quiz,
    quizTitle: quiz?.title,
    hasQuestions: !!(quiz?.questions),
    questionsLength: quiz?.questions?.length || 0,
    firstQuestionText: quiz?.questions?.[0]?.text?.substring(0, 50)
  });
  
  if (quiz && quiz.questions && Array.isArray(quiz.questions) && quiz.questions.length > 0) {
    // Validate questions structure
    const validQuestions = quiz.questions.filter(q => 
      q && 
      typeof q === 'object' && 
      q.text && 
      typeof q.text === 'string' && 
      q.answers && 
      Array.isArray(q.answers) && 
      q.answers.length >= 2 &&
      q.answers.every(answer => answer && typeof answer === 'string') &&
      typeof q.correctIndex === 'number' &&
      q.correctIndex >= 0 &&
      q.correctIndex < q.answers.length
    );
    
    if (validQuestions.length > 0) {
      if (validQuestions.length !== quiz.questions.length) {
        console.warn(`⚠️ Some questions were invalid. Using ${validQuestions.length}/${quiz.questions.length} valid questions`);
      }
      console.log('✅ Returning valid quiz questions:', validQuestions.length);
      return validQuestions;
    } else {
      console.warn('⚠️ All questions were invalid, using fallback');
    }
  }
  
  console.log('⚠️ Using fallback mock questions - quiz has no questions');
  return getFallbackQuestions();
}

// Fallback mock questions for development/testing
export function getFallbackQuestions(): Question[] {
  return [
    {
      id: "1",
      text: "Какая столица Казахстана?",
      answers: ["Алматы", "Нур-Султан", "Шымкент", "Актобе"],
      correctIndex: 1,
      timeLimit: 30,
      explanation: "Нур-Султан (теперь Астана) является столицей с 1997 года."
    },
    {
      id: "2", 
      text: "Какой язык программирования известен своей простотой?",
      answers: ["C++", "Python", "Assembly", "Java"],
      correctIndex: 1,
      timeLimit: 25,
      explanation: "Python разработан для простоты и читаемости."
    },
    {
      id: "3",
      text: "Сколько будет 2 + 2?",
      answers: ["3", "4", "5", "6"],
      correctIndex: 1,
      timeLimit: 20,
      explanation: "Основная арифметика: 2 + 2 = 4"
    }
  ];
}

// Validate a single question
export function validateQuestion(question: any): question is Question {
  return question && 
         typeof question === 'object' &&
         question.id &&
         question.text && 
         typeof question.text === 'string' &&
         question.answers && 
         Array.isArray(question.answers) && 
         question.answers.length >= 2 &&
         question.answers.every((answer: any) => answer && typeof answer === 'string') &&
         typeof question.correctIndex === 'number' &&
         question.correctIndex >= 0 &&
         question.correctIndex < question.answers.length &&
         typeof question.timeLimit === 'number' &&
         question.timeLimit > 0;
}

// Validate quiz structure
export function validateQuiz(quiz: any): quiz is Quiz {
  return quiz &&
         typeof quiz === 'object' &&
         quiz.id &&
         quiz.title &&
         typeof quiz.title === 'string' &&
         quiz.title.trim() &&
         quiz.questions &&
         Array.isArray(quiz.questions) &&
         quiz.questions.length > 0 &&
         quiz.questions.every(validateQuestion);
}

// Calculate quiz statistics
export function calculateQuizStats(quiz: Quiz) {
  const questions = getQuizQuestions(quiz);
  const totalTimeLimit = questions.reduce((sum, q) => sum + (q.timeLimit || 30), 0);
  const averageTimeLimit = questions.length > 0 ? Math.floor(totalTimeLimit / questions.length) : 30;
  const estimatedDuration = Math.ceil(questions.length * 0.5); // minutes
  
  return {
    totalQuestions: questions.length,
    totalTimeLimit,
    averageTimeLimit,
    estimatedDuration,
    hasExplanations: questions.some(q => q.explanation),
    hasImages: questions.some(q => q.image),
  };
}

// Generate a unique question ID
export function generateQuestionId(): string {
  return `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Generate a unique quiz ID
export function generateQuizId(isLocal: boolean = false): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9);
  return isLocal ? `local_${timestamp}_${random}` : `${timestamp}_${random}`;
}

// Check if a quiz is stored locally
export function isLocalQuiz(quizId: string): boolean {
  return quizId.startsWith('local_') || /^\d{13}$/.test(quizId);
}

// Format time duration
export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} сек`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return remainingSeconds > 0 ? `${minutes} мин ${remainingSeconds} сек` : `${minutes} мин`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return minutes > 0 ? `${hours} ч ${minutes} мин` : `${hours} ч`;
  }
}

// Format score with proper locale
export function formatScore(score: number): string {
  return score.toLocaleString('ru-RU');
}

// Calculate points for an answer
export function calculateAnswerPoints(
  isCorrect: boolean,
  timeToAnswer: number,
  timeLimit: number,
  basePoints: number = 1000
): number {
  if (!isCorrect) return 0;
  
  const speedBonus = Math.max(0, (timeLimit - timeToAnswer) / timeLimit);
  return Math.floor(basePoints * (0.5 + 0.5 * speedBonus));
}

// Determine difficulty color
export function getDifficultyColor(difficulty: Quiz['difficulty']): string {
  switch (difficulty) {
    case 'Easy':
      return 'text-green-600 bg-green-100';
    case 'Medium':
      return 'text-orange-600 bg-orange-100';
    case 'Hard':
      return 'text-red-600 bg-red-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
}

// Generate game PIN
export function generateGamePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Validate game PIN
export function validateGamePin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}