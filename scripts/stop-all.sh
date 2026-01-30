#!/bin/bash

# Stop All Services Script
# This script stops the backend server and optionally PostgreSQL

set -e

echo "🛑 Stopping Cart Microservice Services..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 1. Stop Backend
echo -e "${YELLOW}1. Stopping Backend Server...${NC}"
if lsof -ti:3000 > /dev/null 2>&1; then
    kill $(lsof -ti:3000) 2>/dev/null || true
    sleep 1
    echo -e "${GREEN}   ✓ Backend stopped${NC}"
else
    echo -e "${YELLOW}   Backend is not running${NC}"
fi

# 2. Ask about PostgreSQL
echo ""
read -p "Stop PostgreSQL as well? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}2. Stopping PostgreSQL...${NC}"
    brew services stop postgresql@15
    echo -e "${GREEN}   ✓ PostgreSQL stopped${NC}"
else
    echo -e "${YELLOW}   PostgreSQL left running${NC}"
fi

echo ""
echo -e "${GREEN}✓ All services stopped${NC}"
