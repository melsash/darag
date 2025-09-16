import { useState, useEffect } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Trophy, Home, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "../utils/localization";

interface Player {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  correctAnswers: number;
  totalAnswers: number;
  averageTime: number;
  streak: number;
}

interface LeaderboardProps {
  players: Player[];
  quizTitle: string;
  isHost?: boolean;
  currentPlayer?: Player;
  onPlayAgain?: () => void;
  onDownloadResults?: () => void;
  onShareResults?: () => void;
  showGameEndAnimation?: boolean;
  onReturnHome?: () => void;
  onStartNewGame?: () => void;
}

export function Leaderboard({
  players,
  quizTitle,
  isHost = false,
  currentPlayer,
  onPlayAgain,
  onDownloadResults,
  onShareResults,
  showGameEndAnimation = false,
  onReturnHome,
  onStartNewGame
}: LeaderboardProps) {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  // Simple entrance animation
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 300);
    return () => clearTimeout(timer);
  }, [showGameEndAnimation]);

  const getPodiumColor = (position: number) => {
    switch (position) {
      case 1: return "from-yellow-400 to-yellow-500";
      case 2: return "from-gray-300 to-gray-400";
      case 3: return "from-amber-500 to-amber-600";
      default: return "from-gray-100 to-gray-200";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : -20 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-3xl mb-2">{t.leaderboard.title}</h1>
          <p className="text-muted-foreground text-lg">{quizTitle}</p>
        </motion.div>

        {/* Top 3 Podium */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: isVisible ? 1 : 0, scale: isVisible ? 1 : 0.9 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex justify-center items-end gap-4 mb-12"
        >
          {sortedPlayers.slice(0, 3).map((player, index) => {
            const position = index + 1;
            const heights = ["h-20", "h-28", "h-16"]; // 2nd, 1st, 3rd
            const order = [1, 0, 2]; // Display order: 2nd, 1st, 3rd
            const actualIndex = order.indexOf(index);
            
            return (
              <div key={player.id} className="text-center">
                {/* Player info */}
                <div className="mb-4">
                  <Avatar className={`w-16 h-16 mx-auto mb-2 ring-4 ${
                    position === 1 ? 'ring-yellow-400' : 
                    position === 2 ? 'ring-gray-400' : 'ring-amber-500'
                  }`}>
                    <AvatarFallback className="text-xl">{player.avatar}</AvatarFallback>
                  </Avatar>
                  <div className="font-semibold text-gray-900">{player.nickname}</div>
                  <div className="text-lg font-bold text-gray-700">
                    {player.score.toLocaleString()}
                  </div>
                </div>

                {/* Simple podium */}
                <div className={`
                  ${heights[actualIndex]} w-20 bg-gradient-to-t ${getPodiumColor(position)} 
                  rounded-t-lg flex items-end justify-center pb-2 shadow-sm
                `}>
                  <span className="text-white text-2xl font-bold">{position}</span>
                </div>
              </div>
            );
          })}
        </motion.div>

        {/* Full Rankings */}
        <AnimatePresence>
          {isVisible && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <Card className="mb-8 shadow-sm">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    {sortedPlayers.map((player, index) => {
                      const position = index + 1;
                      const accuracy = Math.round((player.correctAnswers / player.totalAnswers) * 100);
                      const isCurrentPlayer = currentPlayer && player.id === currentPlayer.id;
                      
                      return (
                        <div
                          key={player.id}
                          className={`
                            flex items-center gap-4 p-4 rounded-lg border transition-all
                            ${position <= 3 ? 'bg-gray-50 border-gray-200' : 'bg-white border-gray-100'}
                            ${isCurrentPlayer ? 'ring-2 ring-blue-300 bg-blue-50' : ''}
                          `}
                        >
                          {/* Rank */}
                          <Badge variant={position <= 3 ? "default" : "secondary"} className="text-lg px-3 py-1">
                            {position}
                          </Badge>

                          {/* Avatar */}
                          <Avatar className="w-12 h-12">
                            <AvatarFallback className="text-lg">{player.avatar}</AvatarFallback>
                          </Avatar>

                          {/* Player info */}
                          <div className="flex-1">
                            <div className="font-semibold text-gray-900">
                              {player.nickname}
                              {isCurrentPlayer && <span className="text-blue-600 ml-2">(Вы)</span>}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {player.correctAnswers}/{player.totalAnswers} правильных • {accuracy}% точность
                            </div>
                          </div>

                          {/* Score */}
                          <div className="text-right">
                            <div className="text-2xl font-bold text-gray-900">
                              {player.score.toLocaleString()}
                            </div>
                            <div className="text-sm text-muted-foreground">очков</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Student Summary (if not host) */}
        {!isHost && currentPlayer && isVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="text-center mb-8"
          >
            <Card className="inline-block bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
              <CardContent className="p-6">
                <div className="text-4xl mb-3">
                  {sortedPlayers.findIndex(p => p.id === currentPlayer.id) + 1 <= 3 ? '🏆' : '🎊'}
                </div>
                <div className="text-xl font-bold text-gray-900 mb-2">
                  {sortedPlayers.findIndex(p => p.id === currentPlayer.id) + 1 <= 3 
                    ? 'Поздравляем!' 
                    : 'Отличная игра!'}
                </div>
                <div className="text-2xl font-bold text-blue-600 mb-2">
                  #{sortedPlayers.findIndex(p => p.id === currentPlayer.id) + 1} место
                </div>
                <div className="text-lg font-semibold text-green-600 mb-2">
                  {currentPlayer.score.toLocaleString()} очков
                </div>
                <div className="text-muted-foreground">
                  {currentPlayer.correctAnswers}/{currentPlayer.totalAnswers} правильных ответов
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Action Buttons for Host */}
        <AnimatePresence>
          {isHost && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: showGameEndAnimation ? 1.0 : 0.8 }}
              className="flex justify-center gap-4"
            >
              <Button 
                onClick={onReturnHome} 
                variant="outline" 
                size="lg"
                className="bg-white hover:bg-gray-50 border-gray-300 shadow-sm"
              >
                <Home className="w-5 h-5 mr-2" />
                {t.leaderboard.returnHome}
              </Button>
              
              <Button 
                onClick={onStartNewGame} 
                size="lg" 
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
              >
                <RotateCcw className="w-5 h-5 mr-2" />
{t.leaderboard.startOver}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}