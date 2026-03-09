$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$offlineDir = Join-Path $root 'offline'
$wheelhouse = Join-Path $offlineDir 'wheelhouse'
$npmCache = Join-Path $offlineDir 'npm-cache'

New-Item -ItemType Directory -Force -Path $wheelhouse | Out-Null
New-Item -ItemType Directory -Force -Path $npmCache | Out-Null

$echartsDir = Join-Path $root 'static\vendor\echarts'
$socketIoDir = Join-Path $root 'static\vendor\socket.io'
New-Item -ItemType Directory -Force -Path $echartsDir | Out-Null
New-Item -ItemType Directory -Force -Path $socketIoDir | Out-Null

if (!(Test-Path (Join-Path $root '.venv\Scripts\python.exe'))) {
  python -m venv .venv
}

& .\.venv\Scripts\python.exe -m pip install --upgrade pip

& .\.venv\Scripts\python.exe -m pip download -r requirements.txt -d $wheelhouse

npm ci --cache $npmCache

$echartsUrl = 'https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js'
$socketIoUrl = 'https://cdn.jsdelivr.net/npm/socket.io-client@4.7.5/dist/socket.io.min.js'

Invoke-WebRequest -Uri $echartsUrl -OutFile (Join-Path $echartsDir 'echarts.min.js') -UseBasicParsing
Invoke-WebRequest -Uri $socketIoUrl -OutFile (Join-Path $socketIoDir 'socket.io.min.js') -UseBasicParsing

Write-Host 'OK: Offline bundle preparado en backend-flask\offline y vendor JS actualizado.'
