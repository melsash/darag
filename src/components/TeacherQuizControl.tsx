import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { Separator } from "./ui/separator";
import { 
  Clock, 
  Users, 
  Trophy, 
  ArrowRight, 
  Play, 
  Pause, 
  CheckCircle,
  Send,
  Target,
  Lightbulb
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GameSyncStatus } from "./GameSyncStatus";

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

interface Player {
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
}

type GamePhase = 'waiting' | 'question-active' | 'show-leaderboard';

interface TeacherQuizControlProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  timeRemaining: number;
  players: Player[];
  gameId: string;
  onNextQuestion: () => void;
  onEndGame: () => void;
  // Sync status props
  isConnected?: boolean;
  isReconnecting?: boolean;
  syncErrors?: number;
  lastSyncTime?: Date;
}

const ANSWER_COLORS = [
  { bg: "bg-red-500", text: "text-white", symbol: "▲", accent: "border-red-500", light: "bg-red-50" },
  { bg: "bg-blue-500", text: "text-white", symbol: "◆", accent: "border-blue-500", light: "bg-blue-50" },
  { bg: "bg-yellow-500", text: "text-white", symbol: "●", accent: "border-yellow-500", light: "bg-yellow-50" },
  { bg: "bg-green-500", text: "text-white", symbol: "■", accent: "border-green-500", light: "bg-green-50" }
];

export function TeacherQuizControl({
  question,
  questionNumber,
  totalQuestions,
  timeRemaining,
  players,
  gameId,
  onNextQuestion,
  onEndGame,
  isConnected = true,
  isReconnecting = false,
  syncErrors = 0,
  lastSyncTime
}: TeacherQuizControlProps) {
  const [gamePhase, setGamePhase] = useState<GamePhase>('question-active');
  const [isPaused, setIsPaused] = useState(false);
  const [answeredPlayers, setAnsweredPlayers] = useState(0);
  
  // Use props timeRemaining directly for synchronization
  const localTimeRemaining = timeRemaining;

  // Reset state when question changes
  useEffect(() => {
    console.log('TeacherQuizControl: Question changed to:', questionNumber, 'Question text:', question?.text);
    setGamePhase('question-active');
    setAnsweredPlayers(0);
    setIsPaused(false);
  }, [questionNumber, question]);

  // Auto-advance to leaderboard when time reaches 0 OR when all players answered
  useEffect(() => {
    if (gamePhase === 'question-active' && (localTimeRemaining === 0 || (answeredPlayers > 0 && answeredPlayers === players.length))) {
      handleAutoAdvanceToLeaderboard();
    }
  }, [localTimeRemaining, gamePhase, answeredPlayers, players.length]);

  const handleAutoAdvanceToLeaderboard = async () => {
    try {
      // Set backend phase to leaderboard for student synchronization
      const response = await apiClient.setGamePhase(gameId, 'leaderboard');
      
      if (response.success) {
        setGamePhase('show-leaderboard');
      } else {
        console.error('Failed to set game phase:', response.error);
        setGamePhase('show-leaderboard');
      }
    } catch (error) {
      console.error('Error setting game phase:', error);
      setGamePhase('show-leaderboard');
    }
  };

  // Get real answer statistics from backend during question
  useEffect(() => {
    if (gamePhase === 'question-active' && gameId) {
      const interval = setInterval(async () => {
        try {
          const response = await apiClient.getQuestionResults(gameId, questionNumber - 1);
          if (response.success && response.data) {
            const answeredCount = response.data.players?.filter(p => p.hasAnswered).length || 0;
            setAnsweredPlayers(answeredCount);
          }
        } catch (error) {
          console.error('Failed to get real-time answer stats:', error);
        }
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [gamePhase, gameId, questionNumber]);

  // Handlers
  // No longer needed - questions start automatically when advancing

  const handleNextQuestion = () => {
    console.log('🎯 TeacherQuizControl.handleNextQuestion called');
    console.log('Current state:', { 
      questionNumber, 
      totalQuestions, 
      gamePhase, 
      gameId,
      hasOnNextQuestionProp: !!onNextQuestion,
      hasOnEndGameProp: !!onEndGame
    });
    
    if (questionNumber < totalQuestions) {
      console.log('✅ Calling parent onNextQuestion to proceed to next question');
      // Update local state immediately for responsive UI
      setGamePhase('question-active');
      // Let the parent handle the backend API call
      onNextQuestion();
    } else {
      console.log('🏁 No more questions, ending game');
      onEndGame();
    }
  };

  const handlePauseResume = () => {
    setIsPaused(!isPaused);
    // In real app: broadcast pause/resume to all students
  };

  const handleEndQuestion = () => {
    console.log('Teacher manually ending question and showing leaderboard');
    handleAutoAdvanceToLeaderboard();
  };

  const getTimerColor = () => {
    if (localTimeRemaining <= 5) return 'text-red-500';
    if (localTimeRemaining <= 10) return 'text-orange-500';
    return 'text-blue-600';
  };

  const progressPercent = question ? ((question.timeLimit - localTimeRemaining) / question.timeLimit) * 100 : 0;
  const participationRate = Math.round((answeredPlayers / players.length) * 100) || 0;

  // Guard against undefined question
  if (!question) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6 relative">
        <div className="max-w-7xl mx-auto flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-lg text-muted-foreground">Загрузка вопроса...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6 relative">

      
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl mb-2">Управление викто��иной</h1>
            <p className="text-muted-foreground">
              Упрощенный поток: "Следующий вопрос" → сразу активен новый вопрос → автопереход к рейтингу
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="px-4 py-2 text-lg">
              Вопрос {questionNumber} из {totalQuestions}
            </Badge>
            <Button 
              onClick={onEndGame} 
              variant="outline"
              className="text-red-600 hover:text-red-700"
            >
              Завершить игру
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Control Panel */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Game Status & Timer */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Состояние игры</CardTitle>
                  <div className="flex items-center gap-4">
                    {gamePhase === 'question-active' && (
                      <div className={`text-4xl font-mono ${getTimerColor()}`}>
                        {localTimeRemaining}с
                      </div>
                    )}
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">Ответили</div>
                      <div className="text-xl font-medium">
                        {answeredPlayers}/{players.length}
                      </div>
                    </div>
                  </div>
                </div>
                
                {gamePhase === 'question-active' && (
                  <Progress value={progressPercent} className="h-3" />
                )}
                
                <div className="flex justify-between text-sm">
                  <Badge variant={
                    gamePhase === 'question-active' ? 'default' : 'secondary'
                  }>
                    {gamePhase === 'question-active' && '▶ Вопрос активен'}
                    {gamePhase === 'show-leaderboard' && '🏆 Рейтинг'}
                  </Badge>
                  <span className="text-muted-foreground">Участие: {participationRate}%</span>
                </div>
              </CardHeader>
            </Card>

            {/* Question Display */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-3">
                  <Target className="w-6 h-6 text-blue-600" />
                  {question.text}
                </CardTitle>
                {question.image && (
                  <div className="w-full flex justify-center mt-4">
                    <img 
                      src={question.image} 
                      alt="Question" 
                      className="max-w-full max-h-64 lg:max-h-80 object-contain rounded-lg shadow-sm cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => window.open(question.image, '_blank')}
                      title="Нажмите для просмотра в полном размере"
                    />
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  {question.answers.map((answer, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-lg border-2 flex items-center gap-3 transition-all bg-gray-50 border-gray-200"
                    >
                      <div className={`
                        w-8 h-8 rounded flex items-center justify-center text-white text-lg font-bold
                        ${ANSWER_COLORS[index].bg}
                      `}>
                        {ANSWER_COLORS[index].symbol}
                      </div>
                      <span className="flex-1 font-medium">{answer}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Teacher Insights - Only show during leaderboard phase */}
            <AnimatePresence>
              {gamePhase === 'show-leaderboard' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Lightbulb className="w-5 h-5 text-yellow-600" />
                        Информация для учителя
                      </CardTitle>
                      <CardDescription>
                        Правильный ответ и пояснение для вопроса {questionNumber}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center gap-3 mb-2">
                            <div className={`
                              w-8 h-8 rounded flex items-center justify-center text-white font-bold
                              ${ANSWER_COLORS[question.correctIndex].bg}
                            `}>
                              {ANSWER_COLORS[question.correctIndex].symbol}
                            </div>
                            <span className="font-medium">Правильный ответ:</span>
                            <span className="font-semibold text-green-700">
                              {question.answers[question.correctIndex]}
                            </span>
                          </div>
                        </div>
                        {question.explanation && (
                          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <h4 className="font-medium text-blue-900 mb-2">Пояснение:</h4>
                            <p className="text-blue-800">{question.explanation}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Control Sidebar */}
          <div className="space-y-6">
            
            {/* Main Game Controls */}
            <Card>
              <CardHeader>
                <CardTitle>Управление игрой</CardTitle>
                <CardDescription>
                  Синхронизируйте экраны всех учеников<br/>
                  <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">
                    Текущая фаза: {gamePhase}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                {/* DEBUG: Always visible next question button for testing */}
                <div className="border-2 border-dashed border-red-300 p-4 bg-red-50 rounded-lg">
                  <p className="text-xs text-red-600 mb-2">🔧 DEBUG: Always visible test buttons</p>
                  <div className="space-y-2">
                    <Button 
                      onClick={() => {
                        console.log('🔴 DEBUG: Force next question button clicked! Current:', questionNumber, 'Total:', totalQuestions);
                        handleNextQuestion();
                      }}
                      className="w-full bg-red-600 hover:bg-red-700 text-xs"
                      size="sm"
                    >
                      🔧 FORCE NEXT QUESTION
                    </Button>
                    <Button 
                      onClick={async () => {
                        console.log('🔍 DEBUG: Checking game state...');
                        try {
                          const response = await apiClient.getGameSession(gameId);
                          console.log('🎮 Current game state:', response.data);
                          alert(`Game State:\nStatus: ${response.data?.status}\nPhase: ${response.data?.currentPhase}\nQuestion: ${response.data?.currentQuestion}\nPlayers: ${response.data?.players?.length || 0}`);
                        } catch (error) {
                          console.error('Error getting game state:', error);
                          alert(`Error: ${error.message}`);
                        }
                      }}
                      className="w-full bg-orange-600 hover:bg-orange-700 text-xs"
                      size="sm"
                    >
                      🔍 CHECK GAME STATE
                    </Button>
                  </div>
                </div>

                {/* Active Question Phase */}
                {gamePhase === 'question-active' && (
                  <>
                    <div className="text-center text-xs text-green-600 mb-2">
                      ✅ АКТИВНАЯ ФАЗА - КНОПКИ ДОСТУПНЫ
                    </div>
                  <div className="text-center space-y-3">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 ${
                      isPaused ? 'bg-orange-100' : 'bg-green-100'
                    }`}>
                      <Clock className={`w-8 h-8 ${isPaused ? 'text-orange-600' : 'text-green-600'}`} />
                    </div>
                    
                    {/* Progress information */}
                    <div className="space-y-2 mb-4">
                      <p className="text-sm text-muted-foreground">
                        {isPaused ? 'Таймер приостановлен для всех' : 'Ученики отвечают на вопрос'}
                      </p>
                      
                      {/* Auto-advance info */}
                      {answeredPlayers === players.length && players.length > 0 ? (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-sm text-green-700 font-medium">
                            ✅ Все ответили! Автопереход к рейтингу...
                          </p>
                        </div>
                      ) : localTimeRemaining <= 5 ? (
                        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                          <p className="text-sm text-orange-700 font-medium">
                            ⏰ Время почти истекло! Автопереход через {localTimeRemaining} сек.
                          </p>
                        </div>
                      ) : (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-blue-700">
                            Автопереход к рейтингу когда все ответят или время истечет
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Button 
                        onClick={handlePauseResume}
                        variant="outline" 
                        className="w-full"
                      >
                        {isPaused ? (
                          <>
                            <Play className="w-4 h-4 mr-2" />
                            Продолжить таймер
                          </>
                        ) : (
                          <>
                            <Pause className="w-4 h-4 mr-2" />
                            Приостановить
                          </>
                        )}
                      </Button>
                      <Button 
                        onClick={handleEndQuestion}
                        variant="outline" 
                        className="w-full text-blue-600 hover:text-blue-700"
                      >
                        <Trophy className="w-4 h-4 mr-2" />
                        Показать рейтинг сейчас
                      </Button>
                      {/* Добавляем кнопку "Следующий вопрос" прямо во время активной фазы */}
                      <Button 
                        onClick={() => {
                          console.log('🟢 Next Question button clicked during ACTIVE phase! Current:', questionNumber, 'Total:', totalQuestions);
                          handleNextQuestion();
                        }}
                        className="w-full bg-green-600 hover:bg-green-700"
                      >
                        {questionNumber < totalQuestions ? (
                          <>
                            <ArrowRight className="w-4 h-4 mr-2" />
                            Следующий вопрос ({questionNumber + 1}/{totalQuestions})
                          </>
                        ) : (
                          <>
                            <Trophy className="w-4 h-4 mr-2" />
                            Завершить игру
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                  </>
                )}

                {/* Leaderboard Phase */}
                {gamePhase === 'show-leaderboard' && (
                  <div className="space-y-4">
                    <div className="text-center text-xs text-blue-600 mb-2">
                      🏆 ФАЗА РЕЙТИНГА - КНОПКА "СЛЕДУЮЩИЙ ВОПРОС" ДОСТУПНА
                    </div>
                    <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Trophy className="w-8 h-8 text-yellow-600" />
                    </div>
                    <p className="text-sm text-muted-foreground text-center mb-4">
                      Ученики видят общий рейтинг. Нажмите для продолжения.
                    </p>
                    
                    {/* Prominent Next Button */}
                    <motion.div
                      initial={{ scale: 0.9 }}
                      animate={{ 
                        scale: [0.9, 1.05, 1],
                        boxShadow: [
                          "0 0 0 0 rgba(59, 130, 246, 0)",
                          "0 0 0 8px rgba(59, 130, 246, 0.2)",
                          "0 0 0 0 rgba(59, 130, 246, 0)"
                        ]
                      }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                    >
                      <Button 
                        onClick={() => {
                          console.log('🔵 Next Question button clicked during LEADERBOARD phase! Current:', questionNumber, 'Total:', totalQuestions);
                          handleNextQuestion();
                        }}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-lg py-4"
                        size="lg"
                      >
                        {questionNumber < totalQuestions ? (
                          <>
                            <ArrowRight className="w-6 h-6 mr-3" />
                            Следующий вопрос ({questionNumber + 1}/{totalQuestions})
                          </>
                        ) : (
                          <>
                            <Trophy className="w-6 h-6 mr-3" />
                            Завершить игру
                          </>
                        )}
                      </Button>
                    </motion.div>
                    
                    <p className="text-xs text-center text-muted-foreground">
                      Эта кнопка синхронизирует всех учеников с следующим вопросом
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Player Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Участники ({players.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span>Ответили:</span>
                    <span className="font-medium">{answeredPlayers}/{players.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Онлайн:</span>
                    <span className="font-medium text-green-600">{players.length}</span>
                  </div>
                  <Separator />
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {players.slice(0, 5).map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{player.avatar}</span>
                          <span className="truncate">{player.nickname}</span>
                          {answeredPlayers > index && gamePhase === 'question-active' && (
                            <CheckCircle className="w-3 h-3 text-green-500" />
                          )}
                        </div>
                        <span className="font-medium">{player.score.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Статистика</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{questionNumber}</div>
                    <div className="text-xs text-muted-foreground">Вопрос</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{participationRate}%</div>
                    <div className="text-xs text-muted-foreground">Участие</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {Math.round((players.reduce((acc, p) => acc + p.score, 0) / players.length) || 0)}
                    </div>
                    <div className="text-xs text-muted-foreground">Ср. балл</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {Math.max(...players.map(p => p.score), 0).toLocaleString()}
                    </div>
                    <div className="text-xs text-muted-foreground">Лучший</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}