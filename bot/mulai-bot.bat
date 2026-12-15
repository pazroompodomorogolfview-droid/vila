@echo off
rem Klik dua kali untuk menyalakan bot WhatsApp villapuncak_paz.
rem Biarkan jendela ini terbuka. Tutup jendela = bot mati.
title Bot WhatsApp villapuncak_paz
cd /d "%~dp0"
if not exist node_modules (
  echo Memasang bot untuk pertama kali...
  call npm install
)
:ulang
node bot.js %*
if errorlevel 2 goto selesai
echo.
echo Bot berhenti. Menyalakan ulang dalam 10 detik... (tutup jendela untuk berhenti)
timeout /t 10 >nul
goto ulang
:selesai
pause
