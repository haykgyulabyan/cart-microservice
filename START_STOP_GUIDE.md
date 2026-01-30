# Service Start/Stop Guide

Quick reference for starting and stopping each service in the cart microservice.

## 🗄️ PostgreSQL Database

### Start
```bash
brew services start postgresql@15
```

### Stop
```bash
brew services stop postgresql@15
```

### Check Status
```bash
brew services list | grep postgresql
```

### Verify Connection
```bash
/opt/homebrew/opt/postgresql@15/bin/psql -U $(whoami) -d cartdb -c "SELECT version();"
```

---

## 🚀 Backend Server

### Start (Development Mode)
```bash
cd backend
npm run dev
```

This will start the server on `http://localhost:3000` with hot-reload enabled.

### Start (Production Mode)
```bash
cd backend
npm run build
npm start
```

### Stop
If running in foreground (terminal):
- Press `Ctrl+C`

If running in background:
```bash
# Find the process
ps aux | grep "npm run dev" | grep -v grep

# Or find by port
lsof -ti:3000

# Kill the process
kill $(lsof -ti:3000)
```

### Check if Running
```bash
curl http://localhost:3000/health
```

---

## 🌐 Frontend

The frontend is a static HTML file - no server needed!

### "Start" (Open in Browser)
Simply open `frontend/index.html` in your web browser:
- **macOS**: `open frontend/index.html`
- **Linux**: `xdg-open frontend/index.html`
- **Windows**: Double-click the file or `start frontend/index.html`

### "Stop" (Close Browser Tab)
Just close the browser tab/window.

---

## 🔄 Quick Start All Services

### Start Everything
```bash
# 1. Start PostgreSQL
brew services start postgresql@15

# 2. Start Backend (in a new terminal)
cd backend
npm run dev
```

Then open `frontend/index.html` in your browser.

### Stop Everything
```bash
# 1. Stop Backend (if running in background)
kill $(lsof -ti:3000) 2>/dev/null || echo "Backend not running"

# 2. Stop PostgreSQL
brew services stop postgresql@15
```

Close your browser tab for the frontend.

---

## 📋 Service Status Check

Quick script to check all services:

```bash
# Check PostgreSQL
echo "PostgreSQL:" && brew services list | grep postgresql@15

# Check Backend
echo -e "\nBackend:" && curl -s http://localhost:3000/health 2>/dev/null && echo "✅ Running" || echo "❌ Not running"
```

---

## 🛠️ Troubleshooting

### Backend won't start
- Check if port 3000 is already in use: `lsof -ti:3000`
- Verify database is running: `brew services list | grep postgresql`
- Check `.env` file has correct database credentials

### Database connection errors
- Ensure PostgreSQL is running: `brew services start postgresql@15`
- Verify database exists: `/opt/homebrew/opt/postgresql@15/bin/psql -U $(whoami) -l | grep cartdb`
- Check `.env` file in `backend/` directory

### Frontend can't connect to backend
- Ensure backend is running: `curl http://localhost:3000/health`
- Check browser console for CORS errors
- Verify `frontend/app.js` has correct API_BASE URL
