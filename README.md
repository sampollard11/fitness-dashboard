# Fitness Dashboard

A local-only personal health dashboard. Ingests Garmin data automatically and manual daily logs, then visualises weight, calories, sleep, steps, heart rate, and estimates maintenance calories.

---

## Requirements

- **Python** 3.9 or later
- **Node.js** 18 or later (Node 14 will not work — Vite requires Node 18+)
- A Garmin Connect account

---

## 1. First-time setup

### Clone / navigate to the project directory

```bash
cd ~/fitness
```

### Create the `.env` file

```bash
cp .env.example .env
```

Edit `.env` and fill in your Garmin credentials:

```
GARMIN_EMAIL=your_email@example.com
GARMIN_PASSWORD=your_garmin_password
```

This file is gitignored and never leaves your machine.

### Create the Python virtual environment

```bash
python3 -m venv venv
venv/bin/pip install fastapi uvicorn python-dotenv garminconnect
```

### Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

---

## 2. Running the app

Open **two terminals**.

**Terminal 1 — backend:**

```bash
cd ~/fitness/backend
../venv/bin/uvicorn main:app --reload --port 8000
```

The backend runs migrations automatically on first start. You will see:

```
Applied migration 001_initial_schema.sql
INFO:     Uvicorn running on http://127.0.0.1:8000
```

**Terminal 2 — frontend:**

```bash
cd ~/fitness/frontend
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## 3. First-time Garmin backfill

Once both servers are running, click **↻ Sync Garmin** in the top-right of the app.

This triggers a 7-day sync by default. To backfill up to **2 years** of historical data, run this once from a third terminal (takes several minutes — Garmin rate-limits API calls):

```bash
curl -X POST http://localhost:8000/sync/backfill
```

You can watch progress in the backend terminal. The first run will prompt Garmin OAuth authentication and cache the tokens in `.garmin_tokens/` so subsequent syncs are instant.

---

## 4. Daily use

- **Log Today** — fill in your morning weight and daily calories each day.
- **↻ Sync Garmin** button — syncs the last 7 days of Garmin data (sleep, steps, HR, activities).
- **Dashboard** — charts update automatically after each sync or log entry.
- **Feedback button** (bottom-right circle) — log ideas or bugs at any time.

---

## Project structure

```
fitness/
├── backend/
│   ├── main.py               # FastAPI app, runs migrations on startup
│   ├── database.py           # SQLite connection and migration runner
│   ├── garmin_client.py      # Garmin auth with token caching
│   ├── garmin_sync.py        # Data sync logic (sleep, steps, HR, activities)
│   ├── routers/
│   │   ├── log.py            # POST/GET /log
│   │   ├── dashboard.py      # GET /dashboard/summary, /charts, /tdee
│   │   ├── activities.py     # GET /activities, /activities/types
│   │   ├── performance.py    # GET /performance
│   │   └── feedback.py       # POST/GET/DELETE /feedback
│   ├── utils/
│   │   └── tdee_calc.py      # TDEE estimation logic (well-commented)
│   └── migrations/
│       └── 001_initial_schema.sql
├── frontend/
│   └── src/
│       ├── pages/            # Dashboard, LogToday, ExerciseLog, Performance, IdeasLog
│       └── components/       # Nav, StatCard, TDEEPanel, FeedbackButton, charts/
├── data/
│   └── fitness.db            # SQLite database (auto-created, gitignored)
├── .garmin_tokens/           # Cached OAuth tokens (auto-created, gitignored)
├── .env                      # Your credentials (gitignored)
└── .env.example              # Template
```
