$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot '..'
Set-Location $root

Write-Host '[1/4] Compilando servidor embebido...'
& (Join-Path $PSScriptRoot 'build-backend-exe.ps1')

Write-Host '[2/4] Compilando frontend...'
Set-Location (Join-Path $root 'frontend')
npm run build

Write-Host '[3/4] Instalando dependencias desktop...'
Set-Location (Join-Path $root 'desktop')
if (-not (Test-Path 'node_modules')) {
  npm install
}

Write-Host '[4/4] Generando instalador Windows...'
npm run dist

$backendInPackage = Join-Path $root 'desktop\release\win-unpacked\resources\backend\altochori-server.exe'
if (-not (Test-Path $backendInPackage)) {
  throw "El instalador no incluyo el backend en: $backendInPackage"
}

Write-Host ''
Write-Host 'Listo. Instalador en: desktop\release\'
Write-Host ''
Write-Host 'Uso para el local:'
Write-Host '  1. Instalar el .exe'
Write-Host '  2. Abrir Alto Chori (todo arranca solo)'
Write-Host '  3. En tablet/celu de la misma red: http://IP-DE-LA-PC:3748'
