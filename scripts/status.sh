#!/bin/bash

# Service Status Check Script
# This script checks the status of all services

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "📊 Cart Microservice Status"
echo "============================"
echo ""

# Check PostgreSQL
echo -n "PostgreSQL: "
if brew services list 2>/dev/null | grep -q "postgresql@15.*started"; then
    echo -e "${GREEN}✓ Running${NC}"
else
    echo -e "${RED}✗ Not running${NC}"
fi

# Check Database
echo -n "Database (cartdb): "
if /opt/homebrew/opt/postgresql@15/bin/psql -U $(whoami) -lqt 2>/dev/null | cut -d \| -f 1 | grep -qw cartdb; then
    echo -e "${GREEN}✓ Exists${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
fi

# Check Backend
echo -n "Backend Server: "
if curl -s http://localhost:3000/health > /dev/null 2>&1; then
    RESPONSE=$(curl -s http://localhost:3000/health)
    echo -e "${GREEN}✓ Running${NC} ($RESPONSE)"
else
    echo -e "${RED}✗ Not running${NC}"
fi

# Check Port
echo -n "Port 3000: "
if lsof -ti:3000 > /dev/null 2>&1; then
    PID=$(lsof -ti:3000)
    echo -e "${YELLOW}In use (PID: $PID)${NC}"
else
    echo -e "${GREEN}Available${NC}"
fi

echo ""
echo "============================"
