import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { Trophy, Crown, Medal, Star, Zap, TrendingUp, Users, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";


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

interface SynchronizedLeaderboardProps {
  players: Player[];
  currentPlayer?: Player;
  questionNumber: number;
  totalQuestions: number;
  isTeacher: boolean;
  onNextQuestion?: () => void;
  onContinue?: () => void;
  showNextButton?: boolean;
  onLeaveGame?: () => void;
}

const POSITION_COLORS = [
  { bg: "bg-gradient-to-r from-yellow-400 to-yellow-600", text: "text-white", icon: Crown },
  { bg: "bg-gradient-to-r from-gray-300 to-gray-500", text: "text-white", icon: Medal },
  { bg: "bg-gradient-to-r from-amber-600 to-amber-700", text: "text-white", icon: Trophy },
];

const RANK_EMOJIS = ["🥇", "🥈", "🥉", "🏅", "⭐"];

export function SynchronizedLeaderboard({
  players,
  currentPlayer,
  questionNumber,
  totalQuestions,
  isTeacher,
  onNextQuestion,
  onContinue,
  showNextButton = true,
  onLeaveGame
}: SynchronizedLeaderboardProps) {
  const [showStats, setShowStats] = useState(false);
  
  // Sort players by score
  const sortedPlayers = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctAnswers !== a.correctAnswers) return b.correctAnswers - a.correctAnswers;
    return a.averageTime - b.averageTime;
  });

  const currentPlayerRank = currentPlayer ? sortedPlayers.findIndex(p => p.id === currentPlayer.id) + 1 : 0;
  const averageScore = Math.round(players.reduce((sum, p) => sum + p.score, 0) / players.length) || 0;
  const topScore = sortedPlayers[0]?.score || 0;

  useEffect(() => {
    // Show stats after a brief delay
    const timer = setTimeout(() => {
      setShowStats(true);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`min-h-screen ${isTeacher 
      ? 'bg-gradient-to-br from-slate-50 to-blue-50' 
      : 'bg-gradient-to-br from-yellow-50 via-orange-50 to-red-50'
    } p-6 relative`}>

      
      {/* Leave Game Button for Students */}
      {!isTeacher && onLeaveGame && (
        <div className="absolute top-4 left-4 z-50">
          <Button
            onClick={onLeaveGame}
            variant="ghost"
            size="sm"
            className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Выйти из игры
          </Button>
        </div>
      )}
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
              <Trophy className="w-6 h-6 text-yellow-600" />
            </div>
            <h1 className="text-3xl font-bold">
              {isTeacher ? 'Результаты вопроса' : 'Рейтинг игроков'}
            </h1>
          </div>
          
          <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
            <span>Вопрос {questionNumber} из {totalQuestions}</span>
            <span>•</span>
            <span>{players.length} игроков</span>
            {!isTeacher && currentPlayerRank > 0 && (
              <>
                <span>•</span>
                <span className="text-blue-600 font-medium">
                  Вы на {currentPlayerRank} месте
                </span>
              </>
            )}
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          
          {/* Main Leaderboard */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Топ игроки
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {sortedPlayers.map((player, index) => {
                    const isCurrentPlayer = currentPlayer?.id === player.id;
                    const PositionIcon = POSITION_COLORS[index]?.icon || Star;
                    
                    return (
                      <motion.div
                        key={player.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`
                          flex items-center gap-4 p-4 rounded-xl border-2 transition-all
                          ${isCurrentPlayer 
                            ? 'bg-blue-50 border-blue-300 shadow-md' 
                            : 'bg-white border-gray-200 hover:border-gray-300'
                          }
                        `}
                      >
                        {/* Position */}
                        <div className="flex-shrink-0">
                          {index < 3 ? (
                            <div className={`
                              w-12 h-12 rounded-full flex items-center justify-center
                              ${POSITION_COLORS[index].bg} ${POSITION_COLORS[index].text}
                            `}>
                              <PositionIcon className="w-6 h-6" />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                              <span className="text-lg font-bold text-gray-600">
                                {RANK_EMOJIS[Math.min(index, 4)] || `#${index + 1}`}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Player Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xl">{player.avatar}</span>
                            <span className="font-medium truncate">{player.nickname}</span>
                            {isCurrentPlayer && (
                              <Badge variant="secondary" className="text-xs">Вы</Badge>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span>Правильно: {player.correctAnswers}/{player.totalAnswers}</span>
                            {player.streak > 0 && (
                              <span className="flex items-center gap-1 text-orange-600">
                                <Zap className="w-3 h-3" />
                                {player.streak}
                              </span>
                            )}
                            <span>Ср. время: {player.averageTime.toFixed(1)}с</span>
                          </div>
                        </div>

                        {/* Score */}
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600">
                            {player.score.toLocaleString()}
                          </div>
                          <div className="text-xs text-muted-foreground">очков</div>
                        </div>

                        {/* Recent performance indicator */}
                        {player.lastAnswerCorrect !== undefined && (
                          <div className={`
                            w-3 h-3 rounded-full flex-shrink-0
                            ${player.lastAnswerCorrect ? 'bg-green-500' : 'bg-red-500'}
                          `} />
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Statistics Sidebar */}
          <div className="space-y-6">
            
            {/* Game Statistics */}
            <AnimatePresence>
              {showStats && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-green-600" />
                        Статистика
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Лучший результат:</span>
                          <span className="font-bold text-green-600">
                            {topScore.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Средний балл:</span>
                          <span className="font-medium">{averageScore.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Участников:</span>
                          <span className="font-medium">{players.length}</span>
                        </div>
                        
                        <div className="pt-2">
                          <div className="flex justify-between text-sm mb-2">
                            <span>Прогресс игры</span>
                            <span>{questionNumber}/{totalQuestions}</span>
                          </div>
                          <Progress 
                            value={(questionNumber / totalQuestions) * 100} 
                            className="h-2"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Current Player Stats (Student View) */}
            {!isTeacher && currentPlayer && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <Card className="border-blue-200 bg-blue-50">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-700">
                      <Star className="w-5 h-5" />
                      Ваши результаты
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">#{currentPlayerRank}</div>
                        <div className="text-xs text-muted-foreground">Место</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {currentPlayer.correctAnswers}/{currentPlayer.totalAnswers}
                        </div>
                        <div className="text-xs text-muted-foreground">Правильно</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">
                          {currentPlayer.streak}
                        </div>
                        <div className="text-xs text-muted-foreground">Серия</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">
                          {currentPlayer.averageTime.toFixed(1)}с
                        </div>
                        <div className="text-xs text-muted-foreground">Ср. время</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Control Panel (Teacher Only) */}
            {isTeacher && showNextButton && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Управление</CardTitle>
                  </CardHeader>
                  <CardContent className="text-center">
                    <p className="text-sm text-muted-foreground mb-4">
                      Все ученики видят этот рейтинг. Готовы продолжить?
                    </p>
                    
                    {/* Debug info */}
                    {process.env.NODE_ENV === 'development' && (
                      <div className="mb-4 p-2 bg-gray-100 rounded text-xs">
                        <div>Question: {questionNumber}/{totalQuestions}</div>
                        <div>onNextQuestion: {typeof onNextQuestion}</div>
                        <div>showNextButton: {String(showNextButton)}</div>
                        <div>isTeacher: {String(isTeacher)}</div>
                      </div>
                    )}
                    
                    <Button 
                      onClick={() => {
                        console.log('🎯 SynchronizedLeaderboard: Next Question button clicked', {
                          questionNumber,
                          totalQuestions,
                          onNextQuestionType: typeof onNextQuestion,
                          showNextButton,
                          isTeacher
                        });
                        
                        if (onNextQuestion) {
                          console.log('✅ Calling onNextQuestion function...');
                          onNextQuestion();
                        } else {
                          console.error('❌ onNextQuestion is not defined!');
                        }
                      }}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      size="lg"
                    >
                      {questionNumber < totalQuestions ? (
                        <>
                          <motion.div
                            animate={{ x: [0, 5, 0] }}
                            transition={{ duration: 1, repeat: Infinity }}
                          >
                            ➤
                          </motion.div>
                          <span className="ml-2">Следующий вопрос</span>
                        </>
                      ) : (
                        <>
                          <Trophy className="w-5 h-5 mr-2" />
                          Завершить игру
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Continue Button (Student View) */}
            {!isTeacher && onContinue && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
              >
                <Card>
                  <CardContent className="text-center pt-6">
                    <p className="text-sm text-muted-foreground mb-4">
                      Ожидаем учителя для продолжения
                    </p>
                    <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  </CardContent>
                </Card>
              </motion.div>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
}