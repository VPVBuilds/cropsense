@echo off
echo.
echo ========================================
echo   CropSense Frontend Starting...
echo ========================================
echo.
cd /d "%~dp0frontend"
echo Installing dependencies (first time takes 2-3 mins)...
call npm install
echo.
echo Opening http://localhost:5173 in browser...
start http://localhost:5173
echo.
call npm run dev
pause
