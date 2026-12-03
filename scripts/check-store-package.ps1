# Checks the Microsoft Store packages before the owner uploads one to Partner
# Center (see documentation/MICROSOFT_STORE.md). Windows only.
#
# 1. Each package's manifest carries the identity Partner Center reserved
#    (Product identity page) and the app version with ".0" on the end, as the
#    Store requires.
# 2. The x64 package installs and starts. The Store signs packages itself, so this check
#    signs a copy with a throwaway self-signed certificate made for the
#    purpose, installs it, reads the package family name Windows gives it, and
#    removes it again. The MCP server (mcp/server.mjs) looks for the Store
#    app's settings under that family name, so a change fails here.
#
#   pwsh -NoProfile -File scripts/check-store-package.ps1
param([string]$ReleaseDir = "release")

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression.FileSystem

$expectedName = "Imaginest.VaultedMoney"
$expectedPublisher = "CN=0CBBB59C-D7E2-4DB3-A52F-96BEF0A09D81"
$expectedDisplayName = "Imaginest"
$expectedFamily = "Imaginest.VaultedMoney_nkgx02g7emyvc"
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$expectedVersion = "$version.0"

$packages = Get-ChildItem $ReleaseDir -Filter "*-store-*.appx"
if ($packages.Count -ne 2) { throw "Expected 2 Store packages (x64 and arm64), found $($packages.Count)" }

foreach ($package in $packages) {
  $zip = [System.IO.Compression.ZipFile]::OpenRead($package.FullName)
  try {
    $entry = $zip.GetEntry("AppxManifest.xml")
    $reader = New-Object System.IO.StreamReader($entry.Open())
    [xml]$manifest = $reader.ReadToEnd()
    $reader.Dispose()
  } finally { $zip.Dispose() }

  $identity = $manifest.Package.Identity
  $checks = @{
    "Name" = @($identity.Name, $expectedName)
    "Publisher" = @($identity.Publisher, $expectedPublisher)
    "Version" = @($identity.Version, $expectedVersion)
    "PublisherDisplayName" = @($manifest.Package.Properties.PublisherDisplayName, $expectedDisplayName)
  }
  foreach ($field in $checks.Keys) {
    $actual, $expected = $checks[$field]
    if ($actual -ne $expected) { throw "$($package.Name): $field is '$actual', expected '$expected'" }
  }
  "$($package.Name): identity OK ($($identity.ProcessorArchitecture), $($identity.Version))"
}

# Install test with a throwaway certificate (never the Store's own signing).
# It installs, starts and then removes the package, and Windows deletes a
# package's data on removal, so it refuses to run where the app or its data
# already exists (GitHub's machines are fresh).
if (Get-AppxPackage $expectedName) {
  throw "Refusing to run: $expectedName is already installed here, and removing it would delete its data."
}
$existingData = @("vite_react_shadcn_ts", "Vaulted Money") | ForEach-Object { Join-Path $env:APPDATA $_ } | Where-Object { Test-Path $_ }
if ($existingData.Count -gt 0) {
  throw "Refusing to run: app data already exists at $($existingData -join ', ')."
}
$x64 = $packages | Where-Object Name -like "*-store-x64.appx" | Select-Object -First 1
$scratch = Join-Path ([System.IO.Path]::GetTempPath()) "store-package-check"
New-Item -ItemType Directory -Force $scratch | Out-Null
$copy = Join-Path $scratch $x64.Name
Copy-Item $x64.FullName $copy -Force

$cert = New-SelfSignedCertificate -Type Custom -Subject $expectedPublisher -KeyUsage DigitalSignature `
  -FriendlyName "Vaulted Money Store package check" -CertStoreLocation "Cert:\CurrentUser\My" `
  -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
$certFile = Join-Path $scratch "check.cer"
Export-Certificate -Cert $cert -FilePath $certFile | Out-Null
Import-Certificate -FilePath $certFile -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null

$signtool = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin\*\x64\signtool.exe" |
  Sort-Object FullName | Select-Object -Last 1
if (-not $signtool) { throw "signtool.exe not found" }
& $signtool.FullName sign /fd SHA256 /sha1 $cert.Thumbprint /s My $copy | Out-Host
if ($LASTEXITCODE -ne 0) { throw "Signing the test copy failed" }

Add-AppxPackage -Path $copy
try {
  $installed = Get-AppxPackage $expectedName
  if ($installed.PackageFamilyName -ne $expectedFamily) {
    throw "Package family is '$($installed.PackageFamilyName)', expected '$expectedFamily'. Update mcp/server.mjs and plugins/vaulted-money/server.mjs."
  }
  "Installs OK as $($installed.PackageFamilyName)"

  # Start it as Windows would from the Start menu, and wait for the settings
  # file in the package's private AppData copy (the MCP server looks there).
  $roaming = Join-Path $env:LOCALAPPDATA "Packages\$expectedFamily\LocalCache\Roaming"
  # From 2.3.3 the data folder is "Vaulted Money" (see electron/appName.ts).
  $configs = @(Join-Path $roaming "Vaulted Money\api-config.json")
  Start-Process "shell:AppsFolder\$expectedFamily!VaultedMoney"
  $started = $false
  foreach ($second in 1..90) {
    Start-Sleep 1
    if ($configs | Where-Object { Test-Path $_ }) { $started = $true; break }
  }
  if (-not $started) { throw "The installed Store app did not start: no api-config.json in its package folder after 90 seconds" }
  "Starts OK and keeps its settings in the package folder (about $second seconds): $(($configs | Where-Object { Test-Path $_ }) -join ', ')"
} finally {
  Get-Process | Where-Object ProcessName -eq "Vaulted Money" | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep 2
  Get-AppxPackage $expectedName | Remove-AppxPackage
  Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)" -ErrorAction SilentlyContinue
  Get-ChildItem Cert:\LocalMachine\TrustedPeople | Where-Object Thumbprint -eq $cert.Thumbprint | Remove-Item
}
