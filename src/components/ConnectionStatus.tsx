import { useState, useEffect } from 'react';
import { Badge } from './ui/badge';
import { Wifi, WifiOff, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConnectionStatusProps {
  isConnected: boolean;
  isReconnecting: boolean;
  lastSyncTime?: Date;
  syncErrors: number;
  onRetryConnection?: () => void;
  userRole?: 'teacher' | 'student' | null;
}

export function ConnectionStatus({ 
  isConnected, 
  isReconnecting, 
  lastSyncTime, 
  syncErrors,
  onRetryConnection,
  userRole = null
}: ConnectionStatusProps) {
  const [showDetails, setShowDetails] = useState(false);

  // Auto-hide after successful reconnection
  useEffect(() => {
    if (isConnected && syncErrors === 0) {
      const timer = setTimeout(() => setShowDetails(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isConnected, syncErrors]);

  // NEVER show ConnectionStatus for students or when userRole is not clearly 'teacher'
  if (userRole !== 'teacher') {
    return null;
  }
  
  // For teachers, only show when there are actual issues
  if (isConnected && syncErrors === 0 && !showDetails) {
    return null; // Hide when everything is working fine
  }

  const getStatusColor = () => {
    if (isReconnecting) return 'bg-yellow-500';
    if (!isConnected || syncErrors > 3) return 'bg-red-500';
    if (syncErrors > 0) return 'bg-orange-500';
    return 'bg-green-500';
  };

  const getStatusText = () => {
    if (isReconnecting) return 'Переподключение...';
    if (!isConnected) return 'Нет соединения';
    if (syncErrors > 3) return 'Проблемы с синхронизацией';
    if (syncErrors > 0) return 'Нестабильное соединение';
    return 'Подключено';
  };

  const getStatusIcon = () => {
    if (isReconnecting) return <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}><Wifi className="w-3 h-3" /></motion.div>;
    if (!isConnected || syncErrors > 3) return <WifiOff className="w-3 h-3" />;
    if (syncErrors > 0) return <AlertCircle className="w-3 h-3" />;
    return <Wifi className="w-3 h-3" />;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed top-4 right-4 z-50"
      >
        <Badge
          variant="secondary"
          className={`${getStatusColor()} text-white cursor-pointer transition-all hover:scale-105`}
          onClick={() => setShowDetails(!showDetails)}
        >
          {getStatusIcon()}
          <span className="ml-2">{getStatusText()}</span>
        </Badge>

        <AnimatePresence>
          {showDetails && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 10 }}
              className="absolute top-full right-0 mt-2 bg-white border rounded-lg shadow-lg p-3 min-w-[200px] text-sm"
            >
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Состояние:</span>
                  <span className={`font-medium ${
                    isConnected ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {isConnected ? 'Онлайн' : 'Офлайн'}
                  </span>
                </div>
                
                {syncErrors > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Ошибки:</span>
                    <span className="text-orange-600 font-medium">{syncErrors}</span>
                  </div>
                )}
                
                {lastSyncTime && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Обновлено:</span>
                    <span className="text-gray-800">
                      {lastSyncTime.toLocaleTimeString('ru-RU', { 
                        hour: '2-digit', 
                        minute: '2-digit', 
                        second: '2-digit' 
                      })}
                    </span>
                  </div>
                )}
                
                {(!isConnected || syncErrors > 0) && onRetryConnection && (
                  <button
                    onClick={onRetryConnection}
                    className="w-full mt-2 bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600 transition-colors"
                    disabled={isReconnecting}
                  >
                    {isReconnecting ? 'Подключение...' : 'Повторить'}
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
}