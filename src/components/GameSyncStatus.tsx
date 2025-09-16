import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Wifi, WifiOff, RefreshCw, CheckCircle } from 'lucide-react';
import { Badge } from './ui/badge';

interface GameSyncStatusProps {
  totalPlayers: number;
  connectedPlayers: number;
  isConnected: boolean;
  isReconnecting: boolean;
  syncErrors: number;
  lastSyncTime?: Date;
  gamePhase?: string;
  className?: string;
}

export function GameSyncStatus({
  totalPlayers,
  connectedPlayers,
  isConnected,
  isReconnecting,
  syncErrors,
  lastSyncTime,
  gamePhase,
  className = ""
}: GameSyncStatusProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [syncHealth, setSyncHealth] = useState<'good' | 'warning' | 'error'>('good');

  // Calculate sync health based on connection status and player sync
  useEffect(() => {
    if (!isConnected || syncErrors > 5) {
      setSyncHealth('error');
    } else if (isReconnecting || syncErrors > 2 || (totalPlayers > 0 && connectedPlayers < totalPlayers * 0.8)) {
      setSyncHealth('warning');
    } else {
      setSyncHealth('good');
    }
  }, [isConnected, isReconnecting, syncErrors, totalPlayers, connectedPlayers]);

  const getHealthColor = () => {
    switch (syncHealth) {
      case 'error': return 'text-red-500 bg-red-50 border-red-200';
      case 'warning': return 'text-orange-500 bg-orange-50 border-orange-200';
      case 'good': return 'text-green-500 bg-green-50 border-green-200';
    }
  };

  const getHealthIcon = () => {
    if (isReconnecting) {
      return (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <RefreshCw className="w-4 h-4" />
        </motion.div>
      );
    }

    switch (syncHealth) {
      case 'error': return <WifiOff className="w-4 h-4" />;
      case 'warning': return <Wifi className="w-4 h-4" />;
      case 'good': return <CheckCircle className="w-4 h-4" />;
    }
  };

  const getStatusText = () => {
    if (isReconnecting) return 'Подключение...';
    if (!isConnected) return 'Нет соединения';
    
    const playerText = totalPlayers > 0 
      ? `${connectedPlayers}/${totalPlayers} игроков` 
      : 'Нет игроков';
    
    return `Синхронизация • ${playerText}`;
  };

  return (
    <div className={`${className}`}>
      <motion.div
        className={`inline-flex items-center gap-3 px-4 py-2 rounded-lg border cursor-pointer transition-all hover:shadow-md ${getHealthColor()}`}
        onClick={() => setShowDetails(!showDetails)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {getHealthIcon()}
        
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4" />
          <span className="text-sm font-medium">{getStatusText()}</span>
        </div>

        {syncHealth !== 'good' && (
          <Badge variant="secondary" className="text-xs">
            {syncErrors > 0 && `${syncErrors} ошибок`}
          </Badge>
        )}
      </motion.div>

      <AnimatePresence>
        {showDetails && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute top-full left-0 mt-2 bg-white border rounded-lg shadow-lg p-4 min-w-[280px] z-50"
          >
            <h4 className="font-medium mb-3 text-gray-900">Состояние синхронизации</h4>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Соединение:</span>
                <div className="flex items-center gap-2">
                  {isConnected ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-green-600 font-medium">Активно</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-4 h-4 text-red-500" />
                      <span className="text-red-600 font-medium">Отключено</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Игроки онлайн:</span>
                <span className="font-medium">
                  {connectedPlayers} из {totalPlayers}
                </span>
              </div>

              {gamePhase && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Фаза игры:</span>
                  <Badge variant="outline" className="text-xs">
                    {gamePhase}
                  </Badge>
                </div>
              )}

              {syncErrors > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Ошибки синхронизации:</span>
                  <span className="text-orange-600 font-medium">{syncErrors}</span>
                </div>
              )}

              {lastSyncTime && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Последнее обновление:</span>
                  <span className="font-medium">
                    {new Date().getTime() - lastSyncTime.getTime() < 5000 
                      ? 'сейчас' 
                      : `${Math.floor((new Date().getTime() - lastSyncTime.getTime()) / 1000)} сек назад`
                    }
                  </span>
                </div>
              )}
            </div>

            {/* Connection quality indicator */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Качество соединения</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map(bar => (
                    <div
                      key={bar}
                      className={`w-1 h-3 rounded-full ${
                        syncHealth === 'good' && bar <= 4 ? 'bg-green-400' :
                        syncHealth === 'warning' && bar <= 2 ? 'bg-orange-400' :
                        syncHealth === 'error' && bar <= 1 ? 'bg-red-400' :
                        'bg-gray-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}