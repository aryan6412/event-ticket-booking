# Event Ticket Booking System

A full-stack Event Ticket Booking System built using Test-Driven Development (TDD).

## Stack

- **Backend:** Python, FastAPI, SQLite, SQLAlchemy, Pydantic, pytest
- **Frontend:** React, Tailwind CSS *(planned in a later phase)*

## Setup

1. Copy `.env.example` to `.env` in the repository root and replace the placeholder values (`JWT_SECRET_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, etc.).
2. Create and activate the backend virtual environment, then install dependencies:
   ```bash
   cd backend
   python -m venv .venv
   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
3. Seed the initial admin user and sample upcoming events (idempotent):
   ```bash
   python -m app.seed
   ```
4. Run the API server:
   ```bash
   uvicorn app.main:app --reload
   ```
5. Run tests:
   ```bash
   pytest
   ```

## My AI Usage

*To be documented with real workflow notes and prompt logs in `prompts/`.*
