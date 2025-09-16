import { useState, useEffect } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";
import { Clock, Trophy, Zap, ArrowRight, Users } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiClient } from "../utils/api";

interface Question {
  id: string;
  text: string;
  image?: string;
  answers: string[];
  correctIndex: number;
  timeLimit: number;
  explanation?: string;
}

interface GameScreenProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  timeRemaining: number;
  playerScore: number;
  playerStreak: number;
  isHost?: boolean;
  onAnswer?: (answerIndex: number, timeToAnswer?: number) => void;
  onNextQuestion?: () => void;
  showResults?: boolean;
  selectedAnswer?: number;
  gameId?: string;
  currentPlayer?: any;
  players?: any[];
  onShowLeaderboard?: () => void;
}

const ANSWER_COLORS = [
  { bg: "bg-red-500 hover:bg-red-600", text: "text-white", symbol: "▲" },
  { bg: "bg-blue-500 hover:bg-blue-600", text: "text-white", symbol: "◆" },
  { bg: "bg-yellow-500 hover:bg-yellow-600", text: "text-white", symbol: "●" },
  { bg: "bg-green-500 hover:bg-green-600", text: "text-white", symbol: "■" }
];

export function GameScreen({
  question,
  questionNumber,
  totalQuestions,
  timeRemaining,
  playerScore,
  playerStreak,
  isHost = false,
  onAnswer,
  onNextQuestion,
  showResults = false,
  selectedAnswer,
  gameId,
  currentPlayer,
  players = [],
  onShowLeaderboard
}: GameScreenProps) {
  const [answered, setAnswered] = useState(false);
  const [answerStartTime, setAnswerStartTime] = useState<number>(Date.now());
  const [localTimeRemaining, setLocalTimeRemaining] = useState(timeRemaining);
  
  const progressPercent = ((question.timeLimit - localTimeRemaining) / question.timeLimit) * 100;

  // Local countdown timer
  useEffect(() => {
    setLocalTimeRemaining(timeRemaining);
    
    if (localTimeRemaining > 0 && !showResults) {
      const timer = setInterval(() => {
        setLocalTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(timer);
    }
  }, [timeRemaining, showResults]);

  // Get timer color based on remaining time
  const getTimerColor = () => {
    if (localTimeRemaining <= 5) return 'text-red-400 animate-pulse';
    if (localTimeRemaining <= 10) return 'text-orange-400';
    return 'text-white';
  };

  const handleAnswer = async (index: number) => {
    if (answered) return;
    
    const timeToAnswer = (Date.now() - answerStartTime) / 1000;
    setAnswered(true);

    try {
      if (gameId && currentPlayer) {
        // Submit answer to backend
        const response = await apiClient.submitAnswer(gameId, {
          playerId: currentPlayer.id,
          questionIndex: questionNumber - 1,
          answerIndex: index,
          timeToAnswer
        });

        if (response.success) {
          console.log('Answer submitted:', response.data);
        }
      }
      
      // Call parent handler
      if (onAnswer) {
        onAnswer(index, timeToAnswer);
      }
    } catch (error) {
      console.error('Failed to submit answer:', error);
      // Still call parent handler for local fallback
      if (onAnswer) {
        onAnswer(index, timeToAnswer);
      }
    }
  };

  useEffect(() => {
    setAnswered(false);
    setAnswerStartTime(Date.now());
  }, [question.id]);

  // Poll for game state updates (for students)
  useEffect(() => {
    if (isHost || !gameId) return;

    const pollInterval = setInterval(async () => {
      try {
        const response = await apiClient.getGameSession(gameId);
        if (response.success && response.data) {
          if (response.data.status === 'finished') {
            // Game ended - this should trigger parent state change
            clearInterval(pollInterval);
          }
          // Parent component should handle question changes
        }
      } catch (error) {
        console.error('Error polling game state:', error);
      }
    }, 1000); // Poll every second during gameplay

    return () => clearInterval(pollInterval);
  }, [isHost, gameId]);

  if (isHost) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600 p-4">
        <div className="max-w-6xl mx-auto">
          {/* Prominent Countdown Timer */}
          <div className="text-center mb-6">
            <motion.div 
              className={`text-8xl font-mono ${getTimerColor()} mb-2`}
              key={localTimeRemaining}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.2 }}
            >
              {localTimeRemaining}
            </motion.div>
            <div className="text-white/80 text-lg">секунд осталось</div>
          </div>

          {/* Header */}
          <div className="flex justify-between items-center mb-8 text-white">
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="text-lg px-4 py-2">
                Вопрос {questionNumber} из {totalQuestions}
              </Badge>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                <span className="text-lg">{players.length} игроков</span>
              </div>
            </div>
            <Progress value={(questionNumber / totalQuestions) * 100} className="w-48" />
          </div>

          {/* Question */}
          <Card className="mb-8">
            <CardContent className="p-8 text-center">
              <h2 className="text-3xl mb-6">{question.text}</h2>
              {question.image && (
                <img 
                  src={question.image} 
                  alt="Question" 
                  className="max-w-md mx-auto rounded-lg shadow-lg"
                />
              )}
            </CardContent>
          </Card>

          {/* Answers Grid */}
          <div className="grid grid-cols-2 gap-6 mb-8">
            {question.answers.map((answer, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className={`
                  ${ANSWER_COLORS[index].bg} 
                  ${showResults && index === question.correctIndex ? 'ring-4 ring-white' : ''}
                  ${showResults && selectedAnswer === index && index !== question.correctIndex ? 'opacity-50' : ''}
                  transition-all duration-300
                `}>
                  <CardContent className="p-6 text-center">
                    <div className="text-6xl mb-4">{ANSWER_COLORS[index].symbol}</div>
                    <div className="text-white text-xl">{answer}</div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Teacher Controls */}
          <div className="text-center">
            {!showResults && localTimeRemaining === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4"
              >
                <Button 
                  onClick={onShowLeaderboard} 
                  size="lg" 
                  className="bg-white text-primary hover:bg-gray-100 mr-4"
                >
                  <Trophy className="w-5 h-5 mr-2" />
                  Показать результаты
                </Button>
              </motion.div>
            )}
            
            {showResults && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {questionNumber < totalQuestions ? (
                  <Button onClick={onNextQuestion} size="lg" className="bg-white text-primary hover:bg-gray-100">
                    <ArrowRight className="w-5 h-5 mr-2" />
                    Следующий вопрос
                  </Button>
                ) : (
                  <Button onClick={onNextQuestion} size="lg" className="bg-green-600 hover:bg-green-700 text-white">
                    <Trophy className="w-5 h-5 mr-2" />
                    Завершить игру
                  </Button>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Player view (mobile)
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600 p-4 flex flex-col">
      {/* Countdown Timer */}
      <div className="text-center mb-4">
        <motion.div 
          className={`text-6xl font-mono ${getTimerColor()}`}
          key={localTimeRemaining}
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          {localTimeRemaining}
        </motion.div>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center mb-4 text-white">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5" />
          <span className="text-lg">{playerScore.toLocaleString()}</span>
          {playerStreak > 0 && (
            <Badge className="bg-orange-500">
              <Zap className="w-3 h-3 mr-1" />
              {playerStreak}
            </Badge>
          )}
        </div>
        <Badge variant="secondary" className="text-sm">
          {questionNumber} / {totalQuestions}
        </Badge>
      </div>

      <div className="text-center text-white mb-4">
        <div className="text-sm opacity-80">Question {questionNumber} of {totalQuestions}</div>
        <Progress value={progressPercent} className="w-full mt-2" />
      </div>

      {/* Question preview */}
      <Card className="mb-4 opacity-90">
        <CardContent className="p-4 text-center">
          <div className="text-sm text-muted-foreground truncate">{question.text}</div>
        </CardContent>
      </Card>

      {/* Answer Buttons */}
      <div className="flex-1 grid grid-cols-2 gap-4">
        {question.answers.map((answer, index) => (
          <motion.div
            key={index}
            whileTap={{ scale: 0.95 }}
            className="h-full"
          >
            <Button
              onClick={() => handleAnswer(index)}
              disabled={answered}
              className={`
                w-full h-full min-h-[120px] flex flex-col items-center justify-center gap-2
                ${ANSWER_COLORS[index].bg} ${ANSWER_COLORS[index].text}
                ${answered && selectedAnswer === index ? 'ring-4 ring-white' : ''}
                disabled:opacity-75
              `}
            >
              <div className="text-4xl">{ANSWER_COLORS[index].symbol}</div>
              <div className="text-sm text-center px-2 leading-tight">{answer}</div>
            </Button>
          </motion.div>
        ))}
      </div>

      {/* Feedback */}
      <AnimatePresence>
        {answered && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="mt-4 text-center text-white"
          >
            <div className="text-lg">
              {selectedAnswer === question.correctIndex ? "Correct! ✅" : "Incorrect ❌"}
            </div>
            {question.explanation && (
              <div className="text-sm mt-2 opacity-90">{question.explanation}</div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}