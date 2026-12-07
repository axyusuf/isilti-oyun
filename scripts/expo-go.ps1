# Expo Go ile telefonda test: sunucuyu başlatır, QR kodu bu pencerede görünür.
# Telefon ve bilgisayar AYNI Wi-Fi ağında olmalı. Kapatmak için pencereyi kapat (veya Ctrl+C).
Set-Location (Split-Path -Parent $PSScriptRoot)
. .\scripts\dev-env.ps1
node .\scripts\qr-uret.mjs
npx expo start --lan --clear --port 8083 2>&1 | Tee-Object -FilePath .\expo-go.log
