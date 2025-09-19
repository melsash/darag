#!/bin/bash

# DaraGame Quiz Platform - Application Deployment Script
# Run as daragame user

set -e

echo "🚀 Deploying DaraGame application..."

# Application directory
APP_DIR="/opt/daragame"
BACKUP_DIR="/opt/daragame-backup-$(date +%Y%m%d-%H%M%S)"

# Create backup if app exists
if [ -d "$APP_DIR" ]; then
    echo "📦 Creating backup..."
    cp -r $APP_DIR $BACKUP_DIR
    echo "✅ Backup created at $BACKUP_DIR"
fi

# Create application directory structure
echo "📁 Creating application structure..."
mkdir -p $APP_DIR/{backend,frontend,database,logs}

# Copy backend files
echo "📦 Copying backend files..."
cp -r backend/* $APP_DIR/backend/
cp -r database/* $APP_DIR/database/

# Copy frontend files (assuming they're built)
echo "📦 Copying frontend files..."
if [ -d "dist" ]; then
    cp -r dist/* $APP_DIR/frontend/
else
    echo "⚠️ Frontend dist directory not found. Please build frontend first:"
    echo "   npm run build"
    exit 1
fi

# Set permissions
echo "🔐 Setting permissions..."
chown -R daragame:daragame $APP_DIR
chmod +x $APP_DIR/backend/server.js

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd $APP_DIR/backend
npm install --production

# Create environment file
echo "⚙️ Creating environment configuration..."
cat > $APP_DIR/backend/.env << EOF
# Server Configuration
PORT=3001
WS_PORT=4000
NODE_ENV=production

# Database Configuration
DATABASE_URL=postgres://daragame:daragame_secure_password_2024@localhost:5432/daragame
DB_HOST=localhost
DB_PORT=5432
DB_NAME=daragame
DB_USER=daragame
DB_PASSWORD=daragame_secure_password_2024

# JWT Configuration
JWT_SECRET=daragame_super_secret_jwt_key_2024_change_in_production
JWT_EXPIRES_IN=24h

# CORS Configuration
CORS_ORIGIN=http://82.115.48.240,http://localhost:3002

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# WebSocket Configuration
WS_CORS_ORIGIN=http://82.115.48.240,http://localhost:3002
EOF

# Create PM2 ecosystem file
echo "⚙️ Creating PM2 configuration..."
cat > $APP_DIR/ecosystem.config.js << EOF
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

echo "✅ Application deployed successfully!"
echo "📋 Next steps:"
echo "1. Configure Nginx"
echo "2. Start services with PM2"
echo "3. Test the application"



