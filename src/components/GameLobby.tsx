import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { QrCode, Users, Play, Settings, Copy, Loader2, CheckCircle2, Clock, LogOut, AlertTriangle } from "lucide-react";
import { copyToClipboard } from "../utils/clipboard";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { QRCodeDisplay } from "./QRCodeDisplay";

import { apiClient } from "../utils/api";

interface Player {
  id: string;
  name: string;
  avatar: string;
  joinedAt: string;
  isOnline: boolean;
  // Enhanced participant fields
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  daraId?: string;
  status?: 'connected' | 'reconnected' | 'waiting';
  participantId?: string;
}

interface GameLobbyProps {
  gamePin: string;
  quizTitle: string;
  players: Player[];
  onStartGame: () => void;
  onConfigureGame?: () => void;
  isHost?: boolean;
  gameId?: string;
  currentPlayer?: any;
  onLeaveGame?: () => void;
}

export function GameLobby({
  gamePin,
  quizTitle,
  players: initialPlayers,
  onStartGame,
  onConfigureGame,
  isHost = false,
  gameId,
  currentPlayer,
  onLeaveGame
}: GameLobbyProps) {
  const [copied, setCopied] = useState(false);
  const [players, setPlayers] = useState(initialPlayers);
  const [isStarting, setIsStarting] = useState(false);
  const [showQR, setShowQR] = useState(false);

  // Update local players state when props change (managed by parent App component)
  useEffect(() => {
    setPlayers(initialPlayers);
  }, [initialPlayers]);

  const copyGamePin = async () => {
    try {
      const result = await copyToClipboard(gamePin, true);
      
      if (result.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        
        // Log the method used for debugging
        console.log(`PIN copied successfully using method: ${result.method}`);
      } else {
        console.error('Failed to copy PIN:', result.error);
        // The copyToClipboard function will handle showing the alert as fallback
      }
    } catch (error) {
      console.error('Unexpected error during PIN copy:', error);
    }
  };

  const handleStartGame = async () => {
    if (!gameId || players.length === 0 || isStarting) return;
    
    setIsStarting(true);
    try {
      // Check current game state first
      const gameState = await apiClient.getGameSession(gameId);
      
      if (gameState.success && gameState.data) {
        if (gameState.data.status === 'playing') {
          // Game already started, just proceed
          onStartGame();
          return;
        } else if (gameState.data.status === 'finished') {
          console.error('Игра уже завершена');
          alert('Игра уже завершена');
          return;
        }
      }
      
      const response = await apiClient.startGame(gameId);
      if (response.success) {
        onStartGame();
      } else {
        console.error('Start game error:', response.error);
        if (response.error?.includes('already started')) {
          // Game was started by another request, proceed anyway
          onStartGame();
        } else {
          alert(`Ошибка запуска игры: ${response.error}`);
        }
      }
    } catch (error) {
      console.error('Failed to start game:', error);
      alert('Не удалось запустить игру. Попробуйте снова.');
    } finally {
      setIsStarting(false);
    }
  };

  const getTimeAgo = (timestamp: string | number) => {
    const now = new Date();
    // Handle both timestamp formats (string or number)
    const joined = typeof timestamp === 'number' ? new Date(timestamp) : new Date(timestamp);
    const diffInSeconds = Math.floor((now.getTime() - joined.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Только что';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} мин назад`;
    return `${Math.floor(diffInSeconds / 3600)} ч назад`;
  };

  if (isHost) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600 p-4 sm:p-6 relative">
        <div className="max-w-7xl mx-auto">
          {/* Header - responsive text sizes */}
          <div className="text-center text-white mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2">Лобби игры</h1>
            <h2 className="text-lg sm:text-xl lg:text-2xl opacity-90 mb-1 truncate px-2">{quizTitle}</h2>
            <p className="text-sm sm:text-base opacity-75 px-4">Ученики могут присоединиться, используя PIN или QR-код ниже</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
            {/* Game PIN Display */}
            <Card className="text-center border-2 sm:border-4 border-yellow-400 shadow-2xl">
              <CardHeader className="bg-yellow-50 p-4 sm:p-6">
                <CardTitle className="flex items-center justify-center gap-2 text-lg sm:text-xl lg:text-2xl">
                  <QrCode className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-yellow-600" />
                  Код для входа
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 lg:p-8">
                {/* Large PIN Display - responsive */}
                <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl mb-4 sm:mb-6 shadow-xl">
                  <div 
                    className="text-4xl sm:text-6xl lg:text-8xl font-black font-mono tracking-wide sm:tracking-wider mb-2 select-all cursor-pointer hover:bg-white/10 rounded-lg px-2 sm:px-4 py-2 transition-all"
                    title="Нажмите для выделения PIN кода"
                    onClick={(e) => {
                      // Select the PIN text when clicked
                      const selection = window.getSelection();
                      const range = document.createRange();
                      range.selectNodeContents(e.target as Element);
                      selection?.removeAllRanges();
                      selection?.addRange(range);
                    }}
                  >
                    {gamePin}
                  </div>
                  <p className="text-sm sm:text-lg lg:text-xl opacity-90">daragame.figma.site</p>
                </div>

                <div className="flex flex-col gap-2 sm:gap-3 mb-4">
                  <Button 
                    onClick={copyGamePin} 
                    variant="outline" 
                    size="lg"
                    className="w-full h-10 sm:h-12 text-sm sm:text-base"
                  >
                    {copied ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" />
                        Скопировано!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Скопировать PIN
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={() => setShowQR(!showQR)} 
                    variant="outline" 
                    size="lg"
                    className="w-full h-10 sm:h-12 text-sm sm:text-base"
                  >
                    <QrCode className="w-4 h-4 mr-2" />
                    {showQR ? 'Скрыть QR' : 'Показать QR'}
                  </Button>
                </div>

                {showQR && (
                  <div className="mt-4">
                    <QRCodeDisplay 
                      value={`${window.location.origin}/join?pin=${gamePin}`}
                      gamePin={gamePin}
                      size={160}
                      className="mx-auto sm:hidden"
                      showControls={false}
                    />
                    <QRCodeDisplay 
                      value={`${window.location.origin}/join?pin=${gamePin}`}
                      gamePin={gamePin}
                      size={200}
                      className="mx-auto hidden sm:block"
                      showControls={true}
                    />
                  </div>
                )}

                <div className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
                  QR-код направляет студентов сразу к выбору аватара и имени
                </div>
                
                {/* Hint for manual copying - only on larger screens */}
                <div className="hidden sm:block text-xs text-slate-500 mt-2 p-2 bg-slate-50 rounded-lg">
                  💡 Совет: Если кнопка "Скопировать" не работает, просто выделите PIN выше и нажмите Ctrl+C (или Cmd+C на Mac)
                </div>
              </CardContent>
            </Card>

            {/* Players List */}
            <Card className="shadow-2xl">
              <CardHeader className="bg-blue-50 p-4 sm:p-6">
                <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                  <span className="flex items-center gap-2 text-lg sm:text-xl">
                    <Users className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                    Игроки в игре
                  </span>
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <Badge 
                      variant={players.length > 0 ? "default" : "secondary"} 
                      className="text-sm sm:text-base lg:text-lg px-2 sm:px-3 py-1"
                    >
                      {players.length} присоединились
                    </Badge>
                    <div className="w-2 h-2 sm:w-3 sm:h-3 bg-green-500 rounded-full animate-pulse" title="Live updates" />
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {players.length === 0 ? (
                  <div className="text-center py-8 sm:py-12 text-slate-500 px-4">
                    <Users className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-base sm:text-lg mb-2">Ожидание игроков...</p>
                    <p className="text-sm">Поделитесь PIN-кодом со своими учениками</p>
                  </div>
                ) : (
                  <div className="max-h-64 sm:max-h-80 lg:max-h-96 overflow-y-auto p-3 sm:p-4">
                    <div className="space-y-2">
                      {players.map((player, index) => {
                        // Determine display name and avatar
                        const displayName = player.firstName && player.lastName 
                          ? `${player.firstName} ${player.lastName}`
                          : (player.nickname || player.name);
                        
                        const displayAvatar = player.avatarUrl || player.avatar;
                        
                        // Determine status
                        const isOnline = player.isOnline !== undefined ? player.isOnline : true;
                        const status = player.status || (isOnline ? 'connected' : 'waiting');
                        
                        return (
                          <div key={player.id || player.participantId} className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                            <div className="text-sm sm:text-lg font-semibold text-slate-500 min-w-[20px] sm:min-w-[24px]">
                              #{index + 1}
                            </div>
                            <Avatar className="w-8 h-8 sm:w-10 sm:h-10 border-2 border-white shadow-md">
                              <AvatarFallback className="text-sm sm:text-lg">
                                {displayAvatar}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-slate-800 text-sm sm:text-base truncate">
                                {displayName}
                              </div>
                              <div className="text-xs sm:text-sm text-slate-500 flex items-center gap-1">
                                <Clock className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate">{getTimeAgo(player.joinedAt)}</span>
                                {player.daraId && (
                                  <span className="text-slate-400">•</span>
                                )}
                                {player.daraId && (
                                  <span className="truncate">ID: {player.daraId}</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                              <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                                status === 'connected' ? 'bg-green-500' : 
                                status === 'reconnected' ? 'bg-blue-500' : 
                                'bg-gray-400'
                              }`} />
                              <span className="text-xs text-slate-500 hidden sm:inline">
                                {status === 'connected' ? 'Онлайн' : 
                                 status === 'reconnected' ? 'Переподключен' : 
                                 'Офлайн'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Host Controls - responsive */}
          <div className="flex flex-col sm:flex-row justify-center items-stretch sm:items-center gap-3 sm:gap-4 mt-6 sm:mt-8 px-4 sm:px-0">
            {onConfigureGame && (
              <Button 
                onClick={onConfigureGame} 
                variant="outline" 
                size="lg"
                className="text-sm sm:text-base lg:text-lg px-4 sm:px-6 lg:px-8 py-2 sm:py-3 order-2 sm:order-1"
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                <span className="hidden sm:inline">Настройки игры</span>
                <span className="sm:hidden">Настройки</span>
              </Button>
            )}
            <Button 
              onClick={handleStartGame} 
              size="lg" 
              className="bg-green-600 hover:bg-green-700 active:bg-green-800 text-sm sm:text-base lg:text-lg px-4 sm:px-6 lg:px-8 py-3 sm:py-3 shadow-xl order-1 sm:order-2"
              disabled={players.length === 0 || isStarting}
              title={players.length === 0 ? "Waiting for players to join..." : ""}
            >
              {isStarting ? (
                <>
                  <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 mr-2 animate-spin" />
                  <span className="hidden sm:inline">Запуск игры...</span>
                  <span className="sm:hidden">Запуск...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                  {players.length === 0 ? (
                    <>
                      <span className="hidden sm:inline">Ожидание игроков...</span>
                      <span className="sm:hidden">Ожидание...</span>
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">
                        {`Начать игру (${players.length} игрок${players.length === 1 ? '' : players.length < 5 ? 'а' : 'ов'})`}
                      </span>
                      <span className="sm:hidden">
                        Начать ({players.length})
                      </span>
                    </>
                  )}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Student/Player view (mobile-optimized)
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600 p-4 flex items-center justify-center relative safe-area-inset-x safe-area-inset-y">
      {/* Leave Game Button for Students */}
      {onLeaveGame && (
        <div className="absolute top-4 left-4 z-50 safe-area-inset-t safe-area-inset-l">
          <Button
            onClick={onLeaveGame}
            variant="ghost"
            size="sm"
            className="bg-white/90 backdrop-blur-sm border-white/30 hover:bg-white text-gray-700 hover:text-gray-900 shadow-lg text-sm h-9"
          >
            <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Выйти
          </Button>
        </div>
      )}
      
      <Card className="w-full max-w-sm sm:max-w-md shadow-2xl mx-4">
        <CardHeader className="text-center bg-gradient-to-r from-purple-50 to-blue-50 p-4 sm:p-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
            <Users className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
          </div>
          <CardTitle className="text-lg sm:text-xl text-slate-800">
            Вы в игре!
          </CardTitle>
          <div className="text-sm sm:text-base text-slate-600 font-medium truncate px-2">{quizTitle}</div>
        </CardHeader>
        
        <CardContent className="text-center space-y-4 sm:space-y-6 p-4 sm:p-6">
          {/* Game PIN Display - responsive */}
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 sm:p-6 rounded-xl">
            <div className="text-2xl sm:text-3xl lg:text-4xl font-bold font-mono tracking-wide sm:tracking-wider mb-1">
              {gamePin}
            </div>
            <div className="text-purple-100 text-xs sm:text-sm">PIN игры</div>
          </div>

          {/* Players Count - responsive */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 p-3 sm:p-4 bg-slate-50 rounded-xl">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600 flex-shrink-0" />
            <span className="text-base sm:text-lg font-medium text-slate-800 leading-tight">
              {players.length} игрок{players.length === 1 ? '' : players.length < 5 ? 'а' : 'ов'} присоединились
            </span>
          </div>

          {/* Waiting Message - responsive */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex justify-center">
              <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 text-purple-600 animate-spin" />
            </div>
            <div className="text-slate-600 space-y-2">
              <div className="text-base sm:text-lg font-medium">Ожидание учителя...</div>
              <div className="text-sm text-slate-500 leading-relaxed px-2">
                Вы успешно присоединились! Учитель скоро запустит викторину.
              </div>
              <div className="text-xs text-slate-400 leading-relaxed">
                ✅ Подключение установлено • 🔄 Обновления в реальном времени
              </div>
            </div>
          </div>

          {/* Player List Preview - responsive */}
          {players.length > 0 && (
            <div className="border-t pt-3 sm:pt-4">
              <div className="text-xs sm:text-sm font-medium text-slate-600 mb-2 sm:mb-3">
                Игроки в этой игре:
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                {players.slice(0, 6).map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-1 bg-white px-2 py-1 rounded-full border text-xs"
                  >
                    <span className="text-sm">{player.avatar}</span>
                    <span className="text-slate-600 max-w-[50px] sm:max-w-[60px] truncate">
                      {player.nickname || player.name}
                    </span>
                  </div>
                ))}
                {players.length > 6 && (
                  <div className="bg-slate-100 px-2 py-1 rounded-full border text-xs text-slate-500">
                    +{players.length - 6} ещё
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}