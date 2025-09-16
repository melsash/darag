import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Loader2, RefreshCw, Home, GamepadIcon } from 'lucide-react';

interface SessionRestoreModalProps {
  isOpen: boolean;
  gamePin?: string;
  gameTitle?: string;
  playerName?: string;
  onRestore: () => void;
  onNewGame: () => void;
  isRestoring?: boolean;
}

export function SessionRestoreModal({
  isOpen,
  gamePin,
  gameTitle,
  playerName,
  onRestore,
  onNewGame,
  isRestoring = false
}: SessionRestoreModalProps) {
  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-600" />
            Восстановление сессии
          </DialogTitle>
          <DialogDescription>
            Найдена незавершенная игровая сессия
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Game Info */}
          {gameTitle && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <GamepadIcon className="w-4 h-4 text-blue-600" />
                    <span className="font-medium text-blue-900">{gameTitle}</span>
                  </div>
                  {gamePin && (
                    <div className="text-sm text-blue-700">
                      PIN: <span className="font-mono font-bold">{gamePin}</span>
                    </div>
                  )}
                  {playerName && (
                    <div className="text-sm text-blue-700">
                      Игрок: <span className="font-medium">{playerName}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Action Buttons */}
          <div className="space-y-3">
            <Button 
              onClick={onRestore}
              disabled={isRestoring}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700"
            >
              {isRestoring ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Восстанавливаем...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Продолжить игру
                </>
              )}
            </Button>
            
            <Button 
              onClick={onNewGame}
              variant="outline"
              disabled={isRestoring}
              className="w-full"
            >
              <Home className="w-4 h-4 mr-2" />
              Начать заново
            </Button>
          </div>
          
          <div className="text-xs text-center text-muted-foreground">
            Сессия будет автоматически удалена через 24 часа
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}