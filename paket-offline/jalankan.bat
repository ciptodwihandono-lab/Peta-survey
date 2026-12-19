@echo off
rem Menjalankan Peta Offline di komputer ini (tanpa internet, tanpa server luar).
cd /d "%~dp0"
title Peta Offline
where node >nul 2>nul
if %errorlevel%==0 (
  node "%~dp0server\server.js"
) else (
  echo Node.js tidak ditemukan, memakai PowerShell.
  powershell -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0server\server.ps1"
)
if errorlevel 1 pause
