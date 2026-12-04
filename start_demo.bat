@echo off
title SiteGuard AI — One-Click Launcher (Team Shadow Apex)
set ROOT=%~dp0
set BACKEND=%ROOT%backend
set FRONTEND=%ROOT%frontend
set VENV=%BACKEND%\.venv

echo === SiteGuard AI — Starting Full-Stack Local Demo ===

if not exist "%VENV%\Scripts\python.exe" (
    echo [1/5] Creating Python virtual environment...
    python -m venv "%VENV%"
)

if not exist "%VENV%\Scripts\uvicorn.exe" (
    echo [2/5] Installing backend dependencies...
    "%VENV%\Scripts\python.exe" -m pip install --upgrade pip
    "%VENV%\Scripts\python.exe" -m pip install -r "%BACKEND%\requirements.txt"
)

if not exist "%BACKEND%\.env" (
    copy "%BACKEND%\.env.example" "%BACKEND%\.env" >nul
)

if not exist "%BACKEND%\siteguard.db" (
    echo [3/5] Seeding Zero-PII demo database...
    pushd "%BACKEND%"
    "%VENV%\Scripts\python.exe" scripts\seed_demo_data.py
    popd
)

echo [4/5] Launching FastAPI Backend on http://localhost:8000 ...
start "SiteGuard AI Backend (:8000)" cmd /k "cd /d %BACKEND% && %VENV%\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload"

echo [5/5] Serving Frontend UI on http://localhost:5173 ...
start "SiteGuard AI Frontend (:5173)" cmd /k "cd /d %FRONTEND% && %VENV%\Scripts\python.exe -m http.server 5173"

timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"
echo SiteGuard AI launched! Open http://localhost:5173
