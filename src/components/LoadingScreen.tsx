import React from 'react';
import { motion } from 'framer-motion';
import { Button } from './ui/button';
import { LogOut, Clock } from 'lucide-react';

interface LoadingScreenProps {
  title: string;
  message: string;
  gradient?: string;
  icon?: React.ReactNode;
  onLeave?: () => void;
  showLeaveButton?: boolean;
}

export function LoadingScreen({
  title,
  message,
  gradient = "from-blue-100 via-indigo-100 to-purple-100",
  icon,
  onLeave,
  showLeaveButton = false
}: LoadingScreenProps) {
  return (
    <div className={`min-h-screen bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-6 relative`}>
      {/* Leave Button */}
      {showLeaveButton && onLeave && (
        <div className="absolute top-4 left-4 z-50">
          <Button
            onClick={onLeave}
            variant="ghost"
            size="sm"
            className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Выйти
          </Button>
        </div>
      )}
      
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center max-w-md"
      >
        {/* Animated icon */}
        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6 relative">
          <motion.div
            animate={{ rotate: 360, scale: [1, 1.1, 1] }}
            transition={{
              rotate: { duration: 3, repeat: Infinity, ease: "linear" },
              scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
            }}
          >
            {icon || <Clock className="w-8 h-8 text-blue-600" />}
          </motion.div>
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-blue-300"
            animate={{ scale: [1, 1.5], opacity: [0.8, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
          />
        </div>

        <motion.h3
          className="text-xl mb-3"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {title}
        </motion.h3>
        <p className="text-muted-foreground">
          {message}
        </p>
      </motion.div>
    </div>
  );
}