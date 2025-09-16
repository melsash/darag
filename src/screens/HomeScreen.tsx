import React from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { Plus, ChevronDown } from 'lucide-react';
import { useTranslation, interpolate, localeNames, availableLocales } from '../utils/localization';
import { UserRole, Screen } from '../types/game';
import daraLogo from 'figma:asset/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png';

interface HomeScreenProps {
  gameCodeInput: string;
  onGameCodeChange: (code: string) => void;
  onRoleSelect: (role: UserRole) => void;
  onScreenChange: (screen: Screen) => void;
}

export function HomeScreen({
  gameCodeInput,
  onGameCodeChange,
  onRoleSelect,
  onScreenChange
}: HomeScreenProps) {
  const { t, locale, setLocale } = useTranslation();

  const handleGameCodeChange = (value: string) => {
    const cleanCode = value.replace(/\D/g, '').slice(0, 6);
    onGameCodeChange(cleanCode);
  };

  const handleGameCodeSubmit = () => {
    if (gameCodeInput.trim()) {
      onRoleSelect('student');
      onScreenChange('join-game');
    }
  };

  const handleCreateQuiz = () => {
    onRoleSelect('teacher');
    onScreenChange('teacher-auth');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 via-purple-500 to-blue-500 flex flex-col relative overflow-hidden">
      {/* Top Navigation */}
      <div className="flex justify-between items-center p-6 relative z-10">
        {/* Language Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-4 py-2 backdrop-blur-sm"
            >
              🌐 {locale.toUpperCase()}
              <ChevronDown className="w-3 h-3 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="bg-white/95 backdrop-blur-sm border-white/30">
            {availableLocales.map((localeKey) => (
              <DropdownMenuItem 
                key={localeKey}
                onClick={() => setLocale(localeKey)}
                className="cursor-pointer hover:bg-gray-100/50"
              >
                {localeNames[localeKey]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        
        {/* Create Quiz Button */}
        <Button 
          onClick={handleCreateQuiz}
          variant="ghost" 
          size="sm" 
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-4 py-2 backdrop-blur-sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          {t.home.createQuiz}
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center text-white">
        {/* DARA Logo */}
        <div className="mb-12 relative">
          <div className="w-32 h-32 mx-auto mb-1 relative">
            <img 
              src={daraLogo} 
              alt="DARA Logo" 
              className="w-full h-full object-contain drop-shadow-2xl"
            />
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-4 -right-6 w-6 h-6">
            <div className="w-full h-full bg-white/20 rounded-full animate-pulse"></div>
          </div>
          <div className="absolute -bottom-2 -left-4 w-4 h-4">
            <div className="w-full h-full bg-white/15 rounded-full animate-pulse delay-1000"></div>
          </div>
        </div>

        {/* Title and Description */}
        <div className="max-w-md mx-auto mb-16">
          <h1 className="text-2xl font-semibold mb-4 text-white">
            {t.home.title}
          </h1>
          <p className="text-white/80 mb-8 leading-relaxed">
            {t.home.description}
          </p>
        </div>
      </div>

      {/* Bottom Action Section */}
      <div className="p-6 space-y-4 relative z-10">
        {/* Game Code Input */}
        <div className="relative">
          <Input
            value={gameCodeInput}
            onChange={(e) => handleGameCodeChange(e.target.value)}
            placeholder={t.home.enterPin}
            className="w-full h-14 text-center text-lg font-medium bg-white/10 border-2 border-white/30 text-white/100 placeholder:text-white rounded-2xl backdrop-blur-sm focus:border-white/50 focus:bg-white/20 transition-all"
            maxLength={6}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
          />
        </div>
        
        {/* Join Game Button */}
        <Button 
          onClick={gameCodeInput.length === 6 ? handleGameCodeSubmit : undefined}
          disabled={gameCodeInput.length !== 6}
          className={`
            w-full h-14 rounded-2xl text-lg font-medium shadow-xl transition-all
            ${gameCodeInput.length === 6 
              ? "bg-green-500 text-white hover:bg-green-600" 
              : "bg-gray-400 text-gray-600 cursor-not-allowed"
            }
          `}
        >
          {gameCodeInput.length === 6 
            ? t.home.connect 
            : gameCodeInput.length === 0
              ? t.home.connect 
              : interpolate(t.home.enterPinCount, { count: gameCodeInput.length })
          }
        </Button>
      </div>

      {/* Background decorative elements */}
      <div className="absolute inset-0 pointer-events-none">
        <svg className="absolute top-1/4 left-1/4 w-3 h-3 text-white/10 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
        </svg>
        <svg className="absolute top-1/3 right-1/4 w-4 h-4 text-white/5 animate-pulse" style={{animationDelay: '500ms'}} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
        </svg>
        <svg className="absolute bottom-1/3 left-1/5 w-2.5 h-2.5 text-white/15 animate-pulse" style={{animationDelay: '1000ms'}} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
        </svg>
        <svg className="absolute bottom-1/4 right-1/3 w-3.5 h-3.5 text-white/8 animate-pulse" style={{animationDelay: '1500ms'}} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
        </svg>
      </div>
    </div>
  );
}