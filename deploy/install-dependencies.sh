#!/bin/bash

# DaraGame Quiz Platform - Ubuntu Installation Script
# Run as root or with sudo

set -e

echo "🚀 Installing DaraGame Quiz Platform on Ubuntu..."

# Update system
echo "📦 Updating system packages..."
apt update && apt upgrade -y

# Install Node.js 18
echo "📦 Installing Node.js 18..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Install PostgreSQL
echo "📦 Installing PostgreSQL..."
apt install -y postgresql postgresql-contrib

# Install Nginx
echo "📦 Installing Nginx..."
apt install -y nginx

# Install PM2 for process management
echo "📦 Installing PM2..."
npm install -g pm2

# Install Certbot for SSL
echo "📦 Installing Certbot..."
apt install -y certbot python3-certbot-nginx

# Create application user
echo "👤 Creating application user..."
useradd -m -s /bin/bash daragame || echo "User daragame already exists"

# Create application directory
echo "📁 Creating application directory..."
mkdir -p /opt/daragame
chown daragame:daragame /opt/daragame

# Create logs directory
echo "📁 Creating logs directory..."
mkdir -p /var/log/daragame
chown daragame:daragame /var/log/daragame

echo "✅ Dependencies installed successfully!"
echo "📋 Next steps:"
echo "1. Configure PostgreSQL database"
echo "2. Deploy application code"
echo "3. Configure Nginx"
echo "4. Start services"



