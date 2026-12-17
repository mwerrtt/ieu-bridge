@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js 24+ gerekli & pause & exit /b 1)
if not exist node_modules\playwright-core (
  call npm ci --omit=dev --ignore-scripts --no-audit --no-fund
  if errorlevel 1 exit /b 1
)
node app.ts start
pause
