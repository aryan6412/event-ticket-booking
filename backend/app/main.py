from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.auth import router as auth_router
from app.bookings import router as bookings_router
from app.database import Base, engine
from app.events import router as events_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
app.include_router(auth_router)
app.include_router(events_router)
app.include_router(bookings_router)


@app.get("/")
def read_root():
    return {"status": "ok"}


@app.get("/health")
def health_check():
    return {"status": "ok"}
