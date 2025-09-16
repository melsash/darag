import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Star, Sparkles, Crown, Medal, Award, PartyPopper } from 'lucide-react';
import { Button } from './ui/button';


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

interface GameEndAnimationProps {
  players: Player[];
  quizTitle: string;
  isVisible: boolean;
  onAnimationComplete: () => void;
  isStudent?: boolean;
  currentPlayer?: Player;
}

type AnimationPhase = 'countdown' | 'celebration' | 'podium' | 'final';

export function GameEndAnimation({
  players,
  quizTitle,
  isVisible,
  onAnimationComplete,
  isStudent = false,
  currentPlayer
}: GameEndAnimationProps) {
  const [phase, setPhase] = useState<AnimationPhase>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [showConfetti, setShowConfetti] = useState(false);

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const topThree = sortedPlayers.slice(0, 3);
  const playerPosition = currentPlayer ? sortedPlayers.findIndex(p => p.id === currentPlayer.id) + 1 : 0;

  // Animation sequence
  useEffect(() => {
    if (!isVisible) {
      setPhase('countdown');
      setCountdown(3);
      setShowConfetti(false);
      return;
    }



    // Phase 1: Countdown (3, 2, 1)
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          setPhase('celebration');
          setShowConfetti(true);

          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, [isVisible]);

  // Phase transitions
  useEffect(() => {
    if (phase === 'celebration') {
      const timer = setTimeout(() => {
        setPhase('podium');

      }, 2000);
      return () => clearTimeout(timer);
    }

    if (phase === 'podium') {
      const timer = setTimeout(() => {
        setPhase('final');
      }, 4000);
      return () => clearTimeout(timer);
    }

    if (phase === 'final') {
      const timer = setTimeout(() => {
        onAnimationComplete();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [phase, onAnimationComplete]);

  if (!isVisible) return null;

  // Confetti effect
  const ConfettiParticle = ({ delay }: { delay: number }) => (
    <motion.div
      className="absolute w-2 h-2 rounded-full"
      style={{
        backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57'][Math.floor(Math.random() * 6)],
        left: Math.random() * 100 + '%',
        top: -10
      }}
      initial={{ y: -10, rotate: 0, scale: 1 }}
      animate={{
        y: window.innerHeight + 100,
        rotate: 360 * (Math.random() > 0.5 ? 1 : -1),
        scale: [1, 1.5, 0.5]
      }}
      transition={{
        duration: 3 + Math.random() * 2,
        delay: delay * 0.1,
        ease: "easeOut"
      }}
    />
  );

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center overflow-hidden"
      >
        {/* Confetti Effect */}
        {showConfetti && (
          <div className="absolute inset-0 pointer-events-none">
            {Array.from({ length: 50 }).map((_, i) => (
              <ConfettiParticle key={i} delay={i} />
            ))}
          </div>
        )}

        {/* Background decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 20 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: Math.random() * 100 + '%',
                top: Math.random() * 100 + '%',
              }}
              animate={{
                scale: [1, 1.5, 1],
                rotate: [0, 180, 360],
                opacity: [0.3, 0.7, 0.3]
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                repeat: Infinity,
                delay: i * 0.1
              }}
            >
              <Star className="w-6 h-6 text-yellow-300" />
            </motion.div>
          ))}
        </div>

        {/* Countdown Phase */}
        {phase === 'countdown' && countdown > 0 && (
          <motion.div
            key="countdown"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            className="text-center text-white"
          >
            <motion.div
              animate={{
                scale: [1, 1.3, 1],
                textShadow: [
                  "0 0 20px #FFD700",
                  "0 0 40px #FFD700, 0 0 60px #FF6B6B",
                  "0 0 20px #FFD700"
                ]
              }}
              transition={{ duration: 0.8 }}
              className="text-9xl font-bold mb-4"
            >
              {countdown}
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl opacity-90"
            >
              Подсчитываем результаты...
            </motion.p>
          </motion.div>
        )}

        {/* Celebration Phase */}
        {phase === 'celebration' && (
          <motion.div
            key="celebration"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.5, opacity: 0 }}
            className="text-center text-white"
          >
            <motion.div
              animate={{
                rotate: [0, 15, -15, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                repeatType: "reverse"
              }}
              className="text-8xl mb-6"
            >
              🎉
            </motion.div>
            <motion.h1
              animate={{
                textShadow: [
                  "0 0 20px #FFD700",
                  "0 0 40px #FFD700, 0 0 60px #4ECDC4",
                  "0 0 20px #FFD700"
                ]
              }}
              transition={{ duration: 1, repeat: Infinity }}
              className="text-6xl font-bold mb-4"
            >
              ИГРА ЗАВЕРШЕНА!
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-2xl opacity-90"
            >
              {quizTitle}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1 }}
              className="mt-6 flex justify-center gap-4"
            >
              <Sparkles className="w-8 h-8 text-yellow-400" />
              <Trophy className="w-10 h-10 text-yellow-500" />
              <Sparkles className="w-8 h-8 text-yellow-400" />
            </motion.div>
          </motion.div>
        )}

        {/* Podium Phase */}
        {phase === 'podium' && (
          <motion.div
            key="podium"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="text-center text-white w-full max-w-4xl mx-auto"
          >
            <motion.h2
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-4xl font-bold mb-8"
            >
              🏆 ТОП-3 ИГРОКОВ 🏆
            </motion.h2>

            {/* Animated Podium */}
            <div className="flex justify-center items-end gap-8 mb-8">
              {topThree.slice(0, 3).map((player, index) => {
                const positions = [1, 0, 2]; // Display order: 2nd, 1st, 3rd
                const actualIndex = positions.indexOf(index);
                const heights = ['h-24', 'h-32', 'h-20'];
                const colors = [
                  'bg-gradient-to-t from-gray-400 to-gray-300',
                  'bg-gradient-to-t from-yellow-500 to-yellow-400',
                  'bg-gradient-to-t from-amber-600 to-amber-500'
                ];
                const crowns = ['🥈', '👑', '🥉'];
                
                return (
                  <motion.div
                    key={player.id}
                    initial={{ y: 200, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ 
                      delay: actualIndex * 0.5,
                      type: "spring",
                      stiffness: 100
                    }}
                    className="text-center"
                  >
                    {/* Player Info */}
                    <motion.div
                      animate={{
                        scale: index === 0 ? [1, 1.1, 1] : 1,
                        y: index === 0 ? [0, -5, 0] : 0
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      className="mb-4"
                    >
                      <div className="text-4xl mb-2">{crowns[index]}</div>
                      <div className="text-6xl mb-2">{player.avatar}</div>
                      <div className="text-lg font-bold">{player.nickname}</div>
                      <div className="text-yellow-300 font-bold text-xl">
                        {player.score.toLocaleString()}
                      </div>
                    </motion.div>

                    {/* Podium */}
                    <div className={`
                      ${heights[actualIndex]} w-20 ${colors[index]} rounded-t-lg
                      flex flex-col items-center justify-end pb-3 border-t-4 border-white
                      shadow-2xl relative overflow-hidden
                    `}>
                      {/* Sparkle effect for winner */}
                      {index === 0 && (
                        <motion.div
                          className="absolute inset-0"
                          animate={{ opacity: [0, 1, 0] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          <div className="absolute top-1 left-1 w-2 h-2 bg-white rounded-full"></div>
                          <div className="absolute top-3 right-2 w-1 h-1 bg-white rounded-full"></div>
                          <div className="absolute bottom-4 left-3 w-1.5 h-1.5 bg-white rounded-full"></div>
                        </motion.div>
                      )}
                      
                      <div className="text-white text-3xl font-bold">
                        {index + 1}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Player stats */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 2 }}
              className="text-lg opacity-90"
            >
              Всего игроков: {players.length} • Вопросов: {topThree[0]?.totalAnswers || 0}
            </motion.div>
          </motion.div>
        )}

        {/* Final Phase - Personal Results for Students */}
        {phase === 'final' && isStudent && currentPlayer && (
          <motion.div
            key="final"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            className="text-center text-white"
          >
            <motion.div
              animate={{
                rotate: [0, 10, -10, 0],
                scale: [1, 1.2, 1]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="text-8xl mb-6"
            >
              {playerPosition <= 3 ? '🏆' : playerPosition <= 10 ? '🎯' : '💪'}
            </motion.div>
            
            <motion.div
              animate={{
                textShadow: [
                  "0 0 20px #FFD700",
                  "0 0 40px #4ECDC4",
                  "0 0 20px #FFD700"
                ]
              }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-5xl font-bold mb-4"
            >
              {playerPosition <= 3 ? 'ПОЗДРАВЛЯЕМ!' : 
               playerPosition <= 10 ? 'ОТЛИЧНО!' : 'МОЛОДЕЦ!'}
            </motion.div>
            
            <div className="space-y-4">
              <div className="text-3xl font-bold text-yellow-400">
                #{playerPosition} место
              </div>
              <div className="text-2xl">
                {currentPlayer.score.toLocaleString()} очков
              </div>
              <div className="text-lg opacity-90">
                {currentPlayer.correctAnswers}/{currentPlayer.totalAnswers} правильных ответов
              </div>
              {currentPlayer.streak > 0 && (
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                  className="text-xl text-orange-400"
                >
                  🔥 Лучшая серия: {currentPlayer.streak}
                </motion.div>
              )}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 }}
              className="mt-8 text-lg opacity-80"
            >
              Увидимся на следующей игре! 👋
            </motion.div>
          </motion.div>
        )}

        {/* Final Phase - Teacher View */}
        {phase === 'final' && !isStudent && (
          <motion.div
            key="final-teacher"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            className="text-center text-white"
          >
            <motion.div
              animate={{
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="text-7xl mb-6"
            >
              🎓
            </motion.div>
            
            <motion.h1
              className="text-4xl font-bold mb-4"
              animate={{
                textShadow: [
                  "0 0 20px #4ECDC4",
                  "0 0 40px #FFD700",
                  "0 0 20px #4ECDC4"
                ]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              Отличная игра!
            </motion.h1>
            
            <div className="space-y-4 text-lg opacity-90">
              <div>Участников: {players.length}</div>
              <div>Средний балл: {Math.round(players.reduce((sum, p) => sum + p.score, 0) / players.length) || 0}</div>
              <div>Лучший результат: {Math.max(...players.map(p => p.score)) || 0}</div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5 }}
              className="mt-8"
            >
              <Button
                onClick={onAnimationComplete}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-4 text-lg"
              >
                Перейти к результатам
              </Button>
            </motion.div>
          </motion.div>
        )}

        {/* Skip button for development */}
        {process.env.NODE_ENV === 'development' && (
          <Button
            onClick={onAnimationComplete}
            className="absolute top-4 right-4 opacity-50 hover:opacity-100"
            variant="ghost"
            size="sm"
          >
            Пропустить анимацию
          </Button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}