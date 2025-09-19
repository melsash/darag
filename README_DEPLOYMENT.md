# DaraGame Quiz Platform - Полное руководство по развертыванию

## 🎯 Обзор

Этот проект представляет собой полнофункциональную платформу для проведения викторин в стиле Kahoot с поддержкой real-time взаимодействия через WebSocket.

## 🏗️ Архитектура

### Frontend (React + TypeScript)
- **Порт:** 3002 (dev), 80/443 (production)
- **Технологии:** React 18, TypeScript, Vite, Tailwind CSS, Radix UI
- **Сборка:** `npm run build` → папка `dist/`

### Backend (Express.js + Socket.IO)
- **API порт:** 3001
- **WebSocket порт:** 4000 (встроен в Express)
- **Технологии:** Express.js, Socket.IO, PostgreSQL, JWT

### База данных (PostgreSQL)
- **Порт:** 5432
- **Таблицы:** teachers, quizzes, game_sessions, participants, participant_answers

## 📁 Структура проекта

```
DaraGame Quiz Platform/
├── backend/                 # Express.js API + Socket.IO
│   ├── server.js           # Главный сервер
│   ├── config/             # Конфигурация БД
│   ├── middleware/         # JWT аутентификация
│   ├── routes/             # API маршруты
│   └── package.json        # Зависимости backend
├── database/               # SQL схемы и миграции
│   ├── schema.sql          # Полная схема БД
│   └── migrations/         # Миграции
├── deploy/                 # Скрипты развертывания
│   ├── install-dependencies.sh
│   ├── setup-database.sh
│   ├── deploy-app.sh
│   └── start-services.sh
├── nginx/                  # Конфигурация Nginx
│   ├── daragame.conf       # Основная конфигурация
│   └── setup-nginx.sh      # Скрипт настройки
├── ssl/                    # SSL и домен
│   ├── setup-ssl.sh        # Настройка Let's Encrypt
│   └── nginx-ssl.conf      # Nginx с SSL
├── frontend-config/        # Конфигурация фронтенда
│   ├── vite.config.production.ts
│   └── env.production      # Переменные окружения
└── scripts/                # Утилиты
    └── build-and-deploy.sh # Автоматический деплой
```

## 🚀 Быстрый старт

### 1. Локальная разработка

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (в другом терминале)
npm install
npm run dev
```

### 2. Production развертывание

```bash
# Автоматический деплой
chmod +x scripts/build-and-deploy.sh
./scripts/build-and-deploy.sh

# Или пошагово:
# 1. Установка зависимостей
./deploy/install-dependencies.sh

# 2. Настройка БД
./deploy/setup-database.sh

# 3. Деплой приложения
./deploy/deploy-app.sh

# 4. Настройка Nginx
./nginx/setup-nginx.sh

# 5. Запуск сервисов
./deploy/start-services.sh
```

## 🔧 API Endpoints

### Аутентификация
- `POST /api/auth/register` - Регистрация учителя
- `POST /api/auth/login` - Вход учителя
- `GET /api/auth/profile` - Профиль учителя

### Квизы
- `POST /api/quizzes` - Создать квиз
- `GET /api/quizzes` - Список квизов учителя
- `GET /api/quizzes/:id` - Получить квиз
- `PUT /api/quizzes/:id` - Обновить квиз
- `DELETE /api/quizzes/:id` - Удалить квиз

### Игры
- `POST /api/games/sessions` - Создать игровую сессию
- `GET /api/games/check/:pin` - Проверить игру по PIN
- `GET /api/games/participants/:pin` - Участники игры
- `POST /api/games/:pin/start` - Запустить игру
- `POST /api/games/:pin/end` - Завершить игру

### Участники
- `POST /api/participants/join` - Присоединиться к игре
- `POST /api/participants/answer` - Отправить ответ
- `GET /api/participants/leaderboard/:gamePin` - Лидерборд

## 🔌 WebSocket Events

### Клиент → Сервер
- `join_game` - Присоединиться к игре
- `answer_submitted` - Отправить ответ
- `game_state_update` - Обновить состояние игры

### Сервер → Клиент
- `player_joined` - Игрок присоединился
- `player_left` - Игрок покинул игру
- `game_state` - Состояние игры
- `answer_submitted` - Ответ отправлен
- `game_state_update` - Обновление состояния

## 🗄️ База данных

### Таблица teachers
```sql
CREATE TABLE teachers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    school VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Таблица quizzes
```sql
CREATE TABLE quizzes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    teacher_id UUID NOT NULL REFERENCES teachers(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    questions JSONB NOT NULL DEFAULT '[]',
    settings JSONB DEFAULT '{}',
    is_published BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Таблица game_sessions
```sql
CREATE TABLE game_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quiz_id UUID NOT NULL REFERENCES quizzes(id),
    teacher_id UUID NOT NULL REFERENCES teachers(id),
    game_pin VARCHAR(6) UNIQUE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'waiting',
    current_question INTEGER DEFAULT 0,
    total_questions INTEGER NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Таблица participants
```sql
CREATE TABLE participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES game_sessions(id),
    name VARCHAR(255) NOT NULL,
    avatar VARCHAR(50) DEFAULT '👤',
    score INTEGER DEFAULT 0,
    correct_answers INTEGER DEFAULT 0,
    total_answers INTEGER DEFAULT 0,
    average_time DECIMAL(5,2) DEFAULT 0,
    streak INTEGER DEFAULT 0,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_online BOOLEAN DEFAULT true
);
```

## 🔒 Безопасность

### JWT Аутентификация
- Секретный ключ: `JWT_SECRET` в .env
- Время жизни токена: 24 часа
- Алгоритм: HS256

### Хеширование паролей
- Библиотека: bcryptjs
- Соль: 12 раундов

### CORS
- Разрешенные домены: настраиваются в `CORS_ORIGIN`
- Credentials: включены

### Rate Limiting
- API: 100 запросов в 15 минут
- WebSocket: 5 подключений в 10 минут

## 📊 Мониторинг

### PM2 Команды
```bash
pm2 status              # Статус процессов
pm2 logs daragame-backend  # Логи приложения
pm2 restart daragame-backend  # Перезапуск
pm2 stop daragame-backend     # Остановка
```

### Системные сервисы
```bash
systemctl status nginx      # Статус Nginx
systemctl status postgresql # Статус PostgreSQL
```

### Логи
- Backend: `/var/log/daragame/`
- Nginx: `/var/log/nginx/`
- PostgreSQL: `/var/log/postgresql/`

## 🔧 Переменные окружения

### Backend (.env)
```env
PORT=3001
WS_PORT=4000
NODE_ENV=production
DATABASE_URL=postgres://user:pass@localhost:5432/daragame
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://yourdomain.com
WS_CORS_ORIGIN=http://yourdomain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend (.env.production)
```env
VITE_API_URL=http://yourdomain.com/api
VITE_WS_URL=ws://yourdomain.com
VITE_APP_NAME=DaraGame Quiz Platform
VITE_APP_VERSION=1.0.0
```

## 🚨 Устранение неполадок

### Проблемы с подключением к БД
```bash
# Проверь статус PostgreSQL
systemctl status postgresql

# Проверь подключение
sudo -u postgres psql -d daragame -c "SELECT version();"
```

### Проблемы с Nginx
```bash
# Проверь конфигурацию
nginx -t

# Перезапусти Nginx
systemctl restart nginx

# Проверь логи
tail -f /var/log/nginx/error.log
```

### Проблемы с WebSocket
```bash
# Проверь что порт 3001 слушается
netstat -tlnp | grep 3001

# Проверь логи backend
pm2 logs daragame-backend
```

## 📈 Масштабирование

### Горизонтальное масштабирование
- Используйте load balancer (HAProxy, Nginx)
- Настройте несколько инстансов backend
- Используйте Redis для сессий

### Вертикальное масштабирование
- Увеличьте количество PM2 процессов
- Настройте кластерный режим Node.js
- Оптимизируйте запросы к БД

## 🔄 Обновления

### Обновление приложения
```bash
# 1. Останови сервисы
pm2 stop daragame-backend

# 2. Обнови код
git pull origin main

# 3. Пересобери фронтенд
npm run build

# 4. Обнови файлы на сервере
./scripts/build-and-deploy.sh

# 5. Запусти сервисы
pm2 start daragame-backend
```

### Обновление зависимостей
```bash
# Backend
cd backend
npm update
npm audit fix

# Frontend
npm update
npm audit fix
```

## 📞 Поддержка

При возникновении проблем:

1. Проверьте логи: `pm2 logs daragame-backend`
2. Проверьте статус сервисов: `pm2 status`
3. Проверьте конфигурацию Nginx: `nginx -t`
4. Проверьте подключение к БД: `sudo -u postgres psql -d daragame`

## 📝 Лицензия

Этот проект создан для образовательных целей. Используйте на свой страх и риск.



