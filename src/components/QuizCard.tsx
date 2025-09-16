import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Clock, Users, Brain, Trash2, Edit, Play, BookOpen, MoreVertical } from "lucide-react";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface QuizCardProps {
  title: string;
  description: string;
  questionsCount: number;
  estimatedTime: number;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
  onPlay: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isOwner?: boolean;
}

export function QuizCard({
  title,
  description,
  questionsCount,
  estimatedTime,
  difficulty,
  tags,
  onPlay,
  onEdit,
  onDelete,
  isOwner = false
}: QuizCardProps) {
  const difficultyColors = {
    Easy: "bg-green-100 text-green-800",
    Medium: "bg-yellow-100 text-yellow-800", 
    Hard: "bg-red-100 text-red-800"
  };

  return (
    <Card className="hover:shadow-md transition-all duration-200 border-0 shadow-sm bg-white h-full flex flex-col">
      <CardHeader className="pb-3 flex-shrink-0">
        <div className="flex justify-between items-start gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base sm:text-lg leading-tight mb-1 line-clamp-2 break-words">
              {title}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm line-clamp-2 leading-relaxed">
              {description || "Описание отсутствует"}
            </CardDescription>
          </div>
          
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="h-7 w-7 sm:h-8 sm:w-8 p-0 text-muted-foreground hover:text-foreground flex-shrink-0"
                >
                  <MoreVertical className="w-3 h-3 sm:w-4 sm:h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {onEdit && (
                  <DropdownMenuItem onClick={onEdit} className="cursor-pointer">
                    <Edit className="w-4 h-4 mr-2" />
                    Редактировать
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem 
                    onClick={onDelete} 
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Удалить
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-0 flex-1 flex flex-col">
        {/* Quiz stats - responsive layout */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
          <div className={`flex items-center gap-1 ${questionsCount === 0 ? 'text-red-600' : ''}`}>
            <BookOpen className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
            <span className="font-medium">{questionsCount}</span>
            <span className="hidden sm:inline">
              вопрос{questionsCount === 1 ? '' : questionsCount < 5 ? 'а' : 'ов'}
            </span>
            <span className="sm:hidden">вопр.</span>
            {questionsCount === 0 && <span className="text-xs text-red-500">(пусто)</span>}
          </div>
          
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
            <span>{estimatedTime} мин</span>
          </div>
          
          <Badge className={`${difficultyColors[difficulty]} text-xs px-1.5 py-0.5`}>
            {difficulty === 'Easy' ? 'Легко' : difficulty === 'Medium' ? 'Средне' : 'Сложно'}
          </Badge>
        </div>
        
        {/* Tags - responsive */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3 sm:mb-4 flex-shrink-0">
            {tags.slice(0, 2).map((tag, index) => (
              <Badge key={index} variant="secondary" className="text-xs font-normal px-2 py-1 truncate max-w-20 sm:max-w-none">
                {tag}
              </Badge>
            ))}
            {tags.length > 2 && (
              <Badge variant="secondary" className="text-xs font-normal px-2 py-1">
                +{tags.length - 2}
              </Badge>
            )}
          </div>
        )}

        {/* Action buttons - flex grow to bottom */}
        <div className="flex gap-2 mt-auto pt-2">
          <Button 
            onClick={onPlay} 
            className="flex-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 h-8 sm:h-9 text-xs sm:text-sm px-2 sm:px-4"
            disabled={questionsCount === 0}
            title={questionsCount === 0 ? "Добавьте вопросы перед началом игры" : ""}
          >
            <Play className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 flex-shrink-0" />
            <span className="truncate">
              {questionsCount === 0 ? "Нет вопросов" : "Начать игру"}
            </span>
          </Button>
          
          {isOwner && onEdit && (
            <Button 
              onClick={onEdit} 
              variant="outline" 
              className="px-2 sm:px-3 h-8 sm:h-9 border-gray-300 flex-shrink-0"
            >
              <Edit className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="sr-only">Редактировать</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}