import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";
import { Gamepad, User, ArrowRight, Loader2, AlertCircle, LogOut } from "lucide-react";
import { apiClient } from "../utils/api";
import { DaraIdLoginData, DaraStudent } from "../types/dara-id";
import { validatePhoneNumber, formatPhoneNumber } from "../utils/thinking-style-quiz";
import { authenticateStudent } from "../utils/student-storage";
import daraLogo from 'figma:asset/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png';

interface StudentJoinGameProps {
  onJoinGame: (gameData: any) => void;
  onGameJoinError?: (error: string) => void;
  onLogin: () => void;
  onRegister: () => void;
  onDaraIdLogin?: (daraId: string, passcode: string, gamePin: string) => void;
  initialGamePin?: string;
  onBack?: () => void;
}

export function StudentJoinGame({ 
  onJoinGame, 
  onGameJoinError, 
  onLogin, 
  onRegister, 
  onDaraIdLogin,
  initialGamePin, 
  onBack 
}: StudentJoinGameProps) {
  const [gamePin, setGamePin] = useState(initialGamePin || "");
  const [daraId, setDaraId] = useState("");
  const [passcode, setPasscode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<Partial<DaraIdLoginData>>({});

  const validateForm = (): boolean => {
    const errors: Partial<DaraIdLoginData> = {};

    if (!gamePin.trim()) {
      setError("Введите PIN игры");
      return false;
    }

    if (gamePin.length !== 6) {
      setError("PIN должен содержать 6 цифр");
      return false;
    }

    if (!daraId.trim()) {
      errors.daraId = 'Dara ID обязателен';
    } else if (!validatePhoneNumber(daraId)) {
      errors.daraId = 'Введите корректный Dara ID (номер телефона)';
    }

    if (!passcode.trim()) {
      errors.passcode = 'Пароль обязателен';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleJoin = async () => {
    if (!validateForm()) {
      return;
    }

    setIsJoining(true);
    setError("");
    
    try {
      console.log('🎮 Starting join process with Dara ID:', {
        gamePin,
        daraId,
        timestamp: new Date().toISOString()
      });

      // First check if game exists and is available
      console.log('🔍 Checking if game exists with PIN:', gamePin);
      const gameCheck = await apiClient.getGameByPin(gamePin);
      
      console.log('🔍 Game check response:', {
        success: gameCheck.success,
        error: gameCheck.error,
        data: gameCheck.success ? {
          id: gameCheck.data?.id,
          status: gameCheck.data?.status,
          playersCount: gameCheck.data?.playersCount
        } : null
      });
      
      if (!gameCheck.success) {
        const errorText = gameCheck.error || "Unknown error";
        
        if (errorText.includes("Game not found") || errorText.includes("404")) {
          throw new Error(`Игра с PIN ${gamePin} не найдена. Проверьте правильность кода или спросите у учителя актуальный PIN.`);
        } else if (errorText.includes("401") || errorText.includes("Unauthorized")) {
          throw new Error("Ошибка доступа. Попробуйте перезагрузить страницу.");
        } else if (errorText.includes("500") || errorText.includes("Internal Server")) {
          throw new Error("Временные проблемы с сервером. Попробуйте через несколько секунд.");
        } else if (errorText.includes("Failed to fetch") || errorText.includes("NetworkError")) {
          throw new Error("Проблемы с подключением к интернету. Проверьте соединение и попробуйте еще раз.");
        } else {
          throw new Error(`Не удалось найти игру: ${errorText}`);
        }
      }

      // Allow joining games in different states for better user experience
      if (gameCheck.data.status === 'finished') {
        throw new Error("Игра уже завершена. Спросите у учителя о новой игре.");
      }

      // Join the game using the new Dara ID API
      console.log('🎮 Joining game with Dara ID...');
      const joinResponse = await apiClient.joinGameWithDaraId(gamePin, daraId, passcode);

      console.log('🎮 Join game response:', {
        success: joinResponse.success,
        error: joinResponse.error,
        hasParticipant: !!joinResponse.data?.participantId,
        hasGameSession: !!joinResponse.data?.gameSession,
        participantInfo: joinResponse.data ? {
          participantId: joinResponse.data.participantId,
          firstName: joinResponse.data.firstName,
          lastName: joinResponse.data.lastName,
          avatarUrl: joinResponse.data.avatarUrl,
          rejoin: joinResponse.data.rejoin
        } : null,
        gameInfo: joinResponse.data?.gameSession ? {
          id: joinResponse.data.gameSession.id,
          pin: joinResponse.data.gameSession.pin,
          status: joinResponse.data.gameSession.status,
          questionsCount: joinResponse.data.gameSession.questionsCount
        } : null
      });

      if (!joinResponse.success) {
        const errorText = joinResponse.error || "Unknown error";
        
        if (errorText.includes("Student not found") || errorText.includes("404")) {
          throw new Error("Студент не найден. Проверьте Dara ID или зарегистрируйтесь сначала.");
        } else if (errorText.includes("Invalid passcode") || errorText.includes("401")) {
          throw new Error("Неверный пароль. Проверьте данные и попробуйте еще раз.");
        } else if (errorText.includes("Invalid Dara ID format")) {
          throw new Error("Неверный формат Dara ID. Проверьте номер телефона.");
        } else if (errorText.includes("Game has already started") || errorText.includes("423")) {
          throw new Error("Игра уже началась. Спросите у учителя о новой игре.");
        } else if (errorText.includes("Game not found") || errorText.includes("404")) {
          throw new Error("Игра не найдена. Проверьте PIN-код.");
        } else if (errorText.includes("Failed to fetch") || errorText.includes("NetworkError")) {
          throw new Error("Проблемы с подключением к интернету. Проверьте соединение и попробуйте еще раз.");
        } else {
          throw new Error(`Не удалось присоединиться к игре: ${errorText}`);
        }
      }

      // Enhanced validation of response data
      if (!joinResponse.data) {
        console.error('❌ No data in join response');
        throw new Error("Сервер не вернул данные. Попробуйте еще раз.");
      }
      
      if (!joinResponse.data.participantId) {
        console.error('❌ No participant data in join response');
        throw new Error("Не удалось создать участника. Попробуйте еще раз.");
      }
      
      if (!joinResponse.data.gameSession) {
        console.error('❌ No game session data in join response');
        throw new Error("Не удалось получить данные игры. Попробуйте еще раз.");
      }
      
      // Validate essential participant fields
      if (!joinResponse.data.participantId || !joinResponse.data.firstName || !joinResponse.data.lastName) {
        console.error('❌ Invalid participant data:', joinResponse.data);
        throw new Error("Некорректные данные участника. Попробуйте еще раз.");
      }
      
      // Validate essential game session fields
      if (!joinResponse.data.gameSession.id || !joinResponse.data.gameSession.pin) {
        console.error('❌ Invalid game session data:', joinResponse.data.gameSession);
        throw new Error("Некорректные данные игровой сессии. Попробуйте еще раз.");
      }

      console.log('✅ Successfully joined game with Dara ID, validation passed');
      
      // Create player object compatible with existing system
      const playerData = {
        id: joinResponse.data.participantId,
        nickname: `${joinResponse.data.firstName} ${joinResponse.data.lastName}`,
        name: `${joinResponse.data.firstName} ${joinResponse.data.lastName}`,
        avatar: joinResponse.data.avatarUrl,
        firstName: joinResponse.data.firstName,
        lastName: joinResponse.data.lastName,
        avatarUrl: joinResponse.data.avatarUrl,
        daraId: daraId.replace(/\D/g, ''),
        status: 'connected',
        score: 0,
        correctAnswers: 0,
        totalAnswers: 0,
        averageTime: 0,
        streak: 0,
        joinedAt: Date.now(),
        isOnline: true
      };

      const gameData = {
        player: playerData,
        gameSession: joinResponse.data.gameSession,
        rejoin: joinResponse.data.rejoin || false
      };
      
      // Successfully joined - call the parent handler
      onJoinGame(gameData);
    } catch (error) {
      console.error('❌ Join game error:', error);
      
      let errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка. Попробуйте еще раз.';
      
      // Handle network errors more gently for students
      if (error instanceof Error && (
        error.message.includes('Failed to fetch') || 
        error.message.includes('NetworkError') ||
        error.message.includes('fetch') ||
        error.name === 'TypeError'
      )) {
        errorMessage = "Попробуйте еще раз через пару секунд";
      }
      
      setError(errorMessage);
      onGameJoinError?.(errorMessage);
    } finally {
      setIsJoining(false);
    }
  };

  const handlePinChange = (value: string) => {
    // Only allow digits and limit to 6 characters
    const cleanPin = value.replace(/\D/g, '').slice(0, 6);
    setGamePin(cleanPin);
    
    // Clear error when user starts typing
    if (error) setError("");
  };

  const handleDaraIdChange = (value: string) => {
    // Auto-format phone number as user types
    const cleanValue = value.replace(/\D/g, '');
    let formatted = cleanValue;
    
    if (cleanValue.length > 0) {
      if (cleanValue.startsWith('8')) {
        formatted = `+7 (${cleanValue.slice(1, 4)}) ${cleanValue.slice(4, 7)}-${cleanValue.slice(7, 9)}-${cleanValue.slice(9)}`;
      } else if (cleanValue.startsWith('7')) {
        formatted = `+7 (${cleanValue.slice(1, 4)}) ${cleanValue.slice(4, 7)}-${cleanValue.slice(7, 9)}-${cleanValue.slice(9)}`;
      } else if (cleanValue.length <= 10) {
        formatted = `+7 (${cleanValue.slice(0, 3)}) ${cleanValue.slice(3, 6)}-${cleanValue.slice(6, 8)}-${cleanValue.slice(8)}`;
      }
    }

    setDaraId(formatted);

    // Clear validation error when user starts typing
    if (validationErrors.daraId) {
      setValidationErrors(prev => ({
        ...prev,
        daraId: undefined
      }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 via-purple-500 to-blue-500 flex flex-col relative overflow-hidden safe-area-inset-x safe-area-inset-y">
      {/* Top Navigation */}
      <div className="flex justify-between items-center p-4 sm:p-6 relative z-10">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onBack}
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 backdrop-blur-sm text-sm"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Назад
        </Button>
        
        <div className="flex items-center justify-center">
          <button
            onClick={onBack}
            className="w-10 h-10 sm:w-12 sm:h-12 transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-white/30 rounded-lg"
          >
            <img 
              src={daraLogo} 
              alt="DARA Logo" 
              className="w-full h-full object-contain"
            />
          </button>
        </div>
        
        <div className="w-12 sm:w-16"></div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 text-center text-white">
        {/* Error Display */}
        {error && (
          <div className="mb-4 sm:mb-6 w-full max-w-sm sm:max-w-md">
            <Alert variant="destructive" className="bg-red-500/20 border-red-500/30 text-red-100">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <AlertDescription className="text-xs sm:text-sm leading-relaxed">{error}</AlertDescription>
            </Alert>
          </div>
        )}

        {/* Connection Status Indicator */}
        {isJoining && (
          <div className="mb-4 sm:mb-6 w-full max-w-sm sm:max-w-md">
            <Alert className="bg-blue-500/20 border-blue-500/30 text-blue-100">
              <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
              <AlertDescription className="text-xs sm:text-sm">
                Подключение к игре с PIN {gamePin}...
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Welcome Message */}
        <div className="mb-8 sm:mb-12 lg:mb-16">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl mb-4 sm:mb-6 lg:mb-8 text-white px-4 break-words">
            Присоединиться к игре
          </h1>
          <p className="text-white/80 text-sm sm:text-base px-4">
            Войдите с помощью вашего Dara ID
          </p>
        </div>
      </div>

      {/* Bottom Action Section */}
      <div className="p-4 sm:p-6 space-y-3 sm:space-y-4 relative z-10 pb-safe">
        {/* Game PIN Input */}
        <div className="relative">
          <Input
            value={gamePin}
            onChange={(e) => handlePinChange(e.target.value)}
            placeholder="Введите PIN игры"
            className="w-full h-12 sm:h-14 text-center text-xl sm:text-2xl font-mono bg-white/10 border-2 border-white/30 text-white placeholder:text-white/60 rounded-xl sm:rounded-2xl backdrop-blur-sm focus:border-white/50 focus:bg-white/20 transition-all"
            maxLength={6}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
          />
        </div>
        
        {/* Dara ID Input */}
        <div className="relative">
          <Input
            value={daraId}
            onChange={(e) => handleDaraIdChange(e.target.value)}
            placeholder="+7 (777) 123-45-67"
            className={`w-full h-12 sm:h-14 text-center text-lg sm:text-xl bg-white/10 border-2 text-white placeholder:text-white/60 rounded-xl sm:rounded-2xl backdrop-blur-sm focus:border-white/50 focus:bg-white/20 transition-all ${
              validationErrors.daraId ? 'border-red-500/50' : 'border-white/30'
            }`}
            maxLength={18}
            inputMode="tel"
            autoComplete="tel"
          />
          {validationErrors.daraId && (
            <p className="text-red-200 text-xs mt-1 text-center">{validationErrors.daraId}</p>
          )}
        </div>

        {/* Passcode Input */}
        <div className="relative">
          <Input
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Введите пароль"
            type="password"
            className={`w-full h-12 sm:h-14 text-center text-lg sm:text-xl bg-white/10 border-2 text-white placeholder:text-white/60 rounded-xl sm:rounded-2xl backdrop-blur-sm focus:border-white/50 focus:bg-white/20 transition-all ${
              validationErrors.passcode ? 'border-red-500/50' : 'border-white/30'
            }`}
            autoComplete="current-password"
          />
          {validationErrors.passcode && (
            <p className="text-red-200 text-xs mt-1 text-center">{validationErrors.passcode}</p>
          )}
        </div>
        
        {/* Join Button */}
        <Button 
          onClick={handleJoin}
          disabled={!gamePin || !daraId || !passcode || gamePin.length !== 6 || isJoining}
          className={`w-full h-12 sm:h-14 rounded-xl sm:rounded-2xl text-lg sm:text-xl shadow-xl transition-all touch-manipulation ${
            !gamePin || !daraId || !passcode || gamePin.length !== 6 || isJoining
              ? "bg-gray-400 text-gray-600 cursor-not-allowed"
              : "bg-white text-gray-900 hover:bg-gray-100 active:bg-gray-200"
          }`}
        >
          {isJoining ? (
            <>
              <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 mr-2 animate-spin" />
              <span className="hidden sm:inline">Присоединение...</span>
              <span className="sm:hidden">Подключение...</span>
            </>
          ) : gamePin.length !== 6 ? (
            <>
              <span className="hidden sm:inline">{`Введите PIN (${gamePin.length}/6)`}</span>
              <span className="sm:hidden">{`PIN (${gamePin.length}/6)`}</span>
            </>
          ) : !daraId ? (
            "Введите Dara ID"
          ) : !passcode ? (
            "Введите пароль"
          ) : (
            "Присоединиться"
          )}
        </Button>

        {/* Login/Register Links */}
        <div className="flex justify-center space-x-4 text-white/80 text-sm">
          <button 
            onClick={onLogin}
            className="hover:text-white underline"
          >
            У меня есть Dara ID
          </button>
          <span>•</span>
          <button 
            onClick={onRegister}
            className="hover:text-white underline"
          >
            Создать Dara ID
          </button>
        </div>
      </div>

      {/* Help Text */}
      {!error && !isJoining && (
        <div className="text-center text-white/70 text-xs sm:text-sm px-4 sm:px-6 mb-3 sm:mb-4 pb-safe">
          <p>Попросите учителя показать PIN код игры на экране</p>
        </div>
      )}

      {/* Background decorative elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-white/10 rounded-full animate-pulse"></div>
        <div className="absolute top-1/3 right-1/4 w-3 h-3 bg-white/5 rounded-full animate-pulse delay-500"></div>
        <div className="absolute bottom-1/3 left-1/5 w-1.5 h-1.5 bg-white/15 rounded-full animate-pulse delay-1000"></div>
        <div className="absolute bottom-1/4 right-1/3 w-2.5 h-2.5 bg-white/8 rounded-full animate-pulse delay-1500"></div>
      </div>
    </div>
  );
}
