# DaraGame Quiz Platform - Полный чек-лист развертывания

## 🎯 Быстрый старт (копируй и выполняй пошагово)

### Шаг 1: Подготовка сервера Ubuntu

```bash
# 1. Подключись к серверу
ssh root@82.115.48.240

# 2. Обнови систему
apt update && apt upgrade -y

# 3. Установи зависимости
chmod +x deploy/install-dependencies.sh
./deploy/install-dependencies.sh
```

### Шаг 2: Настройка базы данных

```bash
# 1. Настрой PostgreSQL
chmod +x deploy/setup-database.sh
./deploy/setup-database.sh

# 2. Проверь подключение
sudo -u postgres psql -d daragame -c "SELECT version();"
```

### Шаг 3: Сборка и деплой приложения

```bash
# 1. Собери фронтенд (на локальной машине)
npm run build

# 2. Загрузи файлы на сервер
scp -r dist/* root@82.115.48.240:/tmp/frontend/
scp -r backend/* root@82.115.48.240:/tmp/backend/
scp -r database/* root@82.115.48.240:/tmp/database/
scp -r deploy/* root@82.115.48.240:/tmp/deploy/
scp -r nginx/* root@82.115.48.240:/tmp/nginx/

# 3. На сервере - деплой приложения
chmod +x /tmp/deploy/deploy-app.sh
/tmp/deploy/deploy-app.sh
```

### Шаг 4: Настройка Nginx

```bash
# 1. Настрой Nginx
chmod +x /tmp/nginx/setup-nginx.sh
/tmp/nginx/setup-nginx.sh

# 2. Проверь конфигурацию
nginx -t
```

### Шаг 5: Запуск сервисов

```bash
# 1. Запусти все сервисы
chmod +x /tmp/deploy/start-services.sh
/tmp/deploy/start-services.sh

# 2. Проверь статус
pm2 status
systemctl status nginx
systemctl status postgresql
```

### Шаг 6: Тестирование

```bash
# 1. Проверь API
curl http://82.115.48.240/api/health

# 2. Проверь фронтенд
curl http://82.115.48.240

# 3. Проверь WebSocket (в браузере)
# Открой http://82.115.48.240 и проверь консоль на ошибки
```

## 🔧 Детальные команды

### Установка зависимостей

```bash
# Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# PostgreSQL
apt install -y postgresql postgresql-contrib

# Nginx
apt install -y nginx

# PM2
npm install -g pm2

# Certbot
apt install -y certbot python3-certbot-nginx
```

### Создание пользователя и директорий

```bash
# Создай пользователя
useradd -m -s /bin/bash daragame

# Создай директории
mkdir -p /opt/daragame/{backend,frontend,database,logs}
chown -R daragame:daragame /opt/daragame
mkdir -p /var/log/daragame
chown daragame:daragame /var/log/daragame
```

### Настройка PostgreSQL

```bash
# Создай базу данных
sudo -u postgres psql << EOF
CREATE USER daragame WITH PASSWORD 'daragame_secure_password_2024';
CREATE DATABASE daragame OWNER daragame;
GRANT ALL PRIVILEGES ON DATABASE daragame TO daragame;
\c daragame
GRANT ALL ON SCHEMA public TO daragame;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
\q
EOF

# Запусти миграции
sudo -u postgres psql -d daragame -f /opt/daragame/database/schema.sql
```

### Настройка переменных окружения

```bash
# Создай .env файл
cat > /opt/daragame/backend/.env << EOF
PORT=3001
WS_PORT=4000
NODE_ENV=production
DATABASE_URL=postgres://daragame:daragame_secure_password_2024@localhost:5432/daragame
JWT_SECRET=daragame_super_secret_jwt_key_2024_change_in_production
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://82.115.48.240,http://localhost:3002
WS_CORS_ORIGIN=http://82.115.48.240,http://localhost:3002
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
EOF
```

### Настройка PM2

```bash
# Создай ecosystem.config.js
cat > /opt/daragame/ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'daragame-backend',
    script: './backend/server.js',
    cwd: '/opt/daragame',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: '/var/log/daragame/backend-error.log',
    out_file: '/var/log/daragame/backend-out.log',
    log_file: '/var/log/daragame/backend-combined.log',
    time: true,
    max_memory_restart: '1G',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
EOF

# Запусти приложение
cd /opt/daragame
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### Настройка Nginx

```bash
# Создай конфигурацию
cat > /etc/nginx/sites-available/daragame << 'EOF'
server {
    listen 80;
    server_name 82.115.48.240;
    
    location / {
        root /opt/daragame/frontend;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

# Активируй сайт
ln -sf /etc/nginx/sites-available/daragame /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

## 🔒 Настройка SSL и домена

### После проверки по IP

```bash
# 1. Обнови DNS записи для домена
# A запись: yourdomain.com -> 82.115.48.240
# CNAME запись: www.yourdomain.com -> yourdomain.com

# 2. Обнови nginx конфигурацию
sed -i 's/82.115.48.240/yourdomain.com/g' /etc/nginx/sites-available/daragame

# 3. Получи SSL сертификат
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 4. Проверь автоматическое обновление
crontab -l | grep certbot
```

## 🧪 Тестирование

### Проверка API

```bash
# Health check
curl http://82.115.48.240/api/health

# Регистрация учителя
curl -X POST http://82.115.48.240/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"teacher@example.com","password":"password123","name":"Test Teacher","school":"Test School"}'

# Логин учителя
curl -X POST http://82.115.48.240/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"teacher@example.com","password":"password123"}'
```

### Проверка WebSocket

```javascript
// В консоли браузера
const socket = io('http://82.115.48.240');
socket.on('connect', () => console.log('Connected!'));
```

## 🚨 Устранение неполадок

### Проверка логов

```bash
# Backend логи
pm2 logs daragame-backend

# Nginx логи
tail -f /var/log/nginx/error.log
tail -f /var/log/nginx/access.log

# PostgreSQL логи
tail -f /var/log/postgresql/postgresql-*.log
```

### Перезапуск сервисов

```bash
# Backend
pm2 restart daragame-backend

# Nginx
systemctl restart nginx

# PostgreSQL
systemctl restart postgresql
```

### Проверка портов

```bash
# Проверь какие порты слушаются
netstat -tlnp | grep -E ':(3001|4000|80|443|5432)'
```

## 📊 Мониторинг

### Статус сервисов

```bash
# PM2 статус
pm2 status

# Системные сервисы
systemctl status nginx postgresql

# Использование ресурсов
htop
df -h
free -h
```

### Полезные команды

```bash
# Просмотр логов в реальном времени
pm2 logs daragame-backend --lines 100

# Перезапуск при изменении кода
pm2 restart daragame-backend

# Остановка всех сервисов
pm2 stop all
systemctl stop nginx postgresql

# Запуск всех сервисов
systemctl start postgresql nginx
pm2 start ecosystem.config.js
```

## ✅ Финальная проверка

После выполнения всех шагов проверь:

1. ✅ Фронтенд доступен: http://82.115.48.240
2. ✅ API работает: http://82.115.48.240/api/health
3. ✅ WebSocket подключается (проверь в консоли браузера)
4. ✅ Можно зарегистрировать учителя
5. ✅ Можно создать квиз
6. ✅ Можно запустить игру
7. ✅ Студенты могут присоединиться
8. ✅ Real-time обновления работают

**🎉 Поздравляем! DaraGame Quiz Platform успешно развернута!**



