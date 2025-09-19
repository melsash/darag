# Frontend API Fixes - Исправления для совместимости с Backend

## 🔧 **Исправленные API маршруты:**

### **1. Quiz endpoints:**
- ✅ `/quiz/save` → `/api/quizzes` (POST)
- ✅ `/quiz/list` → `/api/quizzes` (GET)
- ✅ `/quiz/delete/:id` → `/api/quizzes/:id` (DELETE)
- ✅ `/quiz/update/:id` → `/api/quizzes/:id` (PUT)

### **2. Game endpoints:**
- ✅ `/game/create` → `/api/games/sessions` (POST)
- ✅ `/game/check/:pin` → `/api/games/check/:pin` (GET)
- ✅ `/game/:id` → `/api/games/:id` (GET) - **ДОБАВЛЕН В BACKEND**
- ✅ `/game/:id/start` → `/api/games/:id/start` (POST) - **ДОБАВЛЕН В BACKEND**

### **3. Participant endpoints:**
- ✅ `/game/join` → `/api/participants/join` (POST)
- ✅ `/game/:id/answer` → `/api/participants/answer` (POST)

### **4. WebSocket:**
- ✅ WebSocket URL теперь берется из `VITE_WS_URL`
- ✅ По умолчанию: `ws://82.115.48.240`

## 📝 **Изменения в файлах:**

### **src/utils/api.tsx:**
```typescript
// Изменено API_BASE для использования переменных окружения
const API_BASE = import.meta.env.VITE_API_URL || `http://localhost:3001`;

// Все маршруты обновлены для использования /api/ префикса
// Quiz endpoints теперь используют requestWithAuth для аутентификации
// Game endpoints обновлены для соответствия backend маршрутам
```

### **src/utils/websocket.tsx:**
```typescript
// WebSocket URL теперь берется из переменной окружения
const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
```

### **frontend-config/env.local:**
```env
VITE_API_URL=http://82.115.48.240/api
VITE_WS_URL=ws://82.115.48.240
```

## 🔄 **Backend изменения:**

### **backend/server.js:**
```javascript
// Добавлены алиасы для обратной совместимости
app.use('/quiz', quizRoutes);
app.use('/game', gameRoutes);
app.use('/participants', participantRoutes);
```

### **backend/routes/games.js:**
```javascript
// Добавлен маршрут для получения игры по ID
router.get('/:id', async (req, res) => { ... });

// Добавлен маршрут для запуска игры по ID
router.post('/:id/start', async (req, res) => { ... });
```

### **backend/routes/participants.js:**
```javascript
// Обновлен submitAnswer для поддержки gameId и gamePin
router.post('/answer', [
  body('participantId').isUUID(),
  body('gamePin').optional().isLength({ min: 6, max: 6 }),
  body('gameId').optional().isUUID(),
  // ...
]);
```

## ✅ **Результат:**

1. **Frontend и Backend полностью совместимы**
2. **Все API маршруты соответствуют друг другу**
3. **Добавлена поддержка переменных окружения**
4. **Сохранена обратная совместимость через алиасы**
5. **WebSocket правильно настроен**

## 🚀 **Следующие шаги:**

1. **Скопируйте обновленные файлы на сервер**
2. **Пересоберите фронтенд:**
   ```bash
   npm run build
   ```
3. **Обновите файлы на сервере:**
   ```bash
   scp -r dist/* root@82.115.48.240:/opt/daragame/frontend/
   ```
4. **Перезапустите backend:**
   ```bash
   ssh root@82.115.48.240
   pm2 restart daragame-backend
   ```

Теперь фронтенд и backend полностью совместимы! 🎉



