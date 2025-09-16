import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "./ui/table";
import { 
  History, 
  Users, 
  Clock, 
  Trophy, 
  Download, 
  Eye,
  Calendar,
  TrendingUp,
  ArrowLeft,
  BarChart
} from "lucide-react";
import { apiClient } from "../utils/api";
import { useTranslation } from "../utils/localization";

interface Player {
  id: string;
  nickname: string;
  score: number;
  correctAnswers: number;
  totalAnswers: number;
  averageTime: number;
  streak: number;
  answers?: {
    questionIndex: number;
    answerIndex: number;
    timeToAnswer: number;
    isCorrect: boolean;
  }[];
}

interface Question {
  id: string;
  text: string;
  answers: string[];
  correctIndex: number;
  timeLimit: number;
  explanation?: string;
}

interface GameSession {
  id: string;
  gameId: string;
  quizId: string;
  quizTitle: string;
  playedAt: Date;
  playersCount: number;
  duration: number; // in minutes
  averageScore: number;
  topScore: number;
  difficulty: "Easy" | "Medium" | "Hard";
  questionsCount: number;
  players?: Player[];
  questions?: Question[];
}

interface GameHistoryProps {
  onViewDetails: (sessionId: string) => void;
  onDownloadReport: (sessionId: string) => void;
  onBack: () => void;
}

export function GameHistory({ onViewDetails, onDownloadReport, onBack }: GameHistoryProps) {
  const { t } = useTranslation();
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setIsLoading(true);
      const response = await apiClient.getGameSessions();
      
      if (response.success && response.data) {
        // Convert string dates to Date objects
        const sessionsWithDates = response.data.map((session: any) => ({
          ...session,
          playedAt: new Date(session.playedAt)
        }));
        setSessions(sessionsWithDates);
      } else {
        console.error('Failed to load sessions:', response.error);
        
        // Fallback to localStorage
        try {
          const localHistory = localStorage.getItem('daraGame_gameHistory');
          if (localHistory) {
            const parsed = JSON.parse(localHistory);
            if (Array.isArray(parsed)) {
              const sessionsWithDates = parsed.map((session: any) => ({
                ...session,
                playedAt: new Date(session.playedAt)
              }));
              setSessions(sessionsWithDates);
            }
          }
        } catch (localError) {
          console.warn('Failed to load sessions from localStorage:', localError);
        }
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
    } finally {
      setIsLoading(false);
    }
  };
  const totalSessions = sessions.length;
  const totalPlayers = sessions.reduce((sum, session) => sum + session.playersCount, 0);
  const averagePlayersPerSession = totalPlayers / totalSessions || 0;
  const mostPlayedQuiz = sessions.reduce((acc, session) => {
    acc[session.quizTitle] = (acc[session.quizTitle] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const popularQuiz = Object.keys(mostPlayedQuiz).reduce((a, b) => 
    mostPlayedQuiz[a] > mostPlayedQuiz[b] ? a : b, Object.keys(mostPlayedQuiz)[0] || "N/A"
  );



  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ru-RU', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy': return 'bg-green-100 text-green-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'Hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };



  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl mb-2 flex items-center gap-3">
              <History className="w-8 h-8" />
              {t.history?.title || 'История игр'}
            </h1>
            <p className="text-muted-foreground">
              {t.history?.subtitle || 'Просмотрите прошлые игровые сессии и их результаты'}
            </p>
          </div>
          <Button onClick={onBack} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t.history?.backToDashboard || 'Назад в панель'}
          </Button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t.history?.totalSessions || 'Всего сессий'}
              </CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalSessions}</div>
              <p className="text-xs text-muted-foreground">
                {t.history?.gamesPlayed || 'Игр проведено'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t.history?.totalPlayers || 'Всего игроков'}
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalPlayers}</div>
              <p className="text-xs text-muted-foreground">
                {t.history?.studentsParticipated || 'Студентов участвовало'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t.history?.avgPlayers || 'Средн. игроков'}
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{averagePlayersPerSession.toFixed(1)}</div>
              <p className="text-xs text-muted-foreground">
                {t.history?.perSession || 'За сессию'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {t.history?.mostPopular || 'Самая популярная'}
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm font-bold truncate" title={popularQuiz}>
                {popularQuiz}
              </div>
              <p className="text-xs text-muted-foreground">
                {mostPlayedQuiz[popularQuiz] || 0} {t.history?.timesPlayed || 'раз сыграна'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Sessions Table */}
        <Card>
          <CardHeader>
            <CardTitle>{t.history?.recentSessions || 'Последние сессии'}</CardTitle>
            <CardDescription>
              {t.history?.detailedHistory || 'Подробная история всех ваших игровых сессий'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">
                  {t.history?.loading || 'Загрузка истории игр...'}
                </p>
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-12">
                <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">
                  {t.history?.noSessions || 'Пока нет игровых сессий'}
                </h3>
                <p className="text-muted-foreground mb-4">
                  {t.history?.noSessionsDesc || 'Начните создавать и проводить викторины, чтобы увидеть историю здесь.'}
                </p>
                <Button onClick={onBack}>
                  {t.history?.createFirstQuiz || 'Создать первую викторину'}
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.history?.quiz || 'Викторина'}</TableHead>
                    <TableHead>{t.history?.dateTime || 'Дата и время'}</TableHead>
                    <TableHead>{t.history?.players || 'Игроки'}</TableHead>
                    <TableHead>{t.history?.duration || 'Длительность'}</TableHead>
                    <TableHead>{t.history?.performance || 'Результаты'}</TableHead>
                    <TableHead>{t.history?.difficulty || 'Сложность'}</TableHead>
                    <TableHead>{t.history?.actions || 'Действия'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((session) => (
                    <TableRow key={session.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{session.quizTitle}</div>
                          <div className="text-sm text-muted-foreground">
                            {session.questionsCount} {t.history?.questions || 'вопросов'}
                          </div>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{formatDate(session.playedAt)}</span>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          <span>{session.playersCount}</span>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span>{session.duration}m</span>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div>
                          <div className="text-sm font-medium">
                            {t.history?.top || 'Лучший'}: {session.topScore.toLocaleString()}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {t.history?.avg || 'Средний'}: {session.averageScore.toLocaleString()}
                          </div>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <Badge className={getDifficultyColor(session.difficulty)}>
                          {session.difficulty}
                        </Badge>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewDetails(session.id)}
                            title={t.history?.viewAnalytics || 'Просмотреть аналитику'}
                          >
                            <BarChart className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDownloadReport(session.id)}
                            title={t.history?.downloadReport || 'Скачать отчет'}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}