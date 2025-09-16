import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { 
  RotateCcw, 
  User, 
  Gamepad2, 
  Clock, 
  Trophy, 
  Wifi, 
  WifiOff,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { studentSessionManager, StudentSessionData } from '../utils/student-session';

interface StudentSessionRestoreProps {
  onSessionRestored: (sessionData: StudentSessionData) => void;
  onNewGame: () => void;
  isVisible: boolean;
}

export const StudentSessionRestore: React.FC<StudentSessionRestoreProps> = ({
  onSessionRestored,
  onNewGame,
  isVisible
}) => {
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<'idle' | 'validating' | 'success' | 'failed'>('idle');
  const [sessionData, setSessionData] = useState<StudentSessionData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isVisible) {
      const session = studentSessionManager.getSession();
      setSessionData(session);
    }
  }, [isVisible]);

  const handleRestoreSession = async () => {
    if (!sessionData) return;

    setIsRestoring(true);
    setRestoreStatus('validating');
    setError(null);

    try {
      const success = await studentSessionManager.restoreSession();
      
      if (success) {
        setRestoreStatus('success');
        setTimeout(() => {
          onSessionRestored(sessionData);
        }, 1000);
      } else {
        setRestoreStatus('failed');
        setError('Не удалось восстановить сессию. Игра может быть завершена или вы были исключены.');
      }
    } catch (error) {
      console.error('Session restore error:', error);
      setRestoreStatus('failed');
      setError('Произошла ошибка при восстановлении сессии. Проверьте подключение к интернету.');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleNewGame = () => {
    studentSessionManager.clearSession();
    onNewGame();
  };

  const formatDuration = (startTime: string) => {
    const duration = Date.now() - new Date(startTime).getTime();
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    return `${minutes}м ${seconds}с`;
  };

  const getStatusIcon = () => {
    switch (restoreStatus) {
      case 'validating':
        return <RotateCcw className="h-5 w-5 animate-spin text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusText = () => {
    switch (restoreStatus) {
      case 'validating':
        return 'Проверка сессии...';
      case 'success':
        return 'Сессия восстановлена!';
      case 'failed':
        return 'Не удалось восстановить сессию';
      default:
        return 'Обнаружена предыдущая сессия';
    }
  };

  if (!isVisible || !sessionData) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      >
        <motion.div
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.9 }}
          className="w-full max-w-md"
        >
          <Card className="border-2 border-blue-200 shadow-xl">
            <CardHeader className="text-center pb-4">
              <div className="flex items-center justify-center mb-2">
                {getStatusIcon()}
              </div>
              <CardTitle className="text-xl text-gray-900">
                Восстановление сессии
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                {getStatusText()}
              </p>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Session Info */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Игрок:</span>
                  </div>
                  <span className="text-sm font-mono">{sessionData.playerName}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Gamepad2 className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Игра:</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-mono">{sessionData.gamePin}</span>
                    <Badge variant="outline" className="text-xs">
                      {sessionData.quizTitle}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Время в игре:</span>
                  </div>
                  <span className="text-sm">
                    {formatDuration(sessionData.sessionStartTime)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Trophy className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Очки:</span>
                  </div>
                  <span className="text-sm font-bold text-green-600">
                    {sessionData.score}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {sessionData.isConnected ? (
                      <Wifi className="h-4 w-4 text-green-500" />
                    ) : (
                      <WifiOff className="h-4 w-4 text-red-500" />
                    )}
                    <span className="text-sm font-medium">Статус:</span>
                  </div>
                  <Badge 
                    variant={sessionData.isConnected ? "default" : "destructive"}
                    className="text-xs"
                  >
                    {sessionData.isConnected ? 'Подключен' : 'Отключен'}
                  </Badge>
                </div>
              </div>

              {/* Progress */}
              {restoreStatus === 'validating' && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Восстановление сессии...</span>
                    <span>Пожалуйста, подождите</span>
                  </div>
                  <Progress value={undefined} className="h-2" />
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <div className="flex items-center space-x-2">
                    <XCircle className="h-4 w-4 text-red-500" />
                    <span className="text-sm text-red-700">{error}</span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-2">
                <Button
                  onClick={handleRestoreSession}
                  disabled={isRestoring || restoreStatus === 'success'}
                  className="flex-1"
                  variant={restoreStatus === 'success' ? 'default' : 'default'}
                >
                  {restoreStatus === 'success' ? (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Восстановлено
                    </>
                  ) : (
                    <>
                      <RotateCcw className={`h-4 w-4 mr-2 ${isRestoring ? 'animate-spin' : ''}`} />
                      {isRestoring ? 'Восстановление...' : 'Восстановить'}
                    </>
                  )}
                </Button>

                <Button
                  onClick={handleNewGame}
                  variant="outline"
                  className="flex-1"
                  disabled={isRestoring}
                >
                  Новая игра
                </Button>
              </div>

              {/* Help Text */}
              <div className="text-xs text-gray-500 text-center pt-2 border-t">
                <p>
                  Ваша сессия была сохранена локально. 
                  Вы можете восстановить игру или начать новую.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default StudentSessionRestore;