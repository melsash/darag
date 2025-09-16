import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { X, Users, Clock, Trophy, Target, Zap } from "lucide-react";
import { motion } from "framer-motion";

interface StudentGameInstructionsProps {
  onClose: () => void;
}

export function StudentGameInstructions({ onClose }: StudentGameInstructionsProps) {
  const steps = [
    {
      step: 1,
      title: "Войти в игру",
      description: "Введите PIN от учителя + ваше имя → мгновенно появитесь в лобби учителя",
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50"
    },
    {
      step: 2,
      title: "Ожидание старта",
      description: "Экран \"Ожидаем учителя...\" до тех пор, пока учитель не нажмёт \"Начать викторину\"",
      icon: Clock,
      color: "text-purple-600",
      bg: "bg-purple-50"
    },
    {
      step: 3,
      title: "Активный вопрос",
      description: "Таймер обратного отсчёта → текст вопроса → 4 цветные кнопки ответов (▲◆●■)",
      icon: Target,
      color: "text-green-600",
      bg: "bg-green-50"
    },
    {
      step: 4,
      title: "Ответ на вопрос",
      description: "Нажмите один вариант → кнопки блокируются → мгновенная обратная связь",
      icon: Zap,
      color: "text-orange-600",
      bg: "bg-orange-50"
    },
    {
      step: 5,
      title: "Фаза ожидания",
      description: "После ответа → \"Ожидаем других игроков...\" → никаких новых вопросов до команды учителя",
      icon: Clock,
      color: "text-gray-600",
      bg: "bg-gray-50"
    },
    {
      step: 6,
      title: "Лидерборд",
      description: "Когда учитель показывает рейтинг → ваше место среди реальных одноклассников",
      icon: Trophy,
      color: "text-yellow-600",
      bg: "bg-yellow-50"
    }
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="shadow-2xl">
          <CardHeader className="text-center bg-gradient-to-r from-blue-50 to-purple-50">
            <div className="flex items-center justify-between">
              <div className="flex-1" />
              <div className="flex-1 text-center">
                <CardTitle className="text-2xl text-slate-800 mb-2">
                  Как играть в DaraGame
                </CardTitle>
                <p className="text-slate-600">
                  Пошаговая инструкция для студентов
                </p>
              </div>
              <div className="flex-1 flex justify-end">
                <Button
                  onClick={onClose}
                  variant="ghost"
                  size="sm"
                  className="text-slate-500 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            <div className="space-y-6">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.step}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex gap-4"
                  >
                    <div className={`flex-shrink-0 w-12 h-12 rounded-full ${step.bg} flex items-center justify-center`}>
                      <Icon className={`w-6 h-6 ${step.color}`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant="outline" className="font-medium">
                          Шаг {step.step}
                        </Badge>
                        <h3 className="font-semibold text-slate-800">
                          {step.title}
                        </h3>
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-8 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <h4 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                Важные правила
              </h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Только реальные студенты отображаются везде</li>
                <li>• Вопросы появляются только по команде учителя</li>
                <li>• Очки зависят от правильности ответа и скорости</li>
                <li>• Если 1 студент присоединился — игра работает с 1. Если 10 — с 10</li>
              </ul>
            </div>

            <div className="mt-6 text-center">
              <Button onClick={onClose} size="lg" className="px-8">
                Понятно, начинаем!
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}