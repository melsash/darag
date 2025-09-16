import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { 
  CheckCircle, 
  XCircle, 
  Clock,
  LogOut 
} from "lucide-react";

interface StudentAnswerFeedbackProps {
  isCorrect: boolean;
  pointsEarned: number;
  selectedAnswer: number;
  correctAnswer: number;
  answerText: string;
  correctAnswerText: string;
  explanation?: string;
  currentPlayer?: any;
  questionNumber: number;
  totalQuestions: number;
  onLeaveGame?: () => void;
}

const ANSWER_COLORS = [
  { bg: "bg-red-500", symbol: "▲", name: "Красный" },
  { bg: "bg-blue-500", symbol: "◆", name: "Синий" },
  { bg: "bg-yellow-500", symbol: "●", name: "Желтый" },
  { bg: "bg-green-500", symbol: "■", name: "Зеленый" },
];

export function StudentAnswerFeedback({
  isCorrect,
  pointsEarned,
  selectedAnswer,
  correctAnswer,
  answerText,
  correctAnswerText,
  explanation,
  currentPlayer,
  questionNumber,
  totalQuestions,
  onLeaveGame
}: StudentAnswerFeedbackProps) {
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false);
  const [showWaitingMessage, setShowWaitingMessage] = useState(false);

  // Show correct answer after initial feedback for wrong answers
  useEffect(() => {
    if (!isCorrect) {
      const timer = setTimeout(() => {
        setShowCorrectAnswer(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isCorrect]);

  // Show waiting message after correct answer is shown (or immediately for correct answers)
  useEffect(() => {
    const delay = isCorrect ? 1000 : 2000; // 1s for correct, 2s for wrong (after correct answer shows)
    const timer = setTimeout(() => {
      setShowWaitingMessage(true);
    }, delay);
    
    return () => clearTimeout(timer);
  }, [isCorrect]);

  // Handle cases where answer index might be null/undefined
  const safeCorrectAnswer = correctAnswer !== null && correctAnswer !== undefined ? correctAnswer : 0;

  const backgroundGradient = isCorrect 
    ? "from-green-50 via-emerald-50 to-teal-50"
    : "from-red-50 via-orange-50 to-yellow-50";

  const feedbackIcon = isCorrect ? (
    <CheckCircle className="w-16 h-16 text-green-500" />
  ) : (
    <XCircle className="w-16 h-16 text-red-500" />
  );

  const feedbackTitle = isCorrect ? "Correct" : "Wrong";
  const feedbackColor = isCorrect ? "text-green-600" : "text-red-600";

  return (
    <div className={`min-h-screen bg-gradient-to-br ${backgroundGradient} flex flex-col items-center justify-center p-6 relative`}>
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

      {/* Progress indicator */}
      <div className="absolute top-4 right-4">
        <Badge variant="secondary" className="px-3 py-1">
          {questionNumber} / {totalQuestions}
        </Badge>
      </div>

      <div className="max-w-md w-full">
        {/* Main Feedback */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", duration: 0.6 }}
          className="text-center mb-8"
        >
          {/* Feedback Icon with Animation */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="flex justify-center mb-6"
          >
            {feedbackIcon}
          </motion.div>

          {/* Feedback Text */}
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className={`text-4xl font-bold mb-8 ${feedbackColor}`}
          >
            {feedbackTitle}
          </motion.h1>
        </motion.div>

        {/* Show correct answer for wrong answers */}
        <AnimatePresence>
          {!isCorrect && showCorrectAnswer && (
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="mb-8"
            >
              <div className="bg-white rounded-xl p-6 shadow-sm border text-center">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <div className={`w-10 h-10 ${ANSWER_COLORS[safeCorrectAnswer].bg} rounded-lg flex items-center justify-center text-white text-xl font-bold`}>
                    {ANSWER_COLORS[safeCorrectAnswer].symbol}
                  </div>
                </div>
                <div className="text-sm text-muted-foreground mb-1">Correct answer:</div>
                <div className="font-medium text-green-600 text-lg">
                  {correctAnswerText}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Waiting Message */}
        <AnimatePresence>
          {showWaitingMessage && (
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6 border border-purple-200 text-center"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="w-8 h-8 mx-auto mb-3"
              >
                <Clock className="w-8 h-8 text-purple-600" />
              </motion.div>
              <div className="text-lg font-medium text-purple-800">
                Waiting for teacher to switch to the next question...
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}