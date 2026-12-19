Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$sourcePath = Join-Path $root 'public/icons/cinema-512.png'
$source = [System.Drawing.Image]::FromFile($sourcePath)

function New-ResizedBitmap {
  param(
    [int]$Width,
    [int]$Height,
    [System.Drawing.Color]$Background,
    [int]$Padding = 0
  )

  $bitmap = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.Clear($Background)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $availableWidth = [Math]::Max(1, $Width - ($Padding * 2))
  $availableHeight = [Math]::Max(1, $Height - ($Padding * 2))
  $scale = [Math]::Min($availableWidth / $source.Width, $availableHeight / $source.Height)
  $drawWidth = [int]($source.Width * $scale)
  $drawHeight = [int]($source.Height * $scale)
  $x = [int](($Width - $drawWidth) / 2)
  $y = [int](($Height - $drawHeight) / 2)

  $graphics.DrawImage($source, $x, $y, $drawWidth, $drawHeight)
  $graphics.Dispose()
  return $bitmap
}

function Save-Png {
  param([System.Drawing.Bitmap]$Bitmap, [string]$Path)

  $directory = Split-Path -Parent $Path
  if (-not (Test-Path $directory)) {
    New-Item -ItemType Directory -Path $directory -Force | Out-Null
  }
  $Bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $Bitmap.Dispose()
}

function Save-Ico {
  param([string]$Path)

  $sizes = @(16, 32, 48, 64, 128, 256)
  $images = @()
  foreach ($size in $sizes) {
    $bitmap = New-ResizedBitmap -Width $size -Height $size -Background ([System.Drawing.Color]::Transparent)
    $stream = New-Object System.IO.MemoryStream
    $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
    $images += ,($size, $stream.ToArray())
    $stream.Dispose()
  }

  $output = New-Object System.IO.MemoryStream
  $writer = New-Object System.IO.BinaryWriter($output)
  $writer.Write([UInt16]0)
  $writer.Write([UInt16]1)
  $writer.Write([UInt16]$images.Count)

  $offset = 6 + (16 * $images.Count)
  foreach ($image in $images) {
    $size = [int]$image[0]
    $bytes = [byte[]]$image[1]
    $writer.Write([byte]$(if ($size -eq 256) { 0 } else { $size }))
    $writer.Write([byte]$(if ($size -eq 256) { 0 } else { $size }))
    $writer.Write([byte]0)
    $writer.Write([byte]0)
    $writer.Write([UInt16]1)
    $writer.Write([UInt16]32)
    $writer.Write([UInt32]$bytes.Length)
    $writer.Write([UInt32]$offset)
    $offset += $bytes.Length
  }
  foreach ($image in $images) {
    $writer.Write([byte[]]$image[1])
  }
  $writer.Flush()

  $directory = Split-Path -Parent $Path
  if (-not (Test-Path $directory)) {
    New-Item -ItemType Directory -Path $directory -Force | Out-Null
  }
  [System.IO.File]::WriteAllBytes($Path, $output.ToArray())
  $output.Dispose()
}

$launcherSizes = @{
  'mipmap-mdpi' = 48
  'mipmap-hdpi' = 72
  'mipmap-xhdpi' = 96
  'mipmap-xxhdpi' = 144
  'mipmap-xxxhdpi' = 192
}
foreach ($folder in $launcherSizes.Keys) {
  $size = $launcherSizes[$folder]
  $target = Join-Path $root "android/app/src/main/res/$folder"
  Save-Png (New-ResizedBitmap -Width $size -Height $size -Background ([System.Drawing.Color]::Transparent)) (Join-Path $target 'ic_launcher.png')
  Save-Png (New-ResizedBitmap -Width $size -Height $size -Background ([System.Drawing.Color]::Transparent)) (Join-Path $target 'ic_launcher_round.png')
}

$foregroundSizes = @{
  'mipmap-mdpi' = 108
  'mipmap-hdpi' = 162
  'mipmap-xhdpi' = 216
  'mipmap-xxhdpi' = 324
  'mipmap-xxxhdpi' = 432
}
foreach ($folder in $foregroundSizes.Keys) {
  $size = $foregroundSizes[$folder]
  $padding = [int]($size * 0.18)
  $target = Join-Path $root "android/app/src/main/res/$folder"
  Save-Png (New-ResizedBitmap -Width $size -Height $size -Background ([System.Drawing.Color]::Transparent) -Padding $padding) (Join-Path $target 'ic_launcher_foreground.png')
}

$dark = [System.Drawing.Color]::FromArgb(255, 8, 8, 10)
$banner = New-ResizedBitmap -Width 320 -Height 180 -Background $dark -Padding 24
Save-Png $banner (Join-Path $root 'android/app/src/main/res/drawable-xhdpi/ic_banner.png')

$splashFolders = @(
  'drawable',
  'drawable-port-mdpi',
  'drawable-port-hdpi',
  'drawable-port-xhdpi',
  'drawable-port-xxhdpi',
  'drawable-port-xxxhdpi',
  'drawable-land-mdpi',
  'drawable-land-hdpi',
  'drawable-land-xhdpi',
  'drawable-land-xxhdpi',
  'drawable-land-xxxhdpi'
)
foreach ($folder in $splashFolders) {
  $size = 512
  $splash = New-ResizedBitmap -Width $size -Height $size -Background $dark -Padding 168
  Save-Png $splash (Join-Path $root "android/app/src/main/res/$folder/splash.png")
}

Save-Ico (Join-Path $root 'assets-desktop/icon.ico')

$source.Dispose()
Write-Host 'Native icons generated.'
