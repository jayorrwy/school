$ErrorActionPreference = 'Stop'

$stage = 'C:\Users\wysoc\Downloads\GTA Mods\_codex_stage'
$output = 'C:\Users\wysoc\Downloads\GTA Mods\_codex_ready_to_copy'
$temp = Join-Path $stage 'extract_stage'

if (Test-Path -LiteralPath $output) {
    Remove-Item -LiteralPath $output -Recurse -Force
}

New-Item -ItemType Directory -Force -Path $output | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $output 'scripts') | Out-Null
New-Item -ItemType Directory -Force -Path $temp | Out-Null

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

Expand-Archive -LiteralPath (Join-Path $stage 'ScriptHookVDotNet-nightly.zip') -DestinationPath $shvdnTemp -Force
Expand-Archive -LiteralPath (Join-Path $stage 'LemonUI.zip') -DestinationPath $lemonTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\1bc82c-ScheduleV 2.0 by V8Enthusiast.zip' -DestinationPath $scheduleTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\390e5e-DriverJobsV_1.2.0.zip' -DestinationPath $driverTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\40be60-TruckerJob v1.1.2 by premysl_official.zip' -DestinationPath $truckTemp -Force
Expand-Archive -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\7f448d-FuelSystem v1.6 by premysl_official.zip' -DestinationPath $fuelTemp -Force

Get-ChildItem -LiteralPath $shvdnTemp -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $output $_.Name) -Force
}

Copy-Item -LiteralPath (Join-Path $lemonTemp 'SHVDN3\LemonUI.SHVDN3.dll') -Destination (Join-Path $output 'scripts\LemonUI.SHVDN3.dll') -Force
Copy-Item -LiteralPath (Join-Path $lemonTemp 'SHVDN3\LemonUI.SHVDN3.xml') -Destination (Join-Path $output 'scripts\LemonUI.SHVDN3.xml') -Force

Copy-Item -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\088b59-JobsV\JobsV.dll' -Destination (Join-Path $output 'scripts\JobsV.dll') -Force
Copy-Item -LiteralPath 'C:\Users\wysoc\Downloads\GTA Mods\088b59-JobsV\JobsV.config' -Destination (Join-Path $output 'scripts\JobsV.config') -Force

Copy-Item -LiteralPath (Join-Path $scheduleTemp 'ScheduleV\ScheduleV.dll') -Destination (Join-Path $output 'scripts\ScheduleV.dll') -Force
Copy-Item -LiteralPath (Join-Path $scheduleTemp 'ScheduleV\V8InventorySystem.dll') -Destination (Join-Path $output 'scripts\V8InventorySystem.dll') -Force
Copy-Item -LiteralPath (Join-Path $scheduleTemp 'ScheduleV\ScheduleV') -Destination (Join-Path $output 'scripts\ScheduleV') -Recurse -Force
Copy-Item -LiteralPath (Join-Path $scheduleTemp 'ScheduleV\V8Inventory') -Destination (Join-Path $output 'scripts\V8Inventory') -Recurse -Force

Copy-Item -LiteralPath (Join-Path $driverTemp 'DriverJobs.dll') -Destination (Join-Path $output 'scripts\DriverJobs.dll') -Force
Copy-Item -LiteralPath (Join-Path $driverTemp 'DriverJobsData') -Destination (Join-Path $output 'scripts\DriverJobsData') -Recurse -Force

Copy-Item -LiteralPath (Join-Path $truckTemp 'TruckerJob v1.1.1 by premysl_official\TruckerJob.dll') -Destination (Join-Path $output 'scripts\TruckerJob.dll') -Force
Copy-Item -LiteralPath (Join-Path $truckTemp 'TruckerJob v1.1.1 by premysl_official\TruckerJob.ini') -Destination (Join-Path $output 'scripts\TruckerJob.ini') -Force

Copy-Item -LiteralPath (Join-Path $fuelTemp 'FuelSystem v1.6 by premysl_official\FuelSystem.dll') -Destination (Join-Path $output 'scripts\FuelSystem.dll') -Force
Copy-Item -LiteralPath (Join-Path $fuelTemp 'FuelSystem v1.6 by premysl_official\FuelSystem.ini') -Destination (Join-Path $output 'scripts\FuelSystem.ini') -Force
Copy-Item -LiteralPath (Join-Path $fuelTemp 'FuelSystem v1.6 by premysl_official\RefuelSound.wav') -Destination (Join-Path $output 'scripts\RefuelSound.wav') -Force

$notes = @(
    'Ready-to-copy stable GTA V Legacy mod pack built by Codex on ' + (Get-Date -Format s),
    '',
    'Copy these root files into:',
    'C:\Program Files\Rockstar Games\Grand Theft Auto V Legacy',
    '',
    'Then copy the scripts folder into:',
    'C:\Program Files\Rockstar Games\Grand Theft Auto V Legacy\scripts',
    '',
    'Missing because the official site blocked CLI download:',
    '  ScriptHookV.dll',
    '  dinput8.dll',
    '',
    'Official source for Script Hook V:',
    'https://www.dev-c.com/gtav/scripthookv/'
)

Set-Content -LiteralPath (Join-Path $output 'README-CODEX.txt') -Value $notes

Write-Output 'Ready-to-copy root:'
Get-ChildItem -LiteralPath $output -Force |
    Sort-Object Name |
    Select-Object Name, Mode

Write-Output ''
Write-Output 'Ready-to-copy scripts:'
Get-ChildItem -LiteralPath (Join-Path $output 'scripts') -Force |
    Sort-Object Name |
    Select-Object Name, Mode
