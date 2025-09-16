import React from 'react';
import { Button } from '../components/ui/button';
import { QuizCard } from '../components/QuizCard';
import { TeacherDashboardStats } from '../components/TeacherDashboardStats';
import { AuthDebugPanel } from '../components/AuthDebugPanel';
import { QuizSaveDebug } from '../components/QuizSaveDebug';
import { BookOpen, Plus, History, LogOut, User } from 'lucide-react';
import { useTranslation, interpolate } from '../utils/localization';
import { UserData, Quiz, UserRole, SyncState } from '../types/game';

interface TeacherDashboardProps {
  userData: UserData | null;
  userRole: UserRole;
  quizzes: Quiz[];
  gameHistory: any[];
  editingQuiz: Quiz | null;
  quizManagement: any;
  onCreateQuiz: () => void;
  onEditQuiz: (quiz: Quiz) => void;
  onShowHistory: () => void;
  onLogout: () => void;
  onScreenChange: (screen: string) => void;
}

export function TeacherDashboard({
  userData,
  quizzes,
  gameHistory,
  quizManagement,
  onCreateQuiz,
  onEditQuiz,
  onShowHistory,
  onLogout,
  onScreenChange
}: TeacherDashboardProps) {
  const { t } = useTranslation();

  const handleStartGame = async (quiz: Quiz) => {
    try {
      // Implementation moved to game management hook
      console.log('Starting game with quiz:', quiz.id);
      // This will be handled by the parent component
    } catch (error) {
      console.error('Failed to start game:', error);
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    const quizToDelete = quizzes.find(quiz => quiz.id === quizId);
    
    if (quizToDelete && window.confirm(`Вы уверены, что хотите удалить викторину "${quizToDelete.title}"? Это действие нельзя отменить.`)) {
      try {
        await quizManagement.deleteQuiz(quizId);
      } catch (error) {
        console.error('Failed to delete quiz:', error);
        alert('Не удалось удалить викторину. Попробуйте еще раз.');
      }
    }
  };



  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header with user info */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl mb-2">
              {interpolate(t.dashboard.welcome, { name: userData?.name?.split(' ')[0] || 'Учитель' })}
            </h1>
            <p className="text-muted-foreground">
              {userData?.school && `${userData.school} • `}
              {t.dashboard.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              onClick={onShowHistory} 
              variant="outline"
            >
              <History className="w-5 h-5 mr-2" />
              {t.dashboard.gameHistory}
            </Button>
            <Button 
              onClick={onLogout} 
              variant="ghost" 
              size="sm"
              className="text-muted-foreground"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Debug Panel */}
        {showDebugPanel && (
          <div className="space-y-6 mb-8">
            <AuthDebugPanel />
            <QuizSaveDebug />
          </div>
        )}

        {/* Dashboard Stats */}
        <TeacherDashboardStats
          totalQuizzes={quizzes.length}
          totalGamesPlayed={gameHistory.length}
          totalStudents={gameHistory.reduce((sum, session) => sum + session.playersCount, 0)}
          averageScore={gameHistory.length > 0 ? Math.floor(gameHistory.reduce((sum, session) => sum + session.averageScore, 0) / gameHistory.length) : 0}
        />

        {/* Main content area */}
        {quizzes.length === 0 ? (
          /* Empty state with centered Create Quiz button */
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-6">
              <BookOpen className="w-12 h-12 text-primary" />
            </div>
            <h2 className="text-2xl mb-3">{t.dashboard.createFirstQuiz}</h2>
            <p className="text-muted-foreground mb-8 max-w-md">
              {t.dashboard.createFirstDescription}
            </p>
            <Button onClick={onCreateQuiz} size="lg" className="h-12 px-8">
              <Plus className="w-5 h-5 mr-2" />
              {t.dashboard.createQuizButton}
            </Button>
          </div>
        ) : (
          /* Quiz management section */
          <div className="space-y-6">
            {/* Section header */}
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl mb-1">{t.dashboard.myQuizzes}</h2>
                <p className="text-sm text-muted-foreground">
                  {interpolate(t.dashboard.quizzesCount, { count: quizzes.length })}
                </p>
              </div>
              <Button onClick={onCreateQuiz} className="h-10">
                <Plus className="w-4 h-4 mr-2" />
                {t.dashboard.createNew}
              </Button>
            </div>

            {/* Quiz cards grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {quizzes.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  title={quiz.title}
                  description={quiz.description}
                  questionsCount={quiz.questionsCount}
                  estimatedTime={quiz.estimatedTime}
                  difficulty={quiz.difficulty}
                  tags={quiz.tags}
                  onPlay={() => handleStartGame(quiz)}
                  onEdit={() => onEditQuiz(quiz)}
                  onDelete={() => handleDeleteQuiz(quiz.id)}
                  isOwner={true}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}