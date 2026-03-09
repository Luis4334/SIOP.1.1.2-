$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$backend = Join-Path $root 'backend-flask'
$venvPy = Join-Path $backend '.venv\Scripts\python.exe'

if (!(Test-Path $backend)) { throw "No existe: $backend" }
if (!(Test-Path $venvPy)) { throw "No existe el Python del venv: $venvPy" }
if (!(Test-Path (Join-Path $backend 'node_modules'))) { throw "No existe node_modules en backend-flask. Ejecuta npm ci primero." }

$requiredVendor = @(
  (Join-Path $backend 'static\vendor\echarts\echarts.min.js'),
  (Join-Path $backend 'static\vendor\socket.io\socket.io.min.js'),
  (Join-Path $backend 'static\vendor\vue\vue.global.prod.js'),
  (Join-Path $backend 'static\vendor\vue-router\vue-router.global.prod.js')
)
foreach ($f in $requiredVendor) {
  if (!(Test-Path $f)) { throw "Falta vendor requerido: $f" }
}

$distDir = Join-Path $root 'dist'
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$stage = Join-Path $distDir ("SIOP_portable_" + $stamp)

if (Test-Path $stage) {
  Remove-Item -Recurse -Force $stage
}
New-Item -ItemType Directory -Force -Path $stage | Out-Null

$itemsToCopy = @(
  'backend-flask',
  'comunicacion-modbus-fast.py',
  'comunicacion-modbus-fastrolando.py',
  'README.md',
  'README_PID_AUTOMATICO.md',
  'escenario_automatico.md',
  'test_manual_mode.py'
)

foreach ($item in $itemsToCopy) {
  $src = Join-Path $root $item
  if (Test-Path $src) {
    Copy-Item -Recurse -Force $src (Join-Path $stage $item)
  }
}

$runBackend = Join-Path $stage 'run_backend.ps1'
@'
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend-flask'
$py = Join-Path $backend '.venv\Scripts\python.exe'

if (!(Test-Path $py)) { throw "No existe: $py" }

Set-Location $backend
& $py app.py
'@ | Set-Content -Encoding UTF8 $runBackend

$runSim = Join-Path $stage 'run_simulador.ps1'
@'
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend-flask'
$py = Join-Path $backend '.venv\Scripts\python.exe'

if (!(Test-Path $py)) { throw "No existe: $py" }

Set-Location $root
& $py .\comunicacion-modbus-fastrolando.py
'@ | Set-Content -Encoding UTF8 $runSim

$zipPath = Join-Path $distDir ("SIOP_portable_" + $stamp + '.zip')
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }

Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zipPath -Force

Write-Host "OK: Paquete portable creado: $zipPath"
Write-Host "Copia y extrae el ZIP en la PC industrial y ejecuta: run_backend.ps1 (y opcional run_simulador.ps1)"
