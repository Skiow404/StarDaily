@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 24 or newer first. & pause & exit /b 1)
if not exist "node_modules\esbuild\package.json" (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run build
if errorlevel 1 goto failed
node src/server.ts --demo --open
if errorlevel 1 goto failed
exit /b 0
:failed
echo StarDaily could not start. See the messages above.
pause
exit /b 1
