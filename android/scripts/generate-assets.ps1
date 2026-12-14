#requires -Version 5
# Gera ícones e splash screens Android do TaskHub a partir do logo do site.
# Uso: powershell -ExecutionPolicy Bypass -File android/scripts/generate-assets.ps1
Add-Type -AssemblyName System.Drawing

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$androidRoot = Split-Path -Parent $scriptDir
$repoRoot = Split-Path -Parent $androidRoot
$res = Join-Path $androidRoot "app\src\main\res"
$source = Join-Path $repoRoot "site\public\favicon-512.png"
$foregroundSource = Join-Path $repoRoot "site\public\taskhub-mark-foreground-512.png"

if (-not (Test-Path $source)) {
  throw "Logo não encontrado em $source"
}
if (-not (Test-Path $foregroundSource)) {
  throw "Logo adaptativo não encontrado em $foregroundSource. Rode npm run brand:assets primeiro."
}

$paper = [System.Drawing.ColorTranslator]::FromHtml("#F6F5EF")
$charcoal = [System.Drawing.ColorTranslator]::FromHtml("#171C18")

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  return @{ Bitmap = $bmp; Graphics = $g }
}

function Save-Icon([System.Drawing.Image]$img, [string]$dest, [int]$size, [bool]$round = $false) {
  $c = New-Canvas $size $size
  $g = $c.Graphics
  $bmp = $c.Bitmap
  if ($round) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse(0, 0, $size, $size)
    $g.SetClip($path)
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.DrawImage($img, 0, 0, $size, $size)
    $path.Dispose()
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.DrawImage($img, 0, 0, $size, $size)
  }
  $dir = Split-Path -Parent $dest
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

function Save-Foreground([System.Drawing.Image]$img, [string]$dest, [int]$size) {
  # Canvas adaptativo com logo a ~62% (zona segura) e fundo transparente
  $c = New-Canvas $size $size
  $g = $c.Graphics
  $bmp = $c.Bitmap
  $g.Clear([System.Drawing.Color]::Transparent)
  $inner = [int]($size * 0.62)
  $offset = [int](($size - $inner) / 2)
  $g.DrawImage($img, $offset, $offset, $inner, $inner)
  $dir = Split-Path -Parent $dest
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

function Save-Splash([System.Drawing.Image]$img, [string]$dest, [int]$w, [int]$h, [System.Drawing.Color]$bg) {
  $c = New-Canvas $w $h
  $g = $c.Graphics
  $bmp = $c.Bitmap
  $g.Clear($bg)
  $logo = [int]([Math]::Min($w, $h) * 0.26)
  $x = [int](($w - $logo) / 2)
  $y = [int](($h - $logo) / 2)
  $g.DrawImage($img, $x, $y, $logo, $logo)
  $dir = Split-Path -Parent $dest
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

$src = [System.Drawing.Image]::FromFile($source)
$fgSrc = [System.Drawing.Image]::FromFile($foregroundSource)

# ---- Ícones de launcher (por densidade) ----
$density = @{ "mdpi" = 48; "hdpi" = 72; "xhdpi" = 96; "xxhdpi" = 144; "xxxhdpi" = 192 }
foreach ($k in $density.Keys) {
  $size = $density[$k]
  Save-Icon $src (Join-Path $res "mipmap-$k\ic_launcher.png") $size $false
  Save-Icon $src (Join-Path $res "mipmap-$k\ic_launcher_round.png") $size $true
}

# ---- Foreground adaptativo (108dp) ----
$fg = @{ "mdpi" = 108; "hdpi" = 162; "xhdpi" = 216; "xxhdpi" = 324; "xxxhdpi" = 432 }
foreach ($k in $fg.Keys) {
  Save-Foreground $fgSrc (Join-Path $res "mipmap-$k\ic_launcher_foreground.png") $fg[$k]
}

# ---- Splash screens (mesmas dimensões do template) ----
$splashes = @(
  @{ d = "drawable"; w = 480; h = 320 },
  @{ d = "drawable-land-mdpi"; w = 480; h = 320 },
  @{ d = "drawable-land-hdpi"; w = 800; h = 480 },
  @{ d = "drawable-land-xhdpi"; w = 1280; h = 720 },
  @{ d = "drawable-land-xxhdpi"; w = 1600; h = 960 },
  @{ d = "drawable-land-xxxhdpi"; w = 1920; h = 1280 },
  @{ d = "drawable-port-mdpi"; w = 320; h = 480 },
  @{ d = "drawable-port-hdpi"; w = 480; h = 800 },
  @{ d = "drawable-port-xhdpi"; w = 720; h = 1280 },
  @{ d = "drawable-port-xxhdpi"; w = 960; h = 1600 },
  @{ d = "drawable-port-xxxhdpi"; w = 1280; h = 1920 }
)
foreach ($s in $splashes) {
  Save-Splash $src (Join-Path $res "$($s.d)\splash.png") $s.w $s.h $paper
}

# Variante escura (Carvão) para o splash padrão
Save-Splash $src (Join-Path $res "drawable-night\splash.png") 480 320 $charcoal

$src.Dispose(); $fgSrc.Dispose()
Write-Host "Assets Android gerados com sucesso em $res"
