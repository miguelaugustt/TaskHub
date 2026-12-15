# Gera favicon e ícones de desktop a partir da geometria da marca TaskHub.
# Uso: powershell -ExecutionPolicy Bypass -File site/scripts/generate-brand-assets.ps1
Add-Type -AssemblyName System.Drawing

$repoRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path))
$publicDir = Join-Path $repoRoot "site\public"
$windowsBuildDir = Join-Path $repoRoot "windows\build"
$iconBg = [System.Drawing.ColorTranslator]::FromHtml("#4355ED")
$paper = [System.Drawing.ColorTranslator]::FromHtml("#FFFFFF")
$fold = [System.Drawing.ColorTranslator]::FromHtml("#B6CCFF")

function New-LogoBitmap([int]$size, [bool]$foregroundOnly = $false) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bmp)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.Clear([System.Drawing.Color]::Transparent)
  $graphics.ScaleTransform($size / 64.0, $size / 64.0)

  if (-not $foregroundOnly) {
    $bg = New-Object System.Drawing.Drawing2D.GraphicsPath
    $bg.AddArc(0, 0, 34, 34, 180, 90)
    $bg.AddArc(30, 0, 34, 34, 270, 90)
    $bg.AddArc(30, 30, 34, 34, 0, 90)
    $bg.AddArc(0, 30, 34, 34, 90, 90)
    $bg.CloseFigure()
    $bgBrush = New-Object System.Drawing.SolidBrush($iconBg)
    $graphics.FillPath($bgBrush, $bg)
  }

  $paperBrush = New-Object System.Drawing.SolidBrush($paper)
  $foldBrush = New-Object System.Drawing.SolidBrush($fold)
  function Draw-Facet($brush, [int[]]$points) {
    $vertices = for ($i = 0; $i -lt $points.Count; $i += 2) {
      [System.Drawing.PointF]::new($points[$i], $points[$i+1])
    }
    $graphics.FillPolygon($brush, [System.Drawing.PointF[]]$vertices)
  }
  Draw-Facet $foldBrush @(8,30,22,30,34,47,20,47)
  Draw-Facet $paperBrush @(20,47,42,16,56,16,34,47)
  Draw-Facet $paperBrush @(14,23,19,16,35,16,30,23)

  $graphics.Dispose()
  if (-not $foregroundOnly) { $bg.Dispose(); $bgBrush.Dispose() }
  $paperBrush.Dispose()
  $foldBrush.Dispose()
  return $bmp
}

function Save-Png([int]$size, [string]$path) {
  $bmp = New-LogoBitmap $size
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

foreach ($size in @(16, 32, 64, 192, 512)) {
  Save-Png $size (Join-Path $publicDir "favicon-$size.png")
}
Save-Png 512 (Join-Path $windowsBuildDir "icon.png")
$foreground = New-LogoBitmap 512 $true
$foreground.Save((Join-Path $publicDir "taskhub-mark-foreground-512.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$foreground.Dispose()

# Windows aceita imagem PNG de 256px dentro do contêiner ICO.
$pngPath = Join-Path $windowsBuildDir "icon-256-temp.png"
Save-Png 256 $pngPath
$pngBytes = [System.IO.File]::ReadAllBytes($pngPath)
$icoPath = Join-Path $windowsBuildDir "icon.ico"
$stream = [System.IO.File]::Open($icoPath, [System.IO.FileMode]::Create)
$writer = New-Object System.IO.BinaryWriter($stream)
$writer.Write([UInt16]0); $writer.Write([UInt16]1); $writer.Write([UInt16]1)
$writer.Write([Byte]0); $writer.Write([Byte]0); $writer.Write([Byte]0); $writer.Write([Byte]0)
$writer.Write([UInt16]1); $writer.Write([UInt16]32); $writer.Write([UInt32]$pngBytes.Length); $writer.Write([UInt32]22)
$writer.Write($pngBytes)
$writer.Dispose(); $stream.Dispose()
Remove-Item -LiteralPath $pngPath

Write-Host "Marca TaskHub aplicada aos favicons e ícones Windows."
