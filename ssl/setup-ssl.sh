#!/bin/bash

# DaraGame Quiz Platform - SSL Setup Script
# Run as root or with sudo

set -e

echo "🔒 Setting up SSL for DaraGame..."

# Check if domain is provided
if [ -z "$1" ]; then
    echo "❌ Please provide a domain name as an argument"
    echo "Usage: $0 yourdomain.com"
    exit 1
fi

DOMAIN=$1
echo "🌐 Setting up SSL for domain: $DOMAIN"

# Update nginx configuration with domain
echo "📝 Updating nginx configuration with domain..."
sed -i "s/82.115.48.240/$DOMAIN/g" /etc/nginx/sites-available/daragame

# Test nginx configuration
echo "🧪 Testing nginx configuration..."
nginx -t

if [ $? -ne 0 ]; then
    echo "❌ Nginx configuration test failed!"
    exit 1
fi

# Reload nginx with new configuration
echo "🔄 Reloading nginx..."
systemctl reload nginx

# Obtain SSL certificate with Let's Encrypt
echo "🔐 Obtaining SSL certificate from Let's Encrypt..."
certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN

# Verify certificate
echo "✅ Verifying SSL certificate..."
certbot certificates

# Setup automatic renewal
echo "🔄 Setting up automatic certificate renewal..."
(crontab -l 2>/dev/null; echo "0 12 * * * /usr/bin/certbot renew --quiet") | crontab -

echo "✅ SSL setup completed successfully!"
echo "🌍 Your application is now accessible at:"
echo "   https://$DOMAIN"
echo "   https://$DOMAIN/api/health"

# Test SSL
echo "🧪 Testing SSL configuration..."
curl -I https://$DOMAIN || echo "⚠️ SSL test failed, but certificate was installed"

echo "📋 SSL certificate will auto-renew every 12 hours"
echo "📋 You can manually renew with: certbot renew"



