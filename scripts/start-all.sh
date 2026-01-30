#!/bin/bash

# Start All Services Script
# This script starts PostgreSQL and the backend server

set -e

echo "🚀 Starting Cart Microservice Services..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Start PostgreSQL
echo -e "${YELLOW}1. Starting PostgreSQL...${NC}"
if brew services list | grep -q "postgresql@15.*started"; then
    echo -e "${GREEN}   ✓ PostgreSQL is already running${NC}"
else
    brew services start postgresql@15
    sleep 2
    echo -e "${GREEN}   ✓ PostgreSQL started${NC}"
fi

# 2. Check database exists
echo -e "${YELLOW}2. Checking database...${NC}"
DB_EXISTS=$(/opt/homebrew/opt/postgresql@15/bin/psql -U $(whoami) -lqt 2>/dev/null | cut -d \| -f 1 | grep -w cartdb | wc -l)
if [ "$DB_EXISTS" -eq "0" ]; then
    echo -e "${YELLOW}   Creating database...${NC}"
    /opt/homebrew/opt/postgresql@15/bin/createdb -U $(whoami) cartdb 2>/dev/null || true
    echo -e "${GREEN}   ✓ Database ready${NC}"
else
    echo -e "${GREEN}   ✓ Database exists${NC}"
fi

# 3. Start Backend
echo -e "${YELLOW}3. Starting Backend Server...${NC}"
cd "$(dirname "$0")/../backend"

# Check if already running
if lsof -ti:3000 > /dev/null 2>&1; then
    echo -e "${YELLOW}   Port 3000 is already in use. Stopping existing process...${NC}"
    kill $(lsof -ti:3000) 2>/dev/null || true
    sleep 2
fi

echo -e "${GREEN}   Starting backend on http://localhost:3000${NC}"
echo -e "${YELLOW}   (Press Ctrl+C to stop)${NC}"
echo ""

npm run dev
