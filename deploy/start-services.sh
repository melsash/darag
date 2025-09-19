#!/bin/bash

# DaraGame Quiz Platform - Start Services Script
# Run as daragame user

set -e

echo "🚀 Starting DaraGame services..."

# Application directory
APP_DIR="/opt/daragame"

# Start PostgreSQL if not running
echo "🗄️ Starting PostgreSQL..."
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Start Nginx if not running
echo "🌐 Starting Nginx..."
sudo systemctl start nginx
sudo systemctl enable nginx

# Start backend with PM2
echo "🔧 Starting backend service..."
cd $APP_DIR

# Stop existing PM2 processes
pm2 stop daragame-backend 2>/dev/null || echo "No existing process to stop"
pm2 delete daragame-backend 2>/dev/null || echo "No existing process to delete"

# Start backend
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 startup script
pm2 startup | grep "sudo env PATH" | bash || echo "PM2 startup already configured"

echo "✅ Services started successfully!"

# Show status
echo "📊 Service status:"
pm2 status
sudo systemctl status postgresql --no-pager -l
sudo systemctl status nginx --no-pager -l

echo "🌍 Application URLs:"
echo "   Frontend: http://82.115.48.240"
echo "   Backend API: http://82.115.48.240/api"
echo "   Health Check: http://82.115.48.240/api/health"
echo "   WebSocket: ws://82.115.48.240/socket.io"

echo "📋 Useful commands:"
echo "   View logs: pm2 logs daragame-backend"
echo "   Restart: pm2 restart daragame-backend"
echo "   Stop: pm2 stop daragame-backend"
echo "   Status: pm2 status"



