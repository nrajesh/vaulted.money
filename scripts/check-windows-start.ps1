# Checks that the Windows app built in release/win-unpacked actually starts.
# Windows only. Run after `electron-builder --win` (the Store build makes the
# same folder).
#
# It starts the app on a machine with no Vaulted Money data and waits for api-config.json,
# which the app writes once its window is created. A crash at start (such as
# the "Invalid package config" error every Windows build had until 2.3.2)
# leaves an error dialog and no file, so the check fails. It also checks the
# window title.
#
#   pwsh -NoProfile -File scripts/check-windows-start.ps1
param(
  [string]$ReleaseDir = "release",
  [int]$TimeoutSeconds = 90
)

$ErrorActionPreference = "Stop"
$exe = Join-Path $ReleaseDir "win-unpacked\Vaulted Money.exe"
if (-not (Test-Path $exe)) { throw "Not found: $exe" }

# The installed app's data folder is named after package.json's "name"
# (vite_react_shadcn_ts), as on macOS; "Vaulted Money" is checked as well.
$dataDirs = @("vite_react_shadcn_ts", "Vaulted Money") | ForEach-Object { Join-Path $env:APPDATA $_ }
$configs = $dataDirs | ForEach-Object { Join-Path $_ "api-config.json" }
# Never touch real data: run only where the app has no data folder yet (as on
# GitHub's fresh machines), and remove only what this run created.
$existing = @($dataDirs | Where-Object { Test-Path $_ })
if ($existing.Count -gt 0) {
  throw "Refusing to run: app data already exists at $($existing -join ', '). Run this check on a machine without Vaulted Money data."
}

$process = Start-Process -FilePath $exe -PassThru
try {
  $started = $false
  foreach ($second in 1..$TimeoutSeconds) {
    Start-Sleep 1
    if ($configs | Where-Object { Test-Path $_ }) { $started = $true; break }
    if ($process.HasExited) { break }
  }
  if (-not $started) {
    throw "The app did not start: no api-config.json after $TimeoutSeconds seconds (exited: $($process.HasExited))"
  }
  $count = @(Get-Process | Where-Object ProcessName -eq "Vaulted Money").Count
  "The app started in about $second seconds ($count processes): $(($configs | Where-Object { Test-Path $_ }) -join ', ')"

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
} finally {
  Get-Process | Where-Object ProcessName -eq "Vaulted Money" | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep 2
  $dataDirs | ForEach-Object { Remove-Item $_ -Recurse -Force -ErrorAction SilentlyContinue }
}
