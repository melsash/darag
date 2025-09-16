import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, WifiOff, RefreshCw, AlertTriangle } from 'lucide-react';

interface SyncStatusIndicatorProps {
  isConnected: boolean;
  isReconnecting: boolean;
  syncErrors: number;
  lastSyncTime?: Date;
  className?: string;
}

export function SyncStatusIndicator({ 
  isConnected, 
  isReconnecting, 
  syncErrors, 
  lastSyncTime,
  className = "" 
}: SyncStatusIndicatorProps) {
  const [showStatus, setShowStatus] = useState(false);

  // Show status when there are issues or during reconnection
  useEffect(() => {
    const shouldShow = !isConnected || isReconnecting || syncErrors > 2;
    setShowStatus(shouldShow);
  }, [isConnected, isReconnecting, syncErrors]);

  // Auto-hide after successful reconnection
  useEffect(() => {
    if (isConnected && !isReconnecting && syncErrors === 0) {
      const timer = setTimeout(() => setShowStatus(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [isConnected, isReconnecting, syncErrors]);

  if (!showStatus) {
    return null;
  }

  const getStatusColor = () => {
    if (isReconnecting) return 'text-yellow-500';
    if (!isConnected || syncErrors > 5) return 'text-red-500';
    if (syncErrors > 2) return 'text-orange-500';
    return 'text-green-500';
  };

  const getStatusIcon = () => {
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
    
    if (!isConnected || syncErrors > 5) {
      return <WifiOff className="w-4 h-4" />;
    }
    
    if (syncErrors > 2) {
      return <AlertTriangle className="w-4 h-4" />;
    }
    
    return <Wifi className="w-4 h-4" />;
  };

  const getStatusMessage = () => {
    if (isReconnecting) return 'Подключение...';
    if (!isConnected) return 'Нет связи';
    if (syncErrors > 5) return 'Ошибка синхронизации';
    if (syncErrors > 2) return 'Нестабильная связь';
    return 'Подключено';
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className={`inline-flex items-center gap-2 px-2 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-gray-200 shadow-sm text-xs ${getStatusColor()} ${className}`}
      >
        {getStatusIcon()}
        <span>{getStatusMessage()}</span>
        {lastSyncTime && (
          <span className="text-gray-500 text-xs">
            {new Date().getTime() - lastSyncTime.getTime() < 5000 
              ? 'сейчас' 
              : `${Math.floor((new Date().getTime() - lastSyncTime.getTime()) / 1000)}с`
            }
          </span>
        )}
      </motion.div>
    </AnimatePresence>
  );
}