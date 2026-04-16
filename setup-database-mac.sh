#!/bin/bash

# Setup script for DaraGame database (macOS version)

echo "🗄️ Setting up DaraGame database for macOS..."

# Check if PostgreSQL is running
if ! pg_isready -q; then
    echo "❌ PostgreSQL is not running. Please start PostgreSQL first."
    echo "💡 Try: brew services start postgresql"
    exit 1
fi

# Try to connect with current user
DB_USER=$(whoami)
DB_NAME="daragame"

echo "📝 Creating database with user: $DB_USER..."

# Create database
createdb $DB_NAME 2>/dev/null || echo "Database $DB_NAME already exists"

# Apply migrations
echo "🔄 Applying database migrations..."
psql -d $DB_NAME -f database/migrations/001_initial_schema.sql
psql -d $DB_NAME -f database/migrations/002_students.sql  
psql -d $DB_NAME -f database/migrations/003_core_game_tables.sql

# Insert test data
echo "🧪 Inserting test data..."
psql -d $DB_NAME -f database/test-data.sql

echo "✅ Database setup complete!"
echo "🔗 Connection string: postgres://$DB_USER@localhost:5432/$DB_NAME"

# Update .env file
echo "📝 Updating .env file..."
cd backend
sed -i.bak "s/DB_USER=daragame/DB_USER=$DB_USER/" .env
sed -i.bak "s/DB_NAME=daragame/DB_NAME=$DB_NAME/" .env
sed -i.bak "s/DATABASE_URL=postgres:\/\/daragame:password@localhost:5432\/daragame/DATABASE_URL=postgres:\/\/$DB_USER@localhost:5432\/$DB_NAME/" .env
echo "✅ .env file updated"
