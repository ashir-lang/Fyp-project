# UniSchedule AI — University Timetable & Smart Slot Exchange System (First 40%)

A full-stack **AI-Based University Timetable & Smart Slot Exchange System** built with:
- **Frontend**: React.js (Vite) + Tailwind CSS + React Router + Lucide Icons
- **Backend**: Node.js + Express.js + PostgreSQL + JWT + bcryptjs
- **AI Service**: Python + FastAPI + Google OR-Tools (CP-SAT Solver)

## Quick Start

### 1. Database Setup (PostgreSQL)
Create a PostgreSQL database (e.g., `ai_timetable_db`), update `backend/.env` with your `DATABASE_URL`, then run:
```bash
cd backend
npm install
npm run db:init
```

### 2. Start Node.js Backend
```bash
cd backend
npm run dev
```

### 3. Start Python AI Service
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Start React Frontend
```bash
cd frontend
npm install
npm run dev
```

## Demo Credentials
- **Admin**: `admin@university.edu` / `Password123!`
- **Teacher**: `ali.raza@university.edu` / `Password123!`
