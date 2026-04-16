#!/bin/bash

# Setup script for DaraGame database

echo "🗄️ Setting up DaraGame database..."

# Check if PostgreSQL is running
if ! pg_isready -q; then
    echo "❌ PostgreSQL is not running. Please start PostgreSQL first."
    exit 1
fi

# Create database and user
echo "📝 Creating database and user..."
sudo -u postgres psql -c "CREATE USER daragame WITH PASSWORD 'password';" 2>/dev/null || echo "User daragame already exists"
sudo -u postgres psql -c "CREATE DATABASE daragame OWNER daragame;" 2>/dev/null || echo "Database daragame already exists"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE daragame TO daragame;"

# Apply migrations
echo "🔄 Applying database migrations..."
PGPASSWORD=password psql -h localhost -U daragame -d daragame -f database/migrations/001_initial_schema.sql
PGPASSWORD=password psql -h localhost -U daragame -d daragame -f database/migrations/002_students.sql  
PGPASSWORD=password psql -h localhost -U daragame -d daragame -f database/migrations/003_core_game_tables.sql

# Insert test data
echo "🧪 Inserting test data..."
PGPASSWORD=password psql -h localhost -U daragame -d daragame -f database/test-data.sql

echo "✅ Database setup complete!"
echo "🔗 Connection string: postgres://daragame:password@localhost:5432/daragame"
