@echo off
rem Memperbarui paket ini dari salinan aplikasi terbaru di komputer ini (folder sumber dicatat saat paket dibuat).
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0server\perbarui.ps1"
pause
