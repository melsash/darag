import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Alert, AlertDescription } from "./ui/alert";
import { Gamepad, User, ArrowRight, Loader2, AlertCircle, HelpCircle, Edit2 } from "lucide-react";
import { apiClient } from "../utils/api";
import { StudentGameInstructions } from "./StudentGameInstructions";
import daraLogo from 'figma:asset/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png';

interface JoinGameProps {
  onJoinGame: (gameData: any) => void;
  onGameJoinError?: (error: string) => void;
  initialGamePin?: string;
  onBack?: () => void;
}

const AVATAR_OPTIONS = [
  "🐱", "🐶", "🐸", "🦊", "🐻", "🐼", "🐯", "🦁",
  "🐮", "🐷", "🐵", "🐔", "🐧", "🦄", "🦆", "🐺"
];

export function JoinGame({ onJoinGame, onGameJoinError, initialGamePin, onBack }: JoinGameProps) {
  const [gamePin, setGamePin] = useState(initialGamePin || "");
  const [nickname, setNickname] = useState("Лео");
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_OPTIONS[3]); // 🦊 Fox as default
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState("");
  const [showInstructions, setShowInstructions] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);

  const handleJoin = async () => {
    if (gamePin && nickname) {
      setIsJoining(true);
      setError("");
      
      try {
        console.log('🎮 Starting join process:', {
          gamePin,
          nickname,
          timestamp: new Date().toISOString()
        });

        // Skip health check for better student connectivity
        console.log('🔍 Attempting to join game directly...');
        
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
          // Parse different error types and provide user-friendly messages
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
        // Note: Allow joining both 'waiting' and 'playing' games

        // Join the game
        console.log('🎮 Attempting to join game:', {
          gamePin,
          playerName: nickname,
          playerAvatar: selectedAvatar
        });
        
        const joinResponse = await apiClient.joinGame({
          gamePin,
          playerName: nickname,
          playerAvatar: selectedAvatar
        });

        console.log('🎮 Join game response:', {
          success: joinResponse.success,
          error: joinResponse.error,
          hasPlayer: !!joinResponse.data?.player,
          hasGameSession: !!joinResponse.data?.gameSession,
          playerInfo: joinResponse.data?.player ? {
            id: joinResponse.data.player.id,
            nickname: joinResponse.data.player.nickname || joinResponse.data.player.name,
            score: joinResponse.data.player.score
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
          
          if (errorText.includes("Player name already exists") || errorText.includes("Player name already taken")) {
            throw new Error(`Имя "${nickname}" уже занято в этой игре. Выберите другое имя.`);
          } else if (errorText.includes("Game is full")) {
            throw new Error("В игре уже максимальное количество участников. Попробуйте позже.");
          } else if (errorText.includes("Game not found")) {
            throw new Error("Игра была завершена или отменена учителем.");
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
        
        if (!joinResponse.data.player) {
          console.error('❌ No player data in join response');
          throw new Error("Не удалось создать игрока. Попробуйте еще раз.");
        }
        
        if (!joinResponse.data.gameSession) {
          console.error('❌ No game session data in join response');
          throw new Error("Не удалось получить данные игры. Попробуйте еще раз.");
        }
        
        // Validate essential player fields
        if (!joinResponse.data.player.id || !joinResponse.data.player.nickname) {
          console.error('❌ Invalid player data:', joinResponse.data.player);
          throw new Error("Некорректные данные игрока. Попробуйте еще раз.");
        }
        
        // Validate essential game session fields
        if (!joinResponse.data.gameSession.id || !joinResponse.data.gameSession.pin) {
          console.error('❌ Invalid game session data:', joinResponse.data.gameSession);
          throw new Error("Некорректные данные игровой сессии. Попробуйте еще раз.");
        }

        console.log('✅ Successfully joined game, validation passed');
        
        // Successfully joined - call the parent handler
        onJoinGame(joinResponse.data);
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
    }
  };

  const handlePinChange = (value: string) => {
    // Only allow digits and limit to 6 characters
    const cleanPin = value.replace(/\D/g, '').slice(0, 6);
    setGamePin(cleanPin);
    
    // Clear error when user starts typing
    if (error) setError("");
  };

  const handleNicknameChange = (value: string) => {
    // Limit to 20 characters
    const cleanNickname = value.slice(0, 20);
    setNickname(cleanNickname);
    
    // Clear error when user starts typing
    if (error) setError("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 via-purple-500 to-blue-500 flex flex-col relative overflow-hidden safe-area-inset-x safe-area-inset-y">
      {/* Top Navigation - Responsive */}
      <div className="flex justify-between items-center p-4 sm:p-6 relative z-10">
        {/* Language Button */}
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 sm:px-4 backdrop-blur-sm text-sm"
        >
          🌐 RU
        </Button>
        
        {/* DARA Logo */}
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
        
        {/* Empty space for balance */}
        <div className="w-12 sm:w-16"></div>
      </div>

      {/* Main Content - Responsive */}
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

        {/* Avatar Display - Responsive */}
        <div className="mb-6 sm:mb-8">
          <button
            onClick={() => setShowInstructions(true)}
            className="w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 bg-transparent rounded-full flex items-center justify-center text-4xl sm:text-5xl lg:text-6xl shadow-2xl transition-transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-white/30 touch-manipulation"
          >
            {selectedAvatar}
          </button>
        </div>

        {/* Display Name - Responsive */}
        <div className="mb-8 sm:mb-12 lg:mb-16">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl mb-4 sm:mb-6 lg:mb-8 text-white px-4 break-words">
            {nickname}
          </h1>
        </div>
      </div>

      {/* Bottom Action Section - Responsive */}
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
        
        {/* Editable Name Field */}
        <div className="relative">
          {isEditingName ? (
            <Input
              value={nickname}
              onChange={(e) => handleNicknameChange(e.target.value)}
              onBlur={() => setIsEditingName(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setIsEditingName(false);
                }
              }}
              placeholder="Введите имя"
              className="w-full h-12 sm:h-14 text-center text-lg sm:text-xl bg-white/10 border-2 border-white/30 text-white placeholder:text-white/60 rounded-xl sm:rounded-2xl backdrop-blur-sm focus:border-white/50 focus:bg-white/20 transition-all"
              maxLength={20}
              autoComplete="given-name"
              autoFocus
            />
          ) : (
            <Button
              onClick={() => setIsEditingName(true)}
              variant="ghost"
              className="w-full h-12 sm:h-14 text-lg sm:text-xl text-white bg-white/10 border-2 border-white/30 rounded-xl sm:rounded-2xl backdrop-blur-sm hover:bg-white/20 active:bg-white/30 transition-all justify-between px-4 sm:px-6 touch-manipulation"
            >
              <span>Я {nickname}</span>
              <Edit2 className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            </Button>
          )}
        </div>
        
        {/* Ready Button */}
        <Button 
          onClick={handleJoin}
          disabled={!gamePin || !nickname || gamePin.length !== 6 || isJoining}
          className={`w-full h-12 sm:h-14 rounded-xl sm:rounded-2xl text-lg sm:text-xl shadow-xl transition-all touch-manipulation ${
            !gamePin || !nickname || gamePin.length !== 6 || isJoining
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
          ) : !nickname ? (
            "Введите имя"
          ) : (
            "Готов"
          )}
        </Button>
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

      {/* Avatar Selection Modal - Responsive */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 safe-area-inset-x safe-area-inset-y">
          <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 w-full max-w-xs sm:max-w-sm max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg sm:text-xl mb-3 sm:mb-4 text-gray-900 text-center">
              Выбери аватар
            </h3>
            
            <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
              {AVATAR_OPTIONS.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  onClick={() => {
                    setSelectedAvatar(avatar);
                    setShowInstructions(false);
                  }}
                  className={`
                    w-12 h-12 sm:w-14 sm:h-14 rounded-lg sm:rounded-xl border-2 flex items-center justify-center text-xl sm:text-2xl
                    transition-all hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-purple-500 touch-manipulation
                    ${selectedAvatar === avatar 
                      ? 'border-purple-500 bg-purple-50 scale-105 sm:scale-110' 
                      : 'border-gray-200 hover:border-purple-300'
                    }
                  `}
                  aria-label={`Select avatar ${avatar}`}
                >
                  {avatar}
                </button>
              ))}
            </div>

            <Button
              onClick={() => setShowInstructions(false)}
              variant="outline"
              className="w-full h-10 sm:h-11 text-sm sm:text-base"
            >
              Закрыть
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}