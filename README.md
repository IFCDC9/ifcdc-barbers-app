# IFCDC Barbers App

Production-ready scheduling platform with Google Calendar sync.

## Stack
- Backend: Node.js / Express / PostgreSQL
- Mobile: Flutter (iOS-first)
- Auth: Google OAuth
- Calendar: Google Calendar API

## Quick Start (Local Development)

**Option A - Windows (PowerShell):**
```powershell
.\setup.ps1
npm run dev
```

**Option B - Manual:**
1. **Start PostgreSQL** (Docker): `docker compose up -d` or install PostgreSQL locally
2. **Install & run**: `npm install` → `npm run db:push` → `npm run dev`
3. **Configure** (optional): Edit `.env` with your Google OAuth, email, etc.

> If the zip created a nested folder, run commands from the inner `IFCDC-BARBERS-APP` folder (where `package.json` lives).

## Scripts
- `npm run dev` - Development server with hot reload
- `npm run build` - Build for production
- `npm start` - Run production build
- `npm run db:push` - Push schema to database

## Run Mobile
cd mobile
flutter run
