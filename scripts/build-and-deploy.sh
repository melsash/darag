#!/bin/bash

# DaraGame Quiz Platform - Build and Deploy Script
# Run from project root directory

set -e

echo "🚀 Building and deploying DaraGame Quiz Platform..."

# Configuration
SERVER_IP="82.115.48.240"
SERVER_USER="root"
APP_DIR="/opt/daragame"
TEMP_DIR="/tmp/daragame-deploy"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

# Step 1: Build frontend
print_status "Building frontend..."
if [ ! -d "node_modules" ]; then
    print_status "Installing frontend dependencies..."
    npm install
fi

# Copy production environment file
cp frontend-config/env.production .env.production

# Build frontend
npm run build

if [ ! -d "dist" ]; then
    print_error "Frontend build failed - dist directory not found"
    exit 1
fi

print_status "Frontend built successfully!"

# Step 2: Prepare deployment files
print_status "Preparing deployment files..."
rm -rf $TEMP_DIR
mkdir -p $TEMP_DIR/{frontend,backend,database,scripts,nginx}

# Copy frontend build
cp -r dist/* $TEMP_DIR/frontend/

# Copy backend files
cp -r backend/* $TEMP_DIR/backend/
cp -r database/* $TEMP_DIR/database/
cp -r deploy/* $TEMP_DIR/scripts/
cp -r nginx/* $TEMP_DIR/nginx/

# Copy additional configs
cp frontend-config/vite.config.production.ts $TEMP_DIR/backend/
cp frontend-config/env.production $TEMP_DIR/backend/

print_status "Deployment files prepared!"

# Step 3: Upload to server
print_status "Uploading files to server..."
scp -r $TEMP_DIR/* $SERVER_USER@$SERVER_IP:/tmp/daragame-deploy/

print_status "Files uploaded successfully!"

# Step 4: Deploy on server
print_status "Deploying on server..."
ssh $SERVER_USER@$SERVER_IP << 'EOF'
    set -e
    
    # Make scripts executable
    chmod +x /tmp/daragame-deploy/scripts/*.sh
    chmod +x /tmp/daragame-deploy/nginx/*.sh
    
    # Deploy application
    /tmp/daragame-deploy/scripts/deploy-app.sh
    
    # Setup nginx
    /tmp/daragame-deploy/nginx/setup-nginx.sh
    
    # Start services
    /tmp/daragame-deploy/scripts/start-services.sh
    
    echo "✅ Deployment completed successfully!"
EOF

# Step 5: Test deployment
print_status "Testing deployment..."

# Test API health
if curl -f http://$SERVER_IP/api/health > /dev/null 2>&1; then
    print_status "✅ API is responding"
else
    print_error "❌ API health check failed"
fi

# Test frontend
if curl -f http://$SERVER_IP > /dev/null 2>&1; then
    print_status "✅ Frontend is accessible"
else
    print_error "❌ Frontend is not accessible"
fi

# Cleanup
print_status "Cleaning up temporary files..."
rm -rf $TEMP_DIR

print_status "🎉 Deployment completed successfully!"
print_status "🌍 Application is available at: http://$SERVER_IP"
print_status "🔧 API endpoint: http://$SERVER_IP/api/health"
print_status "📊 Monitor with: ssh $SERVER_USER@$SERVER_IP 'pm2 status'"



