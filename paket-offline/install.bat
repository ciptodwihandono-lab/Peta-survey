@echo off
rem Membuat pintasan "Peta Offline" di Desktop. Tidak mengubah pengaturan Windows lain, tidak butuh hak admin.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy RemoteSigned -Command "$d=[Environment]::GetFolderPath('Desktop'); $s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'Peta Offline.lnk')); $s.TargetPath='%~dp0jalankan.bat'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Description='Peta Survei dan Survei KEHATI (offline)'; $s.Save(); Write-Host ('Pintasan dibuat: ' + (Join-Path $d 'Peta Offline.lnk'))"
echo.
echo Selesai. Klik dua kali "Peta Offline" di Desktop untuk membuka kedua aplikasi.
echo Untuk menghapus: hapus pintasan itu dan folder ini.
pause
