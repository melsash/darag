import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Wifi, WifiOff, Loader2, AlertCircle, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { networkDiagnostics, type NetworkDiagnostics } from "../utils/network-diagnostics";

interface NetworkDiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NetworkDiagnosticsModal({ isOpen, onClose }: NetworkDiagnosticsModalProps) {
  const [diagnostics, setDiagnostics] = useState<NetworkDiagnostics | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const runDiagnostics = async () => {
    setIsRunning(true);
    try {
      const result = await networkDiagnostics.runDiagnostics();
      setDiagnostics(result);
    } catch (error) {
      console.error('Failed to run diagnostics:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusIcon = (status: boolean) => {
    if (status) {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    } else {
      return <XCircle className="w-5 h-5 text-red-500" />;
    }
  };

  const getStatusBadge = (status: boolean) => {
    return (
      <Badge variant={status ? "default" : "destructive"}>
        {status ? "OK" : "Failed"}
      </Badge>
    );
  };

  const getOverallStatus = () => {
    if (!diagnostics) return null;
    
    if (diagnostics.internetConnectivity && diagnostics.supabaseReachable && diagnostics.backendHealthy) {
      return { status: "good", message: "Все системы работают нормально", icon: CheckCircle, color: "text-green-500" };
    } else if (!diagnostics.internetConnectivity) {
      return { status: "critical", message: "Нет подключения к интернету", icon: WifiOff, color: "text-red-500" };
    } else if (!diagnostics.supabaseReachable) {
      return { status: "warning", message: "Проблемы с подключением к серверу", icon: AlertCircle, color: "text-orange-500" };
    } else {
      return { status: "warning", message: "Сервер временно недоступен", icon: AlertCircle, color: "text-orange-500" };
    }
  };

  const getRecommendations = () => {
    if (!diagnostics) return [];
    
    const recommendations = [];
    
    if (!diagnostics.internetConnectivity) {
      recommendations.push("Проверьте подключение к интернету");
      recommendations.push("Попробуйте перезагрузить роутер");
      recommendations.push("Проверьте настройки Wi-Fi");
    } else if (!diagnostics.supabaseReachable) {
      recommendations.push("Попробуйте обновить страницу");
      recommendations.push("Проверьте, не блокирует ли брандмауэр соединения");
      recommendations.push("Попробуйте через несколько минут");
    } else if (!diagnostics.backendHealthy) {
      recommendations.push("Попробуйте обновить страницу");
      recommendations.push("Проверьте стабильность интернет-соединения");
      recommendations.push("Используйте автономный режим игры");
    }
    
    return recommendations;
  };

  const overallStatus = getOverallStatus();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wifi className="w-5 h-5" />
            Диагностика подключения
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Overall Status */}
          {overallStatus && (
            <Card>
              <CardHeader>
                <CardTitle className={`flex items-center gap-2 ${overallStatus.color}`}>
                  <overallStatus.icon className="w-6 h-6" />
                  Статус подключения
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-lg">{overallStatus.message}</p>
                {diagnostics?.averageLatency && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Скорость подключения: ~{diagnostics.averageLatency}ms
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Run Diagnostics Button */}
          <div className="flex justify-center">
            <Button 
              onClick={runDiagnostics} 
              disabled={isRunning}
              className="flex items-center gap-2"
            >
              {isRunning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {isRunning ? "Проверка соединения..." : "Запустить диагностику"}
            </Button>
          </div>

          {/* Detailed Results */}
          {diagnostics && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Детальные результаты</h3>
              
              <div className="grid gap-3">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(diagnostics.internetConnectivity)}
                    <div>
                      <div className="font-medium">Подключение к интернету</div>
                      <div className="text-sm text-muted-foreground">
                        Проверка базового соединения
                      </div>
                    </div>
                  </div>
                  {getStatusBadge(diagnostics.internetConnectivity)}
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(diagnostics.supabaseReachable)}
                    <div>
                      <div className="font-medium">Доступность сервера</div>
                      <div className="text-sm text-muted-foreground">
                        Проверка доступности основного сервера
                      </div>
                    </div>
                  </div>
                  {getStatusBadge(diagnostics.supabaseReachable)}
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(diagnostics.backendHealthy)}
                    <div>
                      <div className="font-medium">Здоровье бэкенда</div>
                      <div className="text-sm text-muted-foreground">
                        Проверка работоспособности API
                      </div>
                    </div>
                  </div>
                  {getStatusBadge(diagnostics.backendHealthy)}
                </div>
              </div>

              {/* Errors */}
              {diagnostics.errors.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-600">
                      <AlertCircle className="w-5 h-5" />
                      Обнаруженные проблемы
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1">
                      {diagnostics.errors.map((error, index) => (
                        <li key={index} className="text-sm text-red-600">
                          • {error}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Recommendations */}
              {getRecommendations().length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Рекомендации
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1">
                      {getRecommendations().map((recommendation, index) => (
                        <li key={index} className="text-sm">
                          • {recommendation}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Timestamp */}
              <p className="text-xs text-muted-foreground text-center">
                Проверка выполнена: {diagnostics.timestamp.toLocaleString()}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Закрыть
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}