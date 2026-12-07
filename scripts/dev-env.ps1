# Proje içi Node 22'yi kullanmak için bu dosyayı nokta-kaynakla:
#   . .\scripts\dev-env.ps1
# Makinedeki global Node değişmez; Expo SDK 58 Node >= 22.13 ister.
$projectRoot = Split-Path -Parent $PSScriptRoot
$nodeDir = Join-Path $projectRoot '.tools\node'
if (-not (Test-Path (Join-Path $nodeDir 'node.exe'))) {
  Write-Error "Taşınabilir Node bulunamadı: $nodeDir"
  return
}
if (-not ($env:PATH -split ';' | Where-Object { $_ -eq $nodeDir })) {
  $env:PATH = "$nodeDir;$env:PATH"
}
Write-Host "Işıltı: node $(node -v), npm $(npm -v)"
