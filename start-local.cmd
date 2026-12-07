@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || goto missing
where npm.cmd >nul 2>&1 || goto missing
node -e "const [a,b]=process.versions.node.split('.').map(Number);if(!((a===22&&b>=13)||a>=24))process.exit(1)"
if errorlevel 1 goto missing
if not exist "node_modules\.bin\vite.cmd" (
  echo Installing project dependencies. Internet access is required.
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 goto failed
)
echo Starting RuleTime on http://localhost:5173
call npm.cmd run dev -- --host localhost --port 5173 --strictPort --open
if errorlevel 1 goto failed
exit /b 0
:missing
echo Install Node.js 24 LTS from https://nodejs.org/ and reopen VS Code.
pause
exit /b 1
:failed
echo Operation failed. Review the error above.
pause
exit /b 1
