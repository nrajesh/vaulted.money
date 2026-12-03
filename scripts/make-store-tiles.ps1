# Makes the Microsoft Store tile images that electron-builder packs into the
# Store package (it reads them from build/appx/). They are generated from the
# app icon on every Store build, so they are not committed (build/appx/ is
# gitignored). Windows only: it uses System.Drawing from Windows PowerShell.
#
#   powershell -NoProfile -File scripts/make-store-tiles.ps1
param(
  [string]$Source = "assets/brand/mac-icon.png",
  [string]$OutDir = "build/appx"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

# mac-icon.png is 1024x1024 with a drop shadow around the rounded square.
# The rounded square itself runs from pixel 100 to 923 on both axes.
$crop = New-Object System.Drawing.Rectangle 100, 100, 824, 824
# The icon's navy, used to fill the wide tiles around the square icon.
$background = [System.Drawing.Color]::FromArgb(255, 23, 50, 91)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$icon = [System.Drawing.Image]::FromFile((Resolve-Path $Source))

function Save-Tile([string]$Name, [int]$Width, [int]$Height, [bool]$Fill) {
  $bitmap = New-Object System.Drawing.Bitmap $Width, $Height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.Clear($(if ($Fill) { $background } else { [System.Drawing.Color]::Transparent }))
  # Square tiles: the icon fills the tile. Wide tiles: a square icon, 80% of
  # the height, centred on navy.
  $side = if ($Width -eq $Height) { $Width } else { [int]($Height * 0.8) }
  $x = [int](($Width - $side) / 2)
  $y = [int](($Height - $side) / 2)
  $target = New-Object System.Drawing.Rectangle $x, $y, $side, $side
  $graphics.DrawImage($icon, $target, $crop, [System.Drawing.GraphicsUnit]::Pixel)
  $bitmap.Save((Join-Path $OutDir $Name), [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose()
  $bitmap.Dispose()
}

# name, width and height at 100% scale, whether to fill with navy
$tiles = @(
  @("StoreLogo", 50, 50, $false),
  @("Square44x44Logo", 44, 44, $false),
  @("SmallTile", 71, 71, $false),
  @("Square150x150Logo", 150, 150, $false),
  @("LargeTile", 310, 310, $false),
  @("Wide310x150Logo", 310, 150, $true),
  @("SplashScreen", 620, 300, $true)
)

foreach ($tile in $tiles) {
  foreach ($scale in 100, 200) {
    $width = [int]($tile[1] * $scale / 100)
    $height = [int]($tile[2] * $scale / 100)
    Save-Tile "$($tile[0]).scale-$scale.png" $width $height $tile[3]
  }
}

$icon.Dispose()
Get-ChildItem $OutDir | ForEach-Object { "$($_.Name)" }
