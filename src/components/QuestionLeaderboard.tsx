import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Trophy, Medal, Award, ArrowRight, CheckCircle, XCircle } from "lucide-react";
import { motion } from "framer-motion";

interface Player {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  correctAnswers: number;
  totalAnswers: number;
  averageTime: number;
  streak: number;
  lastAnswerCorrect?: boolean;
  lastAnswerTime?: number;
}

interface QuestionLeaderboardProps {
  players: Player[];
  questionNumber: number;
  totalQuestions: number;
  correctAnswer: string;
  isHost?: boolean;
  onNextQuestion?: () => void;
  onContinue?: () => void;
}

export function QuestionLeaderboard({
  players,
  questionNumber,
  totalQuestions,
  correctAnswer,
  isHost = false,
  onNextQuestion,
  onContinue
}: QuestionLeaderboardProps) {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const topThree = sortedPlayers.slice(0, 3);
  const others = sortedPlayers.slice(3, 8); // Show top 8

  const getRankIcon = (position: number) => {
    switch (position) {
      case 1: return <Trophy className="w-6 h-6 text-yellow-500" />;
      case 2: return <Medal className="w-6 h-6 text-gray-400" />;
      case 3: return <Award className="w-6 h-6 text-amber-600" />;
      default: return <div className="w-6 h-6 flex items-center justify-center font-bold text-primary">{position}</div>;
    }
  };

  const getStreakEmoji = (streak: number) => {
    if (streak >= 5) return "🔥";
    if (streak >= 3) return "⚡";
    if (streak >= 2) return "🌟";
    return "";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center text-white mb-8">
          <motion.h1 
            className="text-4xl mb-2"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            📊 Результаты вопроса {questionNumber}
          </motion.h1>
          <motion.div 
            className="text-lg opacity-90 mb-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Правильный ответ: <span className="font-semibold text-green-300">{correctAnswer}</span>
          </motion.div>
          <Badge variant="secondary" className="text-lg px-4 py-2">
            {questionNumber} из {totalQuestions} вопросов
          </Badge>
        </div>

        {/* Top 3 Podium */}
        <div className="flex justify-center items-end gap-6 mb-8">
          {topThree.map((player, index) => {
            const position = index + 1;
            const heights = ["h-24", "h-32", "h-20"]; // 2nd, 1st, 3rd
            const order = [1, 0, 2]; // Display order: 2nd, 1st, 3rd
            const actualIndex = order.indexOf(index);
            
            return (
              <motion.div
                key={player.id}
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: actualIndex * 0.2 + 0.3 }}
                className="text-center"
              >
                <div className="mb-4">
                  <div className="relative">
                    <Avatar className={`w-16 h-16 mx-auto mb-2 ring-4 ${
                      position === 1 ? 'ring-yellow-300' : 
                      position === 2 ? 'ring-gray-300' : 
                      'ring-amber-300'
                    }`}>
                      <AvatarFallback className="text-2xl">{player.avatar}</AvatarFallback>
                    </Avatar>
                    {player.lastAnswerCorrect !== undefined && (
                      <div className="absolute -top-2 -right-2">
                        {player.lastAnswerCorrect ? (
                          <CheckCircle className="w-6 h-6 text-green-400 bg-white rounded-full" />
                        ) : (
                          <XCircle className="w-6 h-6 text-red-400 bg-white rounded-full" />
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-white mb-1">
                    {player.nickname} {getStreakEmoji(player.streak)}
                  </div>
                  <div className="text-white/80 text-sm">{player.score.toLocaleString()}</div>
                  {player.streak > 1 && (
                    <Badge className="bg-orange-500 text-xs mt-1">
                      {player.streak} подряд
                    </Badge>
                  )}
                </div>
                
                <div className={`
                  ${heights[actualIndex]} w-20 bg-white/20 rounded-t-lg flex flex-col items-center justify-end pb-3
                  ${position === 1 ? 'bg-gradient-to-t from-yellow-400/30 to-yellow-300/20' : ''}
                  ${position === 2 ? 'bg-gradient-to-t from-gray-400/30 to-gray-300/20' : ''}
                  ${position === 3 ? 'bg-gradient-to-t from-amber-600/30 to-amber-500/20' : ''}
                `}>
                  {getRankIcon(position)}
                  <div className="text-white font-bold mt-1">{position}</div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Leaderboard List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="w-6 h-6" />
                Текущие позиции
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {sortedPlayers.slice(0, 8).map((player, index) => {
                  const position = index + 1;
                  
                  return (
                    <motion.div
                      key={player.id}
                      initial={{ x: -30, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.9 + index * 0.05 }}
                      className={`
                        flex items-center gap-3 p-3 rounded-lg border
                        ${position <= 3 ? 'bg-gradient-to-r from-primary/5 to-transparent' : 'hover:bg-muted/50'}
                      `}
                    >
                      <div className="flex-shrink-0">
                        {getRankIcon(position)}
                      </div>

                      <div className="relative">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback className="text-lg">{player.avatar}</AvatarFallback>
                        </Avatar>
                        {player.lastAnswerCorrect !== undefined && (
                          <div className="absolute -top-1 -right-1">
                            {player.lastAnswerCorrect ? (
                              <CheckCircle className="w-4 h-4 text-green-500 bg-white rounded-full" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500 bg-white rounded-full" />
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{player.nickname}</span>
                          {getStreakEmoji(player.streak) && (
                            <span className="text-sm">{getStreakEmoji(player.streak)}</span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {player.correctAnswers}/{player.totalAnswers} правильных
                          {player.lastAnswerTime && (
                            <span> • {player.lastAnswerTime.toFixed(1)}с</span>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-bold text-lg">{player.score.toLocaleString()}</div>
                        {player.streak > 1 && (
                          <Badge variant="outline" className="text-xs">
                            🔥 {player.streak}
                          </Badge>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Controls */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
        >
          {isHost ? (
            questionNumber < totalQuestions ? (
              <Button onClick={onNextQuestion} size="lg" className="bg-white text-primary hover:bg-gray-100">
                <ArrowRight className="w-5 h-5 mr-2" />
                Следующий вопрос
              </Button>
            ) : (
              <Button onClick={onNextQuestion} size="lg" className="bg-green-600 hover:bg-green-700 text-white">
                <Trophy className="w-5 h-5 mr-2" />
                Показать финальные результаты
              </Button>
            )
          ) : (
            <Card className="inline-block bg-white/90">
              <CardContent className="p-6">
                <h3 className="text-xl mb-2">Ожидайте следующий вопрос...</h3>
                <p className="text-muted-foreground">
                  Учитель скоро перейдет к следующему вопросу
                </p>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>
    </div>
  );
}