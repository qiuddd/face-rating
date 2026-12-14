@echo off
setlocal
cd /d "%~dp0"
if not defined PORT set "PORT=3812"
title FACE DRAFT
set "FACE_ENTRY="
if "%~1"=="trial" set "FACE_ENTRY=?test=1"
where.exe node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.14 or later.
  pause
  exit /b 1
)
curl.exe -fsS --max-time 2 http://localhost:%PORT%/api >nul 2>nul
if not errorlevel 1 (
  start "" http://localhost:%PORT%/%FACE_ENTRY%
  exit /b
)
start "" /b node -e "setTimeout(()=>require('child_process').execFile('explorer.exe',['http://localhost:'+Number(process.env.PORT)+'/%FACE_ENTRY%']),1100)"
node server.js
if errorlevel 1 pause
