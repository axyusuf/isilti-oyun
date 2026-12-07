@echo off
rem Isilti - Expo Go ile telefonda test (telefon ve PC ayni Wi-Fi aginda olmali)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\expo-go.ps1"
pause
