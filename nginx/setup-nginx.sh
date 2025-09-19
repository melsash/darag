#!/bin/bash

# DaraGame Quiz Platform - Nginx Setup Script
# Run as root or with sudo

set -e

echo "🌐 Setting up Nginx for DaraGame..."

# Backup original nginx config
echo "📦 Creating backup of original nginx config..."
cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup

# Copy custom nginx configuration
echo "📝 Installing DaraGame nginx configuration..."
cp nginx/daragame.conf /etc/nginx/sites-available/daragame

# Enable the site
echo "🔗 Enabling DaraGame site..."
ln -sf /etc/nginx/sites-available/daragame /etc/nginx/sites-enabled/

# Remove default nginx site
echo "🗑️ Removing default nginx site..."
rm -f /etc/nginx/sites-enabled/default

# Test nginx configuration
echo "🧪 Testing nginx configuration..."
nginx -t

if [ $? -eq 0 ]; then
    echo "✅ Nginx configuration is valid"
    
    # Reload nginx
    echo "🔄 Reloading nginx..."
    systemctl reload nginx
    
    echo "✅ Nginx setup completed successfully!"
    echo "🌍 Your application should now be accessible at:"
    echo "   http://82.115.48.240"
    echo "   http://82.115.48.240/api/health"
else
    echo "❌ Nginx configuration test failed!"
    echo "Please check the configuration and try again."
    exit 1
fi

# Show nginx status
echo "📊 Nginx status:"
systemctl status nginx --no-pager -l



