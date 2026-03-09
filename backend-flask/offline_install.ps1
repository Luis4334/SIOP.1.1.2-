$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$offlineDir = Join-Path $root 'offline'
$wheelhouse = Join-Path $offlineDir 'wheelhouse'
$npmCache = Join-Path $offlineDir 'npm-cache'

if (!(Test-Path $wheelhouse)) { throw "No existe $wheelhouse. Ejecuta primero offline_prepare.ps1 con internet." }
if (!(Test-Path $npmCache)) { throw "No existe $npmCache. Ejecuta primero offline_prepare.ps1 con internet." }

if (!(Test-Path (Join-Path $root '.venv\Scripts\python.exe'))) {
  python -m venv .venv
}

& .\.venv\Scripts\python.exe -m pip install --no-index --find-links $wheelhouse -r requirements.txt

npm ci --offline --cache $npmCache

Write-Host 'OK: Dependencias instaladas en modo offline.'
