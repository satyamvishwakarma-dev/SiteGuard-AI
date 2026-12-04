# SiteGuard AI — One-Click Windows PowerShell Launcher (Team Shadow Apex)
$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"
$VenvDir = Join-Path $BackendDir ".venv"

Write-Host "=== SiteGuard AI — Starting Full-Stack Local Demo ===" -ForegroundColor Cyan

if (-not (Test-Path $VenvDir)) {
    Write-Host "[1/5] Creating Python virtual environment..." -ForegroundColor Yellow
    python -m venv $VenvDir
}

$PythonExe = Join-Path $VenvDir "Scripts\python.exe"
$UvicornExe = Join-Path $VenvDir "Scripts\uvicorn.exe"

if (-not (Test-Path $UvicornExe)) {
    Write-Host "[2/5] Installing backend requirements..." -ForegroundColor Yellow
    & $PythonExe -m pip install --upgrade pip
    & $PythonExe -m pip install -r (Join-Path $BackendDir "requirements.txt")
}

$EnvFile = Join-Path $BackendDir ".env"
if (-not (Test-Path $EnvFile)) {
    Copy-Item (Join-Path $BackendDir ".env.example") $EnvFile
}

$DbFile = Join-Path $BackendDir "siteguard.db"
if (-not (Test-Path $DbFile)) {
    Write-Host "[3/5] Seeding Zero-PII demo database (siteguard.db)..." -ForegroundColor Yellow
    Push-Location $BackendDir
    & $PythonExe scripts\seed_demo_data.py
    Pop-Location
}

Write-Host "[4/5] Launching FastAPI Backend on http://localhost:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$BackendDir'; & '$UvicornExe' app.main:app --host 0.0.0.0 --port 8000 --reload"

Write-Host "[5/5] Serving Frontend UI on http://localhost:5173 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$FrontendDir'; & '$PythonExe' -m http.server 5173"

Start-Sleep -Seconds 3
Start-Process "http://localhost:5173"
Write-Host "SiteGuard AI is live! Backend: http://localhost:8000/docs | Frontend: http://localhost:5173" -ForegroundColor Cyan
