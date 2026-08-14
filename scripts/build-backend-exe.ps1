$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..\backend')

if (-not (Test-Path 'venv\Scripts\python.exe')) {
  Write-Host 'Creando entorno virtual...'
  python -m venv venv
}

Write-Host 'Instalando dependencias backend...'
& 'venv\Scripts\pip.exe' install -r requirements.txt -q
& 'venv\Scripts\python.exe' -m pip install pyinstaller -q

Write-Host 'Preparando credenciales embebidas...'
if (Test-Path 'seed_users.py') {
  Copy-Item 'seed_users.py' 'app\desktop\credentials.py' -Force
} elseif (Test-Path 'seed_users.example.py') {
  Copy-Item 'seed_users.example.py' 'app\desktop\credentials.py' -Force
}

Write-Host 'Compilando servidor embebido...'
& 'venv\Scripts\python.exe' -m PyInstaller altochori.spec --noconfirm --clean
if (-not (Test-Path 'dist\altochori-server.exe')) {
  throw 'No se genero dist\altochori-server.exe'
}

Write-Host ''
Write-Host 'Servidor listo: backend\dist\altochori-server.exe'
