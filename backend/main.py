from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from database import run_migrations
from routers import log as log_router
from routers import dashboard as dashboard_router
from routers import activities as activities_router
from routers import performance as performance_router
from routers import feedback as feedback_router
from routers import daily_table as daily_table_router
from routers import health_sync as health_sync_router

app = FastAPI(title="Fitness Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(log_router.router)
app.include_router(dashboard_router.router)
app.include_router(activities_router.router)
app.include_router(performance_router.router)
app.include_router(feedback_router.router)
app.include_router(daily_table_router.router)
app.include_router(health_sync_router.router)


@app.on_event("startup")
def startup():
    run_migrations()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/sync")
def sync():
    """Sync the last 7 days of Garmin data."""
    try:
        from garmin_sync import sync_recent
        result = sync_recent()
        return result
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/sync/backfill")
def sync_backfill():
    """Backfill up to 2 years of Garmin data. Runs once; takes several minutes."""
    try:
        from garmin_sync import backfill
        result = backfill()
        return result
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
