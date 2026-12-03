@echo off
setlocal
cd /d "%~dp0"
title SLAO Store Launcher

echo ========================================
echo    SLAO STORE - LIVE / LOCAL STARTER
echo ========================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or is not in PATH.
  echo Install the LTS version from https://nodejs.org/ and then run this file again.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\express" (
  echo Installing required backend packages. This needs an internet connection...
  call npm install
  if errorlevel 1 (
    echo Package installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

start "SLAO Backend (Auto-Reload)" cmd /k "cd /d ""%~dp0"" && (node --watch server.js || npm start)"
timeout /t 3 /nobreak >nul
start "" "http://localhost:3000"
echo.
echo Store: http://localhost:3000
echo Admin Orders: http://localhost:3000/admin-orders.html
echo VS Code Live Server config (.vscode/settings.json) is also included on port 5500.
echo Note: For API routes (/api/*) and slao_database.json, always use http://localhost:3000.
echo Keep the SLAO Backend command window open while using the store.
echo Close that command window to stop the local backend.
echo.
pause
