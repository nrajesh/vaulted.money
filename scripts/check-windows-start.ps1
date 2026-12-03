# Checks that the Windows app built in release/win-unpacked actually starts.
# Windows only. Run after `electron-builder --win` (the Store build makes the
# same folder).
#
# It starts the app on a machine with no Vaulted Money data and waits for
# api-config.json, which the app writes once its window is created. A crash at
# start (such as the "Invalid package config" error every Windows build had
# until 2.3.2) leaves an error dialog and no file, so the check fails.
#
# It also checks that
# - the window title is just "Vaulted Money";
# - the data lives in %APPDATA%\Vaulted Money, and a folder left under the
#   old name (vite_react_shadcn_ts, used until 2.3.2) is moved there with its
#   contents (a marker file stands in for a user's data).
#
#   pwsh -NoProfile -File scripts/check-windows-start.ps1
param(
  [string]$ReleaseDir = "release",
  [int]$TimeoutSeconds = 90
)

$ErrorActionPreference = "Stop"
$exe = Join-Path $ReleaseDir "win-unpacked\Vaulted Money.exe"
if (-not (Test-Path $exe)) { throw "Not found: $exe" }

$dataDir = Join-Path $env:APPDATA "Vaulted Money"
$legacyDir = Join-Path $env:APPDATA "vite_react_shadcn_ts"
$config = Join-Path $dataDir "api-config.json"
# Never touch real data: run only where the app has no data folder yet (as on
# GitHub's fresh machines), and remove only what this run created.
$existing = @($dataDir, $legacyDir | Where-Object { Test-Path $_ })
if ($existing.Count -gt 0) {
  throw "Refusing to run: app data already exists at $($existing -join ', '). Run this check on a machine without Vaulted Money data."
}

function Stop-App {
  Get-Process | Where-Object ProcessName -eq "Vaulted Money" | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep 2
}

# Starts the app, waits for its settings file, returns the seconds it took.
function Start-AppAndWait {
  $process = Start-Process -FilePath $exe -PassThru
  foreach ($second in 1..$TimeoutSeconds) {
    Start-Sleep 1
    if (Test-Path $config) { return $second }
    if ($process.HasExited) { break }
  }
  throw "The app did not start: no $config after $TimeoutSeconds seconds (exited: $($process.HasExited))"
}

try {
  # 1. A fresh start.
  $seconds = Start-AppAndWait
  $count = @(Get-Process | Where-Object ProcessName -eq "Vaulted Money").Count
  "The app started in about $seconds seconds ($count processes): $config"
  if (Test-Path $legacyDir) { throw "The app also made the old data folder $legacyDir" }

  # The title bar must say just "Vaulted Money", not the web page's longer
  # title or Electron's default. The window appears after its first paint.
  $title = ""
  foreach ($attempt in 1..30) {
    $title = (Get-Process | Where-Object { $_.ProcessName -eq "Vaulted Money" -and $_.MainWindowTitle } | Select-Object -First 1).MainWindowTitle
    if ($title) { break }
    Start-Sleep 1
  }
  if ($title -cne "Vaulted Money") {
    throw "The window title is '$title', expected 'Vaulted Money'"
  }
  "The window title is '$title'"

  # 2. Data under the old folder name is moved to the new one.
  Stop-App
  Remove-Item $dataDir -Recurse -Force
  New-Item -ItemType Directory -Path $legacyDir | Out-Null
  Set-Content -Path (Join-Path $legacyDir "move-check.txt") -Value "synthetic"
  $null = Start-AppAndWait
  if (Test-Path $legacyDir) { throw "The old data folder was not moved: $legacyDir" }
  if (-not (Test-Path (Join-Path $dataDir "move-check.txt"))) { throw "The old folder's files did not reach $dataDir" }
  "The old data folder was moved to $dataDir"
} finally {
  Stop-App
  $dataDir, $legacyDir | ForEach-Object { Remove-Item $_ -Recurse -Force -ErrorAction SilentlyContinue }
}
