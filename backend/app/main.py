from fastapi import FastAPI

app = FastAPI(title="Event Ticket Booking API")


@app.get("/")
def read_root():
    return {"status": "ok"}


@app.get("/health")
def health_check():
    return {"status": "ok"}
