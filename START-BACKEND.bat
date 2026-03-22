@echo off
echo.
echo ========================================
echo   CropSense Backend Starting...
echo ========================================
echo.
cd /d "%~dp0backend"
echo Installing dependencies...
call npm install
echo.
echo Starting server on http://localhost:5000
echo.
node server.js
pause
