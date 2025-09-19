import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { 
  User, 
  Trophy, 
  Coins, 
  History, 
  Settings, 
  LogOut, 
  Star,
  Calendar,
  School,
  Phone,
  Award,
  TrendingUp
} from "lucide-react";
import { DaraStudent, QuizHistoryEntry } from "../types/dara-id";
import { getAvatarInfo } from "../utils/thinking-style-quiz";
// import daraLogo from '../assets/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png';

interface StudentPersonalPageProps {
  student: DaraStudent;
  onJoinGame: () => void;
  onLogout: () => void;
  onBack?: () => void;
}

export function StudentPersonalPage({ student, onJoinGame, onLogout, onBack }: StudentPersonalPageProps) {
  const [activeTab, setActiveTab] = useState("profile");
  const avatarInfo = getAvatarInfo(student.thinkingStyle.avatarType);

  // Use real quiz history data from student profile
  const quizHistory: QuizHistoryEntry[] = student.quizHistory || [];

  const totalCoins = quizHistory.reduce((sum, quiz) => sum + quiz.coinsEarned, 0);
  const totalQuizzes = quizHistory.length;
  const averageScore = quizHistory.length > 0 
    ? Math.round(quizHistory.reduce((sum, quiz) => sum + quiz.score, 0) / quizHistory.length)
    : 0;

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
          <LogOut className="w-4 h-4 mr-2" />
          Выйти
        </Button>
        
        <div className="flex items-center justify-center">
          <img 
            src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiM2MzY2RjEiLz4KPHRleHQgeD0iMjAiIHk9IjI2IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7wn5GAPC90ZXh0Pgo8L3N2Zz4K" 
            alt="DARA Logo" 
            className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
          />
        </div>
        
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onLogout}
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 backdrop-blur-sm"
        >
          <Settings className="w-4 h-4" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 px-4 sm:px-6 pb-6">
        <Card className="w-full max-w-4xl mx-auto">
          <CardHeader className="text-center bg-gradient-to-r from-purple-50 to-blue-50">
            {/* Student Avatar and Basic Info */}
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <Avatar className="w-20 h-20 border-4 border-white shadow-lg">
                  <AvatarFallback className="text-3xl bg-gradient-to-r from-purple-400 to-blue-400 text-white">
                    {avatarInfo.emoji}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-2 -right-2 bg-white rounded-full p-1 shadow-md">
                  <div className={`w-6 h-6 rounded-full bg-gradient-to-r ${avatarInfo.color} flex items-center justify-center text-white text-xs font-bold`}>
                    {student.thinkingStyle.dominantStyle.charAt(0).toUpperCase()}
                  </div>
                </div>
              </div>
              
              <div className="text-center">
                <h1 className="text-2xl font-bold text-gray-900">
                  {student.firstName} {student.lastName}
                </h1>
                <p className="text-gray-600">{avatarInfo.name}</p>
                <Badge variant="secondary" className="mt-2">
                  Dara ID: {student.daraId}
                </Badge>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <div className="text-center">
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <Coins className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-gray-900">{totalCoins}</div>
                  <div className="text-sm text-gray-600">Монеты</div>
                </div>
              </div>
              <div className="text-center">
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <Trophy className="w-6 h-6 text-orange-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-gray-900">{averageScore}</div>
                  <div className="text-sm text-gray-600">Средний балл</div>
                </div>
              </div>
              <div className="text-center">
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <History className="w-6 h-6 text-green-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-gray-900">{totalQuizzes}</div>
                  <div className="text-sm text-gray-600">Викторин</div>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="profile">Профиль</TabsTrigger>
                <TabsTrigger value="history">История</TabsTrigger>
                <TabsTrigger value="achievements">Достижения</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-6">
                <ProfileTab student={student} avatarInfo={avatarInfo} />
              </TabsContent>

              <TabsContent value="history" className="space-y-6">
                <HistoryTab quizHistory={quizHistory} />
              </TabsContent>

              <TabsContent value="achievements" className="space-y-6">
                <AchievementsTab student={student} quizHistory={quizHistory} />
              </TabsContent>
            </Tabs>

            {/* Join Game Button */}
            <div className="mt-8 text-center">
              <Button 
                onClick={onJoinGame}
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-3 text-lg"
              >
                Присоединиться к игре
                <Trophy className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Profile Tab Component
function ProfileTab({ student, avatarInfo }: { student: DaraStudent; avatarInfo: any }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Личная информация</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center space-x-3">
            <User className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-600">Имя</p>
              <p className="font-medium">{student.firstName} {student.lastName}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Phone className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-600">Dara ID</p>
              <p className="font-medium font-mono">{student.daraId}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Calendar className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-600">Дата рождения</p>
              <p className="font-medium">{new Date(student.dateOfBirth).toLocaleDateString('ru-RU')}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <School className="w-5 h-5 text-gray-400" />
            <div>
              <p className="text-sm text-gray-600">Школа</p>
              <p className="font-medium">{student.school}</p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Стиль мышления</h3>
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-6">
          <div className="text-center">
            <div className="text-4xl mb-2">{avatarInfo.emoji}</div>
            <h4 className="text-xl font-semibold text-gray-900">{avatarInfo.name}</h4>
            <p className="text-gray-600">{avatarInfo.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// History Tab Component
function HistoryTab({ quizHistory }: { quizHistory: QuizHistoryEntry[] }) {
  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">История викторин</h3>
      {quizHistory.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-6xl mb-4">📚</div>
          <h4 className="text-lg font-semibold text-gray-600 mb-2">Пока нет истории викторин</h4>
          <p className="text-gray-500">Участвуйте в играх, чтобы увидеть здесь свои результаты!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {quizHistory.map((quiz) => (
            <Card key={quiz.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900">{quiz.quizTitle}</h4>
                  <p className="text-sm text-gray-600">{quiz.subject}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(quiz.completedAt).toLocaleDateString('ru-RU')} в {new Date(quiz.completedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900">{quiz.score}</div>
                  <div className="text-sm text-gray-600">{quiz.correctAnswers}/{quiz.totalQuestions}</div>
                  <div className="text-xs text-yellow-600">+{quiz.coinsEarned} монет</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Achievements Tab Component
function AchievementsTab({ student, quizHistory }: { student: DaraStudent; quizHistory: QuizHistoryEntry[] }) {
  const achievements = [
    {
      id: "first_quiz",
      title: "Первая викторина",
      description: "Завершите свою первую викторину",
      icon: "🎯",
      unlocked: quizHistory.length > 0,
      progress: quizHistory.length > 0 ? 100 : 0
    },
    {
      id: "high_score",
      title: "Высокий балл",
      description: "Наберите 900+ баллов в викторине",
      icon: "🏆",
      unlocked: quizHistory.some(q => q.score >= 900),
      progress: quizHistory.some(q => q.score >= 900) ? 100 : 0
    },
    {
      id: "coin_collector",
      title: "Коллекционер монет",
      description: "Заработайте 100+ монет",
      icon: "💰",
      unlocked: quizHistory.reduce((sum, q) => sum + q.coinsEarned, 0) >= 100,
      progress: Math.min(100, (quizHistory.reduce((sum, q) => sum + q.coinsEarned, 0) / 100) * 100)
    },
    {
      id: "quiz_master",
      title: "Мастер викторин",
      description: "Завершите 10 викторин",
      icon: "⭐",
      unlocked: quizHistory.length >= 10,
      progress: Math.min(100, (quizHistory.length / 10) * 100)
    }
  ];

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Достижения</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {achievements.map((achievement) => (
          <Card key={achievement.id} className={`p-4 ${achievement.unlocked ? 'bg-green-50 border-green-200' : 'bg-gray-50'}`}>
            <div className="flex items-center space-x-3">
              <div className={`text-3xl ${achievement.unlocked ? '' : 'grayscale opacity-50'}`}>
                {achievement.icon}
              </div>
              <div className="flex-1">
                <h4 className={`font-semibold ${achievement.unlocked ? 'text-green-900' : 'text-gray-600'}`}>
                  {achievement.title}
                </h4>
                <p className="text-sm text-gray-600">{achievement.description}</p>
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${achievement.unlocked ? 'bg-green-500' : 'bg-blue-500'}`}
                      style={{ width: `${achievement.progress}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{Math.round(achievement.progress)}%</p>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
