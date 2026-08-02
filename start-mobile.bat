@echo off
title thearvina v2 - phone preview
cd /d "%~dp0"
echo ============================================
echo   thearvina.com v2 - phone preview
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found on PATH. Install from https://nodejs.org then re-run.
  pause
  exit /b 1
)

if not exist node_modules (
  echo node_modules missing - installing dependencies first...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
  echo.
)

echo On your phone, connect to the SAME Wi-Fi as this PC, then open one of:
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
  for /f "tokens=* delims= " %%b in ("%%a") do echo    http://%%b:3000
)
echo.
echo If none of those load, Windows Firewall is blocking Node. Allow it on
echo PRIVATE networks when prompted, or run this once in an ADMIN PowerShell:
echo    New-NetFirewallRule -DisplayName "Next dev 3000" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow -Profile Private
echo.
echo Leave this window OPEN while viewing the site. Ctrl+C or close to stop.
echo.

call npx next dev -H 0.0.0.0
pause
