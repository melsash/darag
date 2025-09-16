import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Users, Monitor, Smartphone, Play, BarChart3, Trophy, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface SyncGameInstructionsProps {
  onClose: () => void;
}

export function SyncGameInstructions({ onClose }: SyncGameInstructionsProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Как работает синхронизированная игра</h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            
            {/* Teacher Flow */}
            <Card className="border-blue-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-700">
                  <Monitor className="w-6 h-6" />
                  Учитель (Управление)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Badge className="bg-blue-100 text-blue-700 min-w-fit">1</Badge>
                    <div>
                      <div className="font-medium">Кнопка "Отправить вопрос"</div>
                      <div className="text-sm text-muted-foreground">
                        Активирует вопрос на всех экранах учеников
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge className="bg-green-100 text-green-700 min-w-fit">2</Badge>
                    <div>
                      <div className="font-medium">Мониторинг в реальном времени</div>
                      <div className="text-sm text-muted-foreground">
                        Видит кто ответил, таймер, статистику
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge className="bg-orange-100 text-orange-700 min-w-fit">3</Badge>
                    <div>
                      <div className="font-medium">Показать результаты</div>
                      <div className="text-sm text-muted-foreground">
                        Анализ ответов + кнопка "Показать рейтинг"
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge className="bg-purple-100 text-purple-700 min-w-fit">4</Badge>
                    <div>
                      <div className="font-medium">"Следующий вопрос"</div>
                      <div className="text-sm text-muted-foreground">
                        Синхронно переводит всех на новый вопрос
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                  <div className="text-sm">
                    <strong>Полный контроль:</strong> Учитель управляет темпом игры, 
                    решает когда показать результаты и перейти дальше.
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Student Flow */}
            <Card className="border-green-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-700">
                  <Smartphone className="w-6 h-6" />
                  Ученики (Участие)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Badge className="bg-gray-100 text-gray-700 min-w-fit">⏳</Badge>
                    <div>
                      <div className="font-medium">"Ожидаем учителя..."</div>
                      <div className="text-sm text-muted-foreground">
                        Экран ожидания до запуска вопроса
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge className="bg-blue-100 text-blue-700 min-w-fit">⚡</Badge>
                    <div>
                      <div className="font-medium">Активный вопрос</div>
                      <div className="text-sm text-muted-foreground">
                        Таймер + 4 кнопки ответов (▲◆●■)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge className="bg-green-100 text-green-700 min-w-fit">✓</Badge>
                    <div>
                      <div className="font-medium">Мгновенная обратная связь</div>
                      <div className="text-sm text-muted-foreground">
                        ✅ Правильно +очки / ❌ Неправильно
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge className="bg-yellow-100 text-yellow-700 min-w-fit">🏆</Badge>
                    <div>
                      <div className="font-medium">Синхронный рейтинг</div>
                      <div className="text-sm text-muted-foreground">
                        Автоматически показывается когда учитель активирует
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                  <div className="text-sm">
                    <strong>Полная синхронизация:</strong> Все ученики видят одно и то же 
                    в одно время, никто не может "забежать вперёд".
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Flow Diagram */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <ArrowRight className="w-5 h-5" />
              Поток синхронизации
            </h3>
            
            <div className="flex items-center justify-center space-x-4 text-sm">
              <div className="flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200">
                <Play className="w-4 h-4 text-blue-600" />
                Отправить вопрос
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-lg border border-green-200">
                <Users className="w-4 h-4 text-green-600" />
                Ученики отвечают
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <div className="flex items-center gap-2 bg-orange-50 px-3 py-2 rounded-lg border border-orange-200">
                <BarChart3 className="w-4 h-4 text-orange-600" />
                Показать анализ
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <div className="flex items-center gap-2 bg-yellow-50 px-3 py-2 rounded-lg border border-yellow-200">
                <Trophy className="w-4 h-4 text-yellow-600" />
                Рейтинг
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <div className="flex items-center gap-2 bg-purple-50 px-3 py-2 rounded-lg border border-purple-200">
                <ArrowRight className="w-4 h-4 text-purple-600" />
                Далее
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-gray-50 rounded-lg border">
            <h4 className="font-medium mb-2">🎯 Ключевые особенности</h4>
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• Учитель полностью контролирует темп игры</li>
              <li>• Ученики не могут "забежать вперёд" или пропустить шаги</li>
              <li>• Мгновенная обратная связь после каждого ответа</li>
              <li>• Живая аналитика и статистика в реальном времени</li>
              <li>• Геймифицированный интерфейс с очками и рейтингами</li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
}