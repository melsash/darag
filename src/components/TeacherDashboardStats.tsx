import { Card, CardContent } from "./ui/card";
import { BookOpen, Users, Trophy, Clock } from "lucide-react";

interface TeacherDashboardStatsProps {
  totalQuizzes: number;
  totalGamesPlayed: number;
  totalStudents: number;
  averageScore: number;
}

export function TeacherDashboardStats({
  totalQuizzes,
  totalGamesPlayed,
  totalStudents,
  averageScore
}: TeacherDashboardStatsProps) {
  const stats = [
    {
      label: "Викторины",
      value: totalQuizzes,
      icon: BookOpen,
      color: "text-blue-600",
      bgColor: "bg-blue-50"
    },
    {
      label: "Игр проведено",
      value: totalGamesPlayed,
      icon: Users,
      color: "text-green-600",
      bgColor: "bg-green-50"
    },
    {
      label: "Учеников",
      value: totalStudents,
      icon: Trophy,
      color: "text-purple-600",
      bgColor: "bg-purple-50"
    },
    {
      label: "Средний балл",
      value: Math.round(averageScore),
      icon: Clock,
      color: "text-orange-600",
      bgColor: "bg-orange-50"
    }
  ];

  if (totalQuizzes === 0) return null;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat, index) => (
        <Card key={index} className="border-0 shadow-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg ${stat.bgColor} flex items-center justify-center flex-shrink-0`}>
                <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-lg sm:text-xl lg:text-2xl font-bold leading-tight">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm text-muted-foreground leading-tight">
                  {stat.label}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}