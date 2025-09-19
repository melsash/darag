import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";
import { Loader2, User, Lock, ArrowRight, ArrowLeft, UserPlus } from "lucide-react";
import { DaraIdLoginData } from "../types/dara-id";
import { validatePhoneNumber, formatPhoneNumber } from "../utils/thinking-style-quiz";
import daraLogo from 'figma:asset/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png';

interface DaraIdLoginProps {
  onLogin: (daraId: string, passcode: string) => void;
  onRegister: () => void;
  onBack?: () => void;
}

export function DaraIdLogin({ onLogin, onRegister, onBack }: DaraIdLoginProps) {
  const [loginData, setLoginData] = useState<DaraIdLoginData>({
    daraId: '',
    passcode: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<Partial<DaraIdLoginData>>({});

  const validateForm = (): boolean => {
    const errors: Partial<DaraIdLoginData> = {};

    if (!loginData.daraId.trim()) {
      errors.daraId = 'Dara ID обязателен';
    } else if (!validatePhoneNumber(loginData.daraId)) {
      errors.daraId = 'Введите корректный Dara ID (номер телефона)';
    }

    if (!loginData.passcode.trim()) {
      errors.passcode = 'Пароль обязателен';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      // Here you would normally authenticate with backend
      // For now, we'll simulate the login
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Simulate authentication
      const isValid = loginData.passcode.length >= 4; // Simple validation for demo
      
      if (isValid) {
        onLogin(loginData.daraId, loginData.passcode);
      } else {
        setError("Неверный Dara ID или пароль");
      }
    } catch (err) {
      setError("Ошибка входа. Попробуйте еще раз.");
    } finally {
      setIsLoading(false);
    }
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

    setLoginData(prev => ({
      ...prev,
      daraId: formatted
    }));

    // Clear validation error when user starts typing
    if (validationErrors.daraId) {
      setValidationErrors(prev => ({
        ...prev,
        daraId: undefined
      }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 via-purple-500 to-blue-500 flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center p-4 sm:p-6 relative z-10">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onBack}
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 backdrop-blur-sm"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Назад
        </Button>
        
        <div className="flex items-center justify-center">
          <img 
            src={daraLogo} 
            alt="DARA Logo" 
            className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
          />
        </div>
        
        <div className="w-20"></div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 pb-6">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-900">
              Вход в Dara ID
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Войдите с помощью вашего Dara ID и пароля
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              <div>
                <Label htmlFor="daraId">Dara ID (номер телефона) *</Label>
                <Input
                  id="daraId"
                  value={loginData.daraId}
                  onChange={(e) => handleDaraIdChange(e.target.value)}
                  placeholder="+7 (777) 123-45-67"
                  className={validationErrors.daraId ? 'border-red-500' : ''}
                />
                {validationErrors.daraId && (
                  <p className="text-red-500 text-sm mt-1">{validationErrors.daraId}</p>
                )}
              </div>

              <div>
                <Label htmlFor="passcode">Пароль *</Label>
                <Input
                  id="passcode"
                  type="password"
                  value={loginData.passcode}
                  onChange={(e) => setLoginData(prev => ({ ...prev, passcode: e.target.value }))}
                  placeholder="Введите пароль"
                  className={validationErrors.passcode ? 'border-red-500' : ''}
                />
                {validationErrors.passcode && (
                  <p className="text-red-500 text-sm mt-1">{validationErrors.passcode}</p>
                )}
              </div>

              <Button 
                onClick={handleLogin} 
                className="w-full" 
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Вход...
                  </>
                ) : (
                  <>
                    <User className="w-4 h-4 mr-2" />
                    Войти
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>

              <div className="text-center">
                <p className="text-gray-600 text-sm mb-4">
                  Нет Dara ID?
                </p>
                <Button 
                  variant="outline" 
                  onClick={onRegister}
                  className="w-full"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Зарегистрироваться
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Help Text */}
      <div className="text-center text-white/70 text-xs sm:text-sm px-4 sm:px-6 mb-3 sm:mb-4 pb-safe">
        <p>Dara ID - это ваш номер телефона, который вы указали при регистрации</p>
      </div>
    </div>
  );
}


