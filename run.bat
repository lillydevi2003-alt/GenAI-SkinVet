@echo off
title GenAI-SkinVet Framework Manager
echo ====================================================================
echo                 GenAI-SkinVet Startup and Build Utility
echo ====================================================================
echo.

:: Check for python installation
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH. Please install Python 3.10+.
    pause
    exit /b
)

:: Check for node installation
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH. Please install Node.js 18+.
    pause
    exit /b
)

echo [1/4] Configuring Python Backend...
cd backend
if not exist venv (
    echo Creating Python Virtual Environment (venv)...
    python -m venv venv
)

echo Activating Virtual Environment...
call venv\Scripts\activate

echo Upgrading pip and installing requirements...
python -m pip install --upgrade pip
pip install -r requirements.txt

echo.
echo [2/4] Starting FastAPI backend on http://127.0.0.1:8000...
start "GenAI-SkinVet Backend Server" cmd /k "call venv\Scripts\activate && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

echo.
echo [3/4] Configuring React Vite Frontend...
cd ../frontend
if not exist node_modules (
    echo Installing Node dependencies (npm install)...
    npm install
)

echo.
echo [4/4] Starting React Vite application on http://localhost:5173...
npm run dev

cd ..
pause
