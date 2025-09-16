import React from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, User, Gamepad2 } from 'lucide-react';

interface StudentSessionLoaderProps {
  isVisible: boolean;
}

export const StudentSessionLoader: React.FC<StudentSessionLoaderProps> = ({ isVisible }) => {
  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center z-50"
    >
      <motion.div
        initial={{ scale: 0.8, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="text-center max-w-md mx-4"
      >
        {/* Animated loading icon */}
        <div className="relative mb-8">
          <motion.div
            className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto relative"
            animate={{ 
              scale: [1, 1.05, 1],
              rotate: [0, 5, -5, 0]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "linear"
              }}
            >
              <RotateCcw className="w-10 h-10 text-blue-600" />
            </motion.div>
          </motion.div>
          
          {/* Pulsing rings */}
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-blue-300"
            animate={{ 
              scale: [1, 1.5], 
              opacity: [0.8, 0] 
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              ease: "easeOut" 
            }}
          />
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-blue-400"
            animate={{ 
              scale: [1, 1.3], 
              opacity: [0.6, 0] 
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              ease: "easeOut",
              delay: 0.5
            }}
          />
        </div>

        {/* Loading text */}
        <motion.h2
          className="text-2xl font-bold text-gray-900 mb-4"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          Восстановление сессии
        </motion.h2>
        
        <motion.p
          className="text-gray-600 mb-6"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
        >
          Проверяем сохраненные данные игры...
        </motion.p>

        {/* Loading steps */}
        <div className="space-y-3 text-left">
          <motion.div
            className="flex items-center space-x-3 text-sm text-gray-600"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <User className="w-4 h-4 text-green-500" />
            <span>Проверка данных игрока</span>
          </motion.div>
          
          <motion.div
            className="flex items-center space-x-3 text-sm text-gray-600"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Gamepad2 className="w-4 h-4 text-blue-500" />
            <span>Подключение к игре</span>
          </motion.div>
          
          <motion.div
            className="flex items-center space-x-3 text-sm text-gray-600"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
          >
            <RotateCcw className="w-4 h-4 text-purple-500" />
            <span>Восстановление прогресса</span>
          </motion.div>
        </div>

        {/* Progress indicator */}
        <div className="mt-8">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 3, ease: "easeInOut" }}
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default StudentSessionLoader;