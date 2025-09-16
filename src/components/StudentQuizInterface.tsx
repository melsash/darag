import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Clock, Trophy, Zap, Users, Crown, Timer, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { StudentAnswerFeedback } from "./StudentAnswerFeedback";
import { StudentSessionRestore } from "./StudentSessionRestore";

import { apiClient } from "../utils/api";
import { 
  studentSessionManager, 
  saveStudentAnswer, 
  updateStudentScore, 
  updateCurrentQuestion,
  StudentSessionData 
} from "../utils/student-session";

interface Question {
  id: string;
  text: string;
  image?: string;
  answers: string[];
  correctIndex: number;
  timeLimit: number;
  explanation?: string;
}

type StudentGamePhase =
  | "waiting-for-start"    // Ожидание старта игры от учителя
  | "waiting-for-question" // Ожидание следующего вопроса от учителя  
  | "question-active"      // Активный вопрос с таймером
  | "answered"             // Ответил, ожидание действий учителя
  | "show-leaderboard";    // Показ лидерборда

interface StudentQuizInterfaceProps {
  question: Question | null;
  questionNumber: number;
  totalQuestions: number;
  timeRemaining: number;
  playerScore: number;
  playerStreak: number;
  gameId?: string;
  currentPlayer?: any;
  onAnswer?: (
    answerIndex: number,
    timeToAnswer?: number,
  ) => void;
  isWaitingForNext?: boolean;
  hasAnsweredCurrentQuestion?: boolean;
  onLeaveGame?: () => void;
}

const ANSWER_COLORS = [
  {
    bg: "bg-red-500 hover:bg-red-600 active:bg-red-700",
    text: "text-white",
    symbol: "▲",
    accent: "border-red-300",
    glow: "shadow-red-200",
  },
  {
    bg: "bg-blue-500 hover:bg-blue-600 active:bg-blue-700",
    text: "text-white",
    symbol: "◆",
    accent: "border-blue-300",
    glow: "shadow-blue-200",
  },
  {
    bg: "bg-yellow-500 hover:bg-yellow-600 active:bg-yellow-700",
    text: "text-white",
    symbol: "●",
    accent: "border-yellow-300",
    glow: "shadow-yellow-200",
  },
  {
    bg: "bg-green-500 hover:bg-green-600 active:bg-green-700",
    text: "text-white",
    symbol: "■",
    accent: "border-green-300",
    glow: "shadow-green-200",
  },
];

export function StudentQuizInterface({
  question,
  questionNumber,
  totalQuestions,
  timeRemaining,
  playerScore,
  playerStreak,
  gameId,
  currentPlayer,
  onAnswer,
  isWaitingForNext = false,
  hasAnsweredCurrentQuestion = false,
  onLeaveGame,
}: StudentQuizInterfaceProps) {
  // Session restore state
  const [showSessionRestore, setShowSessionRestore] = useState(false);
  const [isRestoringSession, setIsRestoringSession] = useState(false);

  // Initialize state variables first
  const [gamePhase, setGamePhase] = useState<StudentGamePhase>(() => {
    console.log('🎓 StudentQuizInterface: Initial phase determination:', {
      hasQuestion: !!question,
      questionId: question?.id,
      hasText: !!question?.text,
      hasAnswers: !!question?.answers,
      answersLength: question?.answers?.length || 0,
      isWaitingForNext,
      questionNumber
    });
    
    // More robust initial phase detection
    if (!question || !question.text || !question.answers || question.answers.length === 0) {
      console.log('🎓 Initial phase: waiting-for-question (missing data)');
      return "waiting-for-question";
    }
    
    if (isWaitingForNext) {
      const phase = questionNumber === 1 ? "waiting-for-start" : "waiting-for-question";
      console.log(`🎓 Initial phase: ${phase} (waiting for teacher)`);
      return phase;
    } else {
      // Teacher has activated the question
      console.log('🎓 Initial phase: question-active (teacher ready)');
      return "question-active";
    }
  });
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answerStartTime, setAnswerStartTime] = useState<number>(Date.now());
  const [showFeedback, setShowFeedback] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [currentQuestionId, setCurrentQuestionId] = useState<string>("");
  const [lastQuestionNumber, setLastQuestionNumber] = useState<number>(0);

  // Enhanced debug logging (now after state initialization)
  try {
    console.log('🎓 StudentQuizInterface render:', {
      questionExists: !!question,
      questionId: question?.id,
      questionText: question?.text?.substring(0, 50) + (question?.text ? '...' : 'undefined'),
      questionNumber,
      totalQuestions,
      timeRemaining,
      isWaitingForNext,
      gamePhase,
      playerScore,
      hasCurrentPlayer: !!currentPlayer,
      gameId,
      answerCount: question?.answers?.length || 0,
      selectedAnswer,
      timestamp: new Date().toISOString()
    });
  } catch (logError) {
    console.warn('Error in debug logging:', logError);
  }

  // Enhanced safety checks with better fallback screens
  if (!question) {
    console.log('StudentQuizInterface: No question data - showing loading screen');
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 flex flex-col items-center justify-center p-6 relative">
        {/* Leave Game Button */}
        {onLeaveGame && (
          <div className="absolute top-4 left-4 z-50">
            <Button
              onClick={onLeaveGame}
              variant="ghost"
              size="sm"
              className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выйти
            </Button>
          </div>
        )}
        
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          {/* Animated waiting icon */}
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
            <motion.div
              animate={{ rotate: 360, scale: [1, 1.1, 1] }}
              transition={{
                rotate: { duration: 3, repeat: Infinity, ease: "linear" },
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
              }}
            >
              <Clock className="w-8 h-8 text-blue-600" />
            </motion.div>
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-blue-300"
              animate={{ scale: [1, 1.5], opacity: [0.8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
            />
          </div>

          <motion.h3
            className="text-xl mb-3"
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            Синхронизация с учителем
          </motion.h3>
          <p className="text-muted-foreground">
            Загружаем данные вопроса {questionNumber}. Пожалуйста, подождите...
          </p>
          
          {/* Debug info in development */}
          {process.env.NODE_ENV === 'development' && (
            <div className="mt-4 text-xs text-gray-500 bg-white/50 rounded p-2">
              Debug: QuestionNumber={questionNumber}, GameId={gameId}, Waiting={isWaitingForNext ? 'Yes' : 'No'}
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  if (!question.text || !question.answers || question.answers.length === 0) {
    console.warn('StudentQuizInterface: Invalid question structure - showing sync screen:', {
      hasText: !!question.text,
      hasAnswers: !!question.answers,
      answersLength: question.answers?.length || 0,
      questionId: question.id,
      questionNumber
    });
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-100 via-yellow-100 to-amber-100 flex flex-col items-center justify-center p-6">
        {/* Leave Game Button */}
        {onLeaveGame && (
          <div className="absolute top-4 left-4 z-50">
            <Button
              onClick={onLeaveGame}
              variant="ghost"
              size="sm"
              className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выйти
            </Button>
          </div>
        )}
        
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          {/* Animated waiting icon */}
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
            <motion.div
              animate={{ rotate: 360, scale: [1, 1.1, 1] }}
              transition={{
                rotate: { duration: 3, repeat: Infinity, ease: "linear" },
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
              }}
            >
              <Clock className="w-8 h-8 text-orange-600" />
            </motion.div>
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-orange-300"
              animate={{ scale: [1, 1.5], opacity: [0.8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
            />
          </div>

          <motion.h3
            className="text-xl mb-3"
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            Подготовка вопроса
          </motion.h3>
          <p className="text-muted-foreground">
            Учитель готовит вопрос {questionNumber}. Ожидайте...
          </p>
        </motion.div>
      </div>
    );
  }

  // Additional validation for answer options - but more forgiving
  if (question.answers.some(answer => !answer || typeof answer !== 'string' || answer.trim() === '')) {
    console.warn('StudentQuizInterface: Some answer options are invalid - filtering them:', question.answers);
    // Try to filter out invalid answers instead of showing error
    const validAnswers = question.answers.filter(answer => answer && typeof answer === 'string' && answer.trim() !== '');
    
    if (validAnswers.length < 2) {
      // If we don't have at least 2 valid answers, show waiting screen
      return (
        <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-rose-100 flex flex-col items-center justify-center p-6">
          {/* Leave Game Button */}
          {onLeaveGame && (
            <div className="absolute top-4 left-4 z-50">
              <Button
                onClick={onLeaveGame}
                variant="ghost"
                size="sm"
                className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Выйти
              </Button>
            </div>
          )}
          
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center max-w-md"
          >
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
              <motion.div
                animate={{ rotate: 360, scale: [1, 1.1, 1] }}
                transition={{
                  rotate: { duration: 3, repeat: Infinity, ease: "linear" },
                  scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                }}
              >
                <Clock className="w-8 h-8 text-purple-600" />
              </motion.div>
            </div>

            <motion.h3
              className="text-xl mb-3"
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              Исправление вопроса
            </motion.h3>
            <p className="text-muted-foreground">
              Учитель исправляет данные вопроса. Ожидайте...
            </p>
          </motion.div>
        </div>
      );
    } else {
      // Use filtered answers but log the issue
      console.warn('StudentQuizInterface: Using filtered answers:', validAnswers);
      question.answers = validAnswers;
    }
  }

  // Check for existing session on component mount
  useEffect(() => {
    const checkExistingSession = async () => {
      if (studentSessionManager.hasSession()) {
        console.log('🎓 Existing student session found, showing restore dialog');
        setShowSessionRestore(true);
      }
    };

    checkExistingSession();
  }, []);

  // Save session data when game state changes
  useEffect(() => {
    if (gameId && currentPlayer && question) {
      const sessionData = {
        gameId,
        gamePin: gameId, // Assuming gameId is the PIN
        playerId: currentPlayer.id,
        playerName: currentPlayer.nickname,
        playerAvatar: currentPlayer.avatar || '',
        quizId: question.id,
        quizTitle: question.text.substring(0, 50),
        currentQuestionIndex: questionNumber - 1,
        answers: {},
        score: playerScore,
        isConnected: true,
        lastActivity: new Date().toISOString(),
        sessionStartTime: new Date().toISOString(),
      };

      studentSessionManager.createSession(sessionData);
    }
  }, [gameId, currentPlayer, question, questionNumber, playerScore]);

  // Save answers when student answers
  useEffect(() => {
    if (selectedAnswer !== null && question) {
      saveStudentAnswer(questionNumber - 1, {
        answerIndex: selectedAnswer,
        questionId: question.id,
        timestamp: new Date().toISOString(),
      });
    }
  }, [selectedAnswer, question, questionNumber]);

  // Update score in session
  useEffect(() => {
    updateStudentScore(playerScore);
  }, [playerScore]);

  // Update current question in session
  useEffect(() => {
    updateCurrentQuestion(questionNumber - 1);
  }, [questionNumber]);

  // Determine the game phase based on props
  useEffect(() => {
    // More robust phase logic to prevent white screens
    console.log('🎓 StudentQuizInterface phase update triggered:', {
      hasQuestion: !!question,
      questionId: question?.id,
      questionText: question?.text?.substring(0, 30),
      hasAnswers: !!question?.answers,
      answersLength: question?.answers?.length || 0,
      isWaitingForNext,
      currentGamePhase: gamePhase,
      questionNumber,
      selectedAnswer,
      currentQuestionId,
      lastQuestionNumber,
      hasCurrentPlayer: !!currentPlayer,
      lastAnswerCorrect: currentPlayer?.lastAnswerCorrect
    });
    
    // Handle null/undefined question gracefully
    if (!question) {
      console.log('🎓 No question data - phase remains waiting-for-question');
      if (gamePhase !== "waiting-for-question") {
        setGamePhase("waiting-for-question");
      }
      return;
    }
    
    // Check for incomplete question data
    if (!question.text || !question.answers || question.answers.length === 0) {
      console.warn('🎓 Incomplete question data - phase remains waiting-for-question');
      if (gamePhase !== "waiting-for-question") {
        setGamePhase("waiting-for-question");
      }
      return;
    }
    
    const isNewQuestion = question.id !== currentQuestionId || questionNumber !== lastQuestionNumber;
    
    // Force reset state when we detect a new question
    if (isNewQuestion) {
      console.log('🎓 New question detected - resetting all answer state:', {
        oldId: currentQuestionId,
        newId: question.id,
        oldQuestionNumber: lastQuestionNumber,
        newQuestionNumber: questionNumber
      });
      
      // Reset all answer-related state immediately
      setSelectedAnswer(null);
      setShowFeedback(false);
      setPointsEarned(0);
      setAnswerStartTime(Date.now());
      setCurrentQuestionId(question.id);
      setLastQuestionNumber(questionNumber);
      
      // Force phase reset to ensure clean state for new question
      if (gamePhase === "answered") {
        console.log('🎓 Forcing phase reset from answered to question-active for new question');
        setGamePhase("question-active");
      }
    }
    
    // Check if player has answered this specific question
    const hasAnsweredCurrentQuestion = !isNewQuestion && (
      selectedAnswer !== null || 
      (currentPlayer?.lastAnswerIndex !== undefined && 
       currentPlayer?.lastAnswerCorrect !== undefined)
    );
    
    // Determine correct phase based on current state
    if (hasAnsweredCurrentQuestion && !isNewQuestion) {
      // Already answered this question - show result and wait for teacher's next action
      console.log('🎓 Setting phase: answered (player has answered this question)', {
        selectedAnswer,
        serverAnswerIndex: currentPlayer?.lastAnswerIndex,
        serverCorrectness: currentPlayer?.lastAnswerCorrect
      });
      setGamePhase("answered");
      setShowFeedback(true);
    } else if (isWaitingForNext) {
      // Teacher hasn't activated the question yet or waiting for next
      if (questionNumber === 1 && gamePhase === "waiting-for-start") {
        // First question - wait for teacher to start
        console.log('🎓 Setting phase: waiting-for-start (first question)');
        setGamePhase("waiting-for-start");
      } else {
        // Waiting for next question or teacher to start
        console.log('🎓 Setting phase: waiting-for-question');
        setGamePhase("waiting-for-question");
      }
    } else {
      // Teacher has activated the question - show the question!
      console.log('🎓 Setting phase: question-active (teacher activated question)', {
        triggerReason: isNewQuestion ? 'new question' : `from ${gamePhase}`,
        questionValid: !!(question.text && question.answers && question.answers.length > 0)
      });
      setGamePhase("question-active");
      
      // Ensure state is clean for new question
      if (isNewQuestion || gamePhase !== "question-active") {
        setSelectedAnswer(null);
        setShowFeedback(false);
        setPointsEarned(0);
        setAnswerStartTime(Date.now());
      }
    }
  }, [question?.id, question?.text, question?.answers?.length, isWaitingForNext, questionNumber, gamePhase, currentQuestionId, lastQuestionNumber, currentPlayer?.lastAnswerIndex, currentPlayer?.lastAnswerCorrect]);

  // Handle time running out (synchronized from backend)
  useEffect(() => {
    if (timeRemaining === 0 && gamePhase === "question-active" && selectedAnswer === null) {
      // Time ran out without answering - go to answered state
      setGamePhase("answered");
      setShowFeedback(true);
    }
  }, [timeRemaining, gamePhase, selectedAnswer]);

  // Answer submission handler
  const handleAnswer = async (index: number) => {
    if (gamePhase !== "question-active" || selectedAnswer !== null || !question) {
      console.log('🎓 Answer blocked:', {
        gamePhase,
        hasSelection: selectedAnswer !== null,
        hasQuestion: !!question
      });
      return;
    }

    const timeToAnswer = (Date.now() - answerStartTime) / 1000;
    setSelectedAnswer(index);
    
    // Calculate points (max 1000, based on speed and correctness) with safety checks
    const isCorrect = question.correctIndex !== undefined && index === question.correctIndex;
    const timeLimit = question.timeLimit || 30;
    const speedBonus = Math.max(0, (timeLimit - timeToAnswer) / timeLimit);
    const points = isCorrect ? Math.floor(1000 * (0.5 + 0.5 * speedBonus)) : 0;
    setPointsEarned(points);

    console.log('🎓 Student answer calculated:', {
      answerIndex: index,
      correctIndex: question.correctIndex,
      isCorrect,
      points,
      timeToAnswer,
      timeLimit
    });

    // Immediately go to answered state and show feedback
    setGamePhase("answered");
    setShowFeedback(true);
    
    console.log('🎓 Student moved to answered phase - showing feedback');

    // Call parent handler first to update App state immediately
    if (onAnswer) {
      console.log('🎓 Calling parent onAnswer handler');
      onAnswer(index, timeToAnswer);
    }

    // Backend submission is secondary and non-blocking
    try {
      if (gameId && currentPlayer) {
        const questionIndex = questionNumber - 1;
        console.log(`🎓 Submitting answer to backend (async): question ${questionIndex}, answer ${index}`);
        
        // Fire and forget - don't block UI
        apiClient.submitAnswer({
          gameId,
          playerId: currentPlayer.id,
          questionIndex,
          answerIndex: index,
          timeToAnswer,
        }).then((response) => {
          if (response.success) {
            console.log("✅ Background answer submission successful:", response.data);
          } else {
            console.warn("⚠️ Background answer submission failed:", response.error);
          }
        }).catch((error) => {
          console.warn("⚠️ Background answer submission error:", error);
        });
      }
    } catch (error) {
      console.warn("⚠️ Background submission setup failed:", error);
    }

    console.log('🎓 Answer handling complete - UI shows feedback immediately');
  };

  // Timer color and effects
  const getTimerColor = () => {
    if (timeRemaining <= 5) return "text-red-500 animate-pulse";
    if (timeRemaining <= 10) return "text-orange-500";
    return "text-blue-600";
  };

  const getTimerBackground = () => {
    if (timeRemaining <= 5) return "bg-red-50 border-red-200 shadow-lg shadow-red-100";
    if (timeRemaining <= 10) return "bg-orange-50 border-orange-200";
    return "bg-blue-50 border-blue-200";
  };

  // Waiting for Game Start Screen  
  if (gamePhase === "waiting-for-start") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-blue-100 to-cyan-100 flex flex-col items-center justify-center p-4 sm:p-6 relative safe-area-inset-x safe-area-inset-y">
        {/* Leave Game Button */}
        {onLeaveGame && (
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-50 safe-area-inset-t safe-area-inset-l">
            <Button
              onClick={onLeaveGame}
              variant="ghost"
              size="sm"
              className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg text-xs sm:text-sm h-8 sm:h-9"
            >
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              Выйти
            </Button>
          </div>
        )}
        
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-xs sm:max-w-md mx-auto"
        >
          {/* Player Avatar and Info */}
          {currentPlayer && (
            <div className="mb-6 sm:mb-8">
              <Avatar className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 sm:mb-4 border-3 sm:border-4 border-white shadow-lg">
                <AvatarFallback className="text-2xl sm:text-3xl bg-white">
                  {currentPlayer.avatar}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-lg sm:text-xl lg:text-2xl mb-2 px-2 leading-tight">
                Привет, {currentPlayer.nickname || currentPlayer.name}!
              </h2>
              <Badge variant="secondary" className="px-2 sm:px-3 py-1 text-sm">
                Готов к игре ✨
              </Badge>
            </div>
          )}

          {/* Animated waiting icon */}
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 relative">
            <motion.div
              animate={{ rotate: 360, scale: [1, 1.1, 1] }}
              transition={{
                rotate: { duration: 3, repeat: Infinity, ease: "linear" },
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
              }}
            >
              <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
            </motion.div>
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-blue-300"
              animate={{ scale: [1, 1.5], opacity: [0.8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
            />
          </div>

          <motion.h3
            className="text-base sm:text-lg lg:text-xl mb-2 sm:mb-3 px-2 leading-tight"
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            Ожидание учителя для старта игры
          </motion.h3>
          <p className="text-sm sm:text-base text-muted-foreground px-4 leading-relaxed">
            Учитель скоро запустит викторину. Будьте готовы!
          </p>
        </motion.div>
      </div>
    );
  }

  // Waiting for Next Question Screen
  if (gamePhase === "waiting-for-question") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex flex-col items-center justify-center p-4 sm:p-6 relative safe-area-inset-x safe-area-inset-y">
        {/* Leave Game Button */}
        {onLeaveGame && (
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-50 safe-area-inset-t safe-area-inset-l">
            <Button
              onClick={onLeaveGame}
              variant="ghost"
              size="sm"
              className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg text-xs sm:text-sm h-8 sm:h-9"
            >
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              Выйти
            </Button>
          </div>
        )}
        
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-xs sm:max-w-md mx-auto"
        >
          {/* Current stats - responsive */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 shadow-sm border">
              <div className="flex items-center justify-center gap-1 sm:gap-2 mb-1">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" />
                <span className="text-xs sm:text-sm text-muted-foreground">Очки</span>
              </div>
              <div className="text-lg sm:text-xl font-bold">{playerScore.toLocaleString()}</div>
            </div>
            <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 shadow-sm border">
              <div className="flex items-center justify-center gap-1 sm:gap-2 mb-1">
                <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
                <span className="text-xs sm:text-sm text-muted-foreground">Серия</span>
              </div>
              <div className="text-lg sm:text-xl font-bold">{playerStreak}</div>
            </div>
          </div>

          {/* Animated waiting icon */}
          <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
            <motion.div
              animate={{ rotate: 360, scale: [1, 1.1, 1] }}
              transition={{
                rotate: { duration: 3, repeat: Infinity, ease: "linear" },
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
              }}
            >
              <Clock className="w-8 h-8 text-indigo-600" />
            </motion.div>
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-indigo-300"
              animate={{ scale: [1, 1.5], opacity: [0.8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
            />
          </div>

          <motion.h3
            className="text-xl mb-3"
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            Ожидание учителя
          </motion.h3>
          <p className="text-muted-foreground">
            Учитель готовит вопрос {questionNumber}. Ожидайте!
          </p>
        </motion.div>
      </div>
    );
  }

  // Show Leaderboard Screen (when teacher shows leaderboard) 
  if (gamePhase === "show-leaderboard") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-100 via-orange-100 to-red-100 flex flex-col items-center justify-center p-6">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Crown className="w-10 h-10 text-yellow-600" />
          </div>
          <h2 className="text-2xl mb-3">Рейтинг игроков</h2>
          <p className="text-muted-foreground">
            Посмотрите результаты и ожидайте следующего вопроса!
          </p>
        </motion.div>
      </div>
    );
  }

  // After answering - show feedback and wait
  if (gamePhase === "answered") {
    // Determine answer correctness - prioritize server data over local calculation
    const isAnswerCorrect = currentPlayer?.lastAnswerCorrect !== undefined 
      ? currentPlayer.lastAnswerCorrect 
      : (question.correctIndex !== undefined && selectedAnswer === question.correctIndex);
    
    // Use server answer index if available, otherwise fall back to local selection
    const answerDisplayIndex = currentPlayer?.lastAnswerIndex !== undefined 
      ? currentPlayer.lastAnswerIndex 
      : selectedAnswer;
    
    // Points are not displayed in the simplified feedback, but still calculated for backend
    let questionPointsEarned = pointsEarned; // Default to local calculation
    
    if (currentPlayer?.lastAnswerCorrect !== undefined && currentPlayer?.lastAnswerTime !== undefined) {
      // Server has provided answer data - recalculate points with server timing
      const serverIsCorrect = currentPlayer.lastAnswerCorrect;
      const serverTimeToAnswer = currentPlayer.lastAnswerTime || 30;
      const timeLimit = question.timeLimit || 30;
      const speedBonus = Math.max(0, (timeLimit - serverTimeToAnswer) / timeLimit);
      questionPointsEarned = serverIsCorrect ? Math.floor(1000 * (0.5 + 0.5 * speedBonus)) : 0;
      
      console.log('🎓 Using server-calculated points:', {
        serverIsCorrect,
        serverTimeToAnswer,
        timeLimit,
        speedBonus,
        questionPointsEarned,
        localPointsEarned: pointsEarned
      });
    } else {
      console.log('🎓 Using local points calculation:', {
        isAnswerCorrect,
        questionPointsEarned
      });
    }
    
    // Get answer texts for feedback
    const selectedAnswerText = question.answers[answerDisplayIndex] || "Нет ответа";
    const correctAnswerText = question.answers[question.correctIndex] || "Неизвестно";
    
    return (
      <StudentAnswerFeedback
        isCorrect={isAnswerCorrect}
        pointsEarned={questionPointsEarned}
        selectedAnswer={answerDisplayIndex}
        correctAnswer={question.correctIndex}
        answerText={selectedAnswerText}
        correctAnswerText={correctAnswerText}
        explanation={question.explanation}
        currentPlayer={currentPlayer}
        questionNumber={questionNumber}
        totalQuestions={totalQuestions}
        onLeaveGame={onLeaveGame}
      />
    );
  }

  // Final safety check before rendering main question interface
  if (!question || !question.text || !question.answers || question.answers.length === 0) {
    console.error('StudentQuizInterface: Critical data missing for main interface, showing fallback');
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-100 via-gray-50 to-white flex flex-col items-center justify-center p-6">
        {onLeaveGame && (
          <div className="absolute top-4 left-4 z-50">
            <Button
              onClick={onLeaveGame}
              variant="ghost"
              size="sm"
              className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выйти
            </Button>
          </div>
        )}
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock className="w-8 h-8 text-gray-600 animate-spin" />
          </div>
          <h3 className="text-xl mb-3">Загрузка данных...</h3>
          <p className="text-muted-foreground">
            Ожидание синхронизации с сервером.
          </p>
        </div>
      </div>
    );
  }
  
  // Main Question Screen - Active Question
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex flex-col relative safe-area-inset-x safe-area-inset-y">
      {/* Leave Game Button */}
      {onLeaveGame && (
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-50 safe-area-inset-t safe-area-inset-l">
          <Button
            onClick={onLeaveGame}
            variant="ghost"
            size="sm"
            className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg text-xs sm:text-sm h-8 sm:h-9"
          >
            <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Выйти
          </Button>
        </div>
      )}
      
      {/* Timer at Top - Responsive */}
      <div className="bg-white border-b border-gray-200 py-4 sm:py-6 px-4">
        <div className="text-center">
          <motion.div
            className={`
              inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full border-3 sm:border-4 
              ${getTimerBackground()} ${getTimerColor()}
            `}
            key={timeRemaining}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
          >
            <Timer className="w-4 h-4 sm:w-6 sm:h-6 mr-1" />
            <span className="text-xl sm:text-2xl font-mono font-bold">{timeRemaining}</span>
          </motion.div>
          
          {/* Progress indicator */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 mt-3 sm:mt-4">
            <Badge variant="secondary" className="px-2 py-1 sm:px-3 text-xs sm:text-sm">
              Вопрос {questionNumber} из {totalQuestions}
            </Badge>
          </div>
        </div>
      </div>

      {/* Question Section - Responsive */}
      <div className="flex-1 flex flex-col p-3 sm:p-4 lg:p-6">
        {/* Question Text */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl sm:rounded-2xl shadow-lg border-2 border-gray-100 p-4 sm:p-6 lg:p-8 mb-4 sm:mb-6 lg:mb-8 text-center"
        >
          <h1 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl leading-tight sm:leading-relaxed font-semibold text-gray-800 mb-3 sm:mb-4">
            {question.text || "Загрузка вопроса..."}
          </h1>
          {question.image && (
            <div className="w-full flex justify-center mt-4 sm:mt-6">
              <img
                src={question.image}
                alt="Question"
                className="max-w-full max-h-48 sm:max-h-64 lg:max-h-80 object-contain rounded-lg sm:rounded-xl shadow-md cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => window.open(question.image, '_blank')}
                title="Нажмите для просмотра в полном размере"
              />
            </div>
          )}
        </motion.div>

        {/* Answer Options - Responsive Grid */}
        <div className="flex-1 min-h-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 lg:gap-6 h-full min-h-[280px] sm:min-h-[300px]">
            {question.answers && question.answers.length > 0 ? question.answers.map((answer, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  delay: index * 0.1,
                  type: "spring",
                  damping: 20,
                  stiffness: 300,
                }}
                className="h-full min-h-[120px] sm:min-h-[140px]"
              >
                <Button
                  onClick={() => handleAnswer(index)}
                  disabled={gamePhase !== "question-active" || timeRemaining === 0 || selectedAnswer !== null || hasAnsweredCurrentQuestion}
                  className={`
                    w-full h-full flex flex-col items-center justify-center gap-2 sm:gap-3 lg:gap-4 p-3 sm:p-4 lg:p-6
                    ${ANSWER_COLORS[index].bg} ${ANSWER_COLORS[index].text}
                    ${selectedAnswer === index ? "ring-4 sm:ring-6 lg:ring-8 ring-white shadow-2xl scale-105 sm:scale-110 z-10 relative" : ""}
                    ${gamePhase === "question-active" && timeRemaining > 0 && selectedAnswer === null
                      ? "shadow-lg sm:shadow-xl hover:shadow-2xl transform hover:scale-105 active:scale-95"
                      : selectedAnswer !== null && selectedAnswer !== index
                        ? "opacity-30 scale-95"
                        : selectedAnswer === null
                          ? "opacity-50 cursor-not-allowed"
                          : ""
                    }
                    transition-all duration-300 sm:duration-500 rounded-xl sm:rounded-2xl border-2 sm:border-3 ${ANSWER_COLORS[index].accent}
                    text-white font-semibold touch-manipulation
                    ${selectedAnswer === index ? "animate-pulse" : ""}
                  `}
                >
                  <div className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold">
                    {ANSWER_COLORS[index].symbol}
                  </div>
                  <div className="text-sm sm:text-base lg:text-lg text-center leading-tight px-2 sm:px-3 line-clamp-3">
                    {answer}
                  </div>
                </Button>
              </motion.div>
            )) : (
              <div className="col-span-full flex items-center justify-center h-full">
                <div className="text-center text-gray-500">
                  <Clock className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-2 animate-spin" />
                  <p className="text-sm sm:text-base">Загрузка вариантов ответов...</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Time's up message - Responsive */}
        <AnimatePresence>
          {timeRemaining === 0 && selectedAnswer === null && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mt-4 sm:mt-6 px-4"
            >
              <div className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-semibold text-base sm:text-lg bg-gray-100 text-gray-700 border-2 border-gray-300">
                <Timer className="w-4 h-4 sm:w-5 sm:h-5" />
                Время вышло!
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Session Restore Modal */}
      <StudentSessionRestore
        isVisible={showSessionRestore}
        onSessionRestored={(sessionData) => {
          console.log('🎓 Session restored:', sessionData);
          setShowSessionRestore(false);
          setIsRestoringSession(false);
          // The session data is already in the session manager
          // The parent component should handle the restoration
        }}
        onNewGame={() => {
          console.log('🎓 Starting new game, clearing session');
          studentSessionManager.clearSession();
          setShowSessionRestore(false);
          if (onLeaveGame) {
            onLeaveGame();
          }
        }}
      />
    </div>
  );
}