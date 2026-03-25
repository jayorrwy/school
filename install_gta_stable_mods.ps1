$ErrorActionPreference = 'Stop'

$game = 'C:\Program Files\Rockstar Games\Grand Theft Auto V Legacy'
$stage = 'C:\Users\wysoc\Downloads\GTA Mods\_codex_stage'
$backup = Join-Path $game ('codex_backup_' + (Get-Date -Format 'yyyyMMdd_HHmmss'))
$temp = Join-Path $stage 'extract'

New-Item -ItemType Directory -Force -Path $backup | Out-Null
New-Item -ItemType Directory -Force -Path $temp | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $game 'scripts') | Out-Null

function Backup-IfExists([string]$path) {
    if (Test-Path -LiteralPath $path) {
        $relative = $path.Substring($game.Length).TrimStart('\')
        $destination = Join-Path $backup $relative
        $destinationDir = Split-Path -Parent $destination
        if ($destinationDir) {
            New-Item -ItemType Directory -Force -Path $destinationDir | Out-Null
        }
        Copy-Item -LiteralPath $path -Destination $destination -Force
    }
}

function Copy-WithBackup([string]$source, [string]$destination) {
    Backup-IfExists $destination
    $destinationDir = Split-Path -Parent $destination
    if ($destinationDir) {
        New-Item -ItemType Directory -Force -Path $destinationDir | Out-Null
    }
    Copy-Item -LiteralPath $source -Destination $destination -Force
}

function Replace-Dir([string]$source, [string]$destination) {
    Backup-IfExists $destination
    if (Test-Path -LiteralPath $destination) {
        Remove-Item -LiteralPath $destination -Recurse -Force
    }
    $destinationParent = Split-Path -Parent $destination
    if ($destinationParent) {
        New-Item -ItemType Directory -Force -Path $destinationParent | Out-Null
    }
    Copy-Item -LiteralPath $source -Destination $destination -Recurse -Force
}

$shvdnTemp = Join-Path $temp 'shvdn'
$lemonTemp = Join-Path $temp 'lemon'
$scheduleTemp = Join-Path $temp 'schedule'
$driverTemp = Join-Path $temp 'driverjobs'
$truckTemp = Join-Path $temp 'trucker'
$fuelTemp = Join-Path $temp 'fuel'

Remove-Item -LiteralPath $shvdnTemp -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $lemonTemp -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $scheduleTemp -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $driverTemp -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $truckTemp -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $fuelTemp -Recurse -Force -ErrorAction SilentlyContinue

Expand-Archive -LiteralPath (Join-Path $stage 'ScriptHookVDotNet.zip') -DestinationPath $shvdnTemp -Force
Expand-Archive -LiteralPath (Join-Path $stage 'LemonUI.zip') -DestinationPath $lemonTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\1bc82c-ScheduleV 2.0 by V8Enthusiast.zip' -DestinationPath $scheduleTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\390e5e-DriverJobsV_1.2.0.zip' -DestinationPath $driverTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\40be60-TruckerJob v1.1.2 by premysl_official.zip' -DestinationPath $truckTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\7f448d-FuelSystem v1.6 by premysl_official.zip' -DestinationPath $fuelTemp -Force

Get-ChildItem -LiteralPath $shvdnTemp -File | ForEach-Object {
    Copy-WithBackup $_.FullName (Join-Path $game $_.Name)
}

Copy-WithBackup (Join-Path $lemonTemp 'SHVDN3\LemonUI.SHVDN3.dll') (Join-Path $game 'scripts\LemonUI.SHVDN3.dll')
Copy-WithBackup (Join-Path $lemonTemp 'SHVDN3\LemonUI.SHVDN3.xml') (Join-Path $game 'scripts\LemonUI.SHVDN3.xml')

Copy-WithBackup 'C:\Users\wysoc\Downloads\GTA Mods\088b59-JobsV\JobsV.dll' (Join-Path $game 'scripts\JobsV.dll')
Copy-WithBackup 'C:\Users\wysoc\Downloads\GTA Mods\088b59-JobsV\JobsV.config' (Join-Path $game 'scripts\JobsV.config')

Copy-WithBackup (Join-Path $scheduleTemp 'ScheduleV\ScheduleV.dll') (Join-Path $game 'scripts\ScheduleV.dll')
Copy-WithBackup (Join-Path $scheduleTemp 'ScheduleV\V8InventorySystem.dll') (Join-Path $game 'scripts\V8InventorySystem.dll')
Replace-Dir (Join-Path $scheduleTemp 'ScheduleV\ScheduleV') (Join-Path $game 'scripts\ScheduleV')
Replace-Dir (Join-Path $scheduleTemp 'ScheduleV\V8Inventory') (Join-Path $game 'scripts\V8Inventory')

Copy-WithBackup (Join-Path $driverTemp 'DriverJobs.dll') (Join-Path $game 'scripts\DriverJobs.dll')
Replace-Dir (Join-Path $driverTemp 'DriverJobsData') (Join-Path $game 'scripts\DriverJobsData')

Copy-WithBackup (Join-Path $truckTemp 'TruckerJob v1.1.1 by premysl_official\TruckerJob.dll') (Join-Path $game 'scripts\TruckerJob.dll')
Copy-WithBackup (Join-Path $truckTemp 'TruckerJob v1.1.1 by premysl_official\TruckerJob.ini') (Join-Path $game 'scripts\TruckerJob.ini')

Copy-WithBackup (Join-Path $fuelTemp 'FuelSystem v1.6 by premysl_official\FuelSystem.dll') (Join-Path $game 'scripts\FuelSystem.dll')
Copy-WithBackup (Join-Path $fuelTemp 'FuelSystem v1.6 by premysl_official\FuelSystem.ini') (Join-Path $game 'scripts\FuelSystem.ini')
Copy-WithBackup (Join-Path $fuelTemp 'FuelSystem v1.6 by premysl_official\RefuelSound.wav') (Join-Path $game 'scripts\RefuelSound.wav')

$manifest = @(
    'Installed by Codex on ' + (Get-Date -Format s),
    'Game root files:',
    '  ScriptHookVDotNet.asi',
    '  ScriptHookVDotNet.ini',
    '  ScriptHookVDotNet2.dll',
    '  ScriptHookVDotNet2.xml',
    '  ScriptHookVDotNet3.dll',
    '  ScriptHookVDotNet3.xml',
    'Scripts files/folders:',
    '  LemonUI.SHVDN3.dll',
    '  LemonUI.SHVDN3.xml',
    '  JobsV.dll',
    '  JobsV.config',
    '  ScheduleV.dll',
    '  V8InventorySystem.dll',
    '  ScheduleV\',
    '  V8Inventory\',
    '  DriverJobs.dll',
    '  DriverJobsData\',
    '  TruckerJob.dll',
    '  TruckerJob.ini',
    '  FuelSystem.dll',
    '  FuelSystem.ini',
    '  RefuelSound.wav',
    'Missing official runtime still needed:',
    '  ScriptHookV.dll',
    '  dinput8.dll'
)

Set-Content -LiteralPath (Join-Path $backup 'install_manifest.txt') -Value $manifest

Write-Output 'Game root:'
Get-ChildItem -LiteralPath $game -Force |
    Where-Object { $_.Name -match 'ScriptHookVDotNet|scripts|codex_backup_' } |
    Select-Object Name, Mode

Write-Output ''
Write-Output 'Scripts folder:'
Get-ChildItem -LiteralPath (Join-Path $game 'scripts') -Force |
    Sort-Object Name |
    Select-Object Name, Mode
