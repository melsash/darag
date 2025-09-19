#!/bin/bash

# DaraGame Quiz Platform - Database Setup Script
# Run as postgres user or with sudo -u postgres

set -e

echo "🗄️ Setting up DaraGame database..."

# Database configuration
DB_NAME="daragame"
DB_USER="daragame"
DB_PASSWORD="daragame_secure_password_2024"

# Create database and user
echo "📊 Creating database and user..."
sudo -u postgres psql << EOF
-- Create user
CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';

-- Create database
CREATE DATABASE $DB_NAME OWNER $DB_USER;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;

-- Connect to database and grant schema privileges
\c $DB_NAME
GRANT ALL ON SCHEMA public TO $DB_USER;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO $DB_USER;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO $DB_USER;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

\q
EOF

echo "✅ Database created successfully!"

# Run database migrations
echo "🔄 Running database migrations..."
sudo -u postgres psql -d $DB_NAME -f /opt/daragame/database/schema.sql

echo "✅ Database setup completed!"
echo "📋 Database connection details:"
echo "   Host: localhost"
echo "   Port: 5432"
echo "   Database: $DB_NAME"
echo "   User: $DB_USER"
echo "   Password: $DB_PASSWORD"



