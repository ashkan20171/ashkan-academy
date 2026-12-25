@echo off
setlocal
cd /d "%~dp0.."
echo ============================================
echo Ashkan Academy - Windows setup (Node.js 26)
echo ============================================
where node >nul 2>nul || (echo Node.js is not installed. Install Node.js 26.15.0 and retry.& exit /b 1)
echo Using Node.js:
node --version
for /f "tokens=1 delims=v." %%a in ('node --version') do set NODE_MAJOR=%%a
if not "%NODE_MAJOR%"=="26" (
  echo This project release targets Node.js 26.15.0. You can also use Node.js 24 or 22.
  exit /b 1
)
echo.
echo Installing dependencies, including the N-API based SQLite driver...
call npm install || exit /b 1
echo.
echo Checking Node.js and SQLite runtime...
call npm run doctor || exit /b 1
echo.
echo Setup completed. Start the app with: npm run dev
endlocal
