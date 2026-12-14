# Gera favicon e ícones de desktop a partir da geometria da marca TaskHub.
# Uso: powershell -ExecutionPolicy Bypass -File site/scripts/generate-brand-assets.ps1
Add-Type -AssemblyName System.Drawing

$repoRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path))
$publicDir = Join-Path $repoRoot "site\public"
$windowsBuildDir = Join-Path $repoRoot "windows\build"
$iconBg = [System.Drawing.ColorTranslator]::FromHtml("#315B48")
$paper = [System.Drawing.ColorTranslator]::FromHtml("#FFFEFA")
$terracotta = [System.Drawing.ColorTranslator]::FromHtml("#BD6249")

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

  $linePen = New-Object System.Drawing.Pen($paper, 3.5)
  $linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $graphics.DrawLine($linePen, 19, 18, 27, 26)
  $graphics.DrawLine($linePen, 45, 18, 37, 26)
  $graphics.DrawLine($linePen, 45, 46, 37, 38)

  $paperBrush = New-Object System.Drawing.SolidBrush($paper)
  foreach ($point in @(@(10, 10), @(44, 10), @(44, 44))) {
    $graphics.FillEllipse($paperBrush, $point[0], $point[1], 10, 10)
  }
  $accentBrush = New-Object System.Drawing.SolidBrush($terracotta)
  $graphics.FillEllipse($accentBrush, 22, 22, 20, 20)
  $checkPen = New-Object System.Drawing.Pen($paper, 3.5)
  $checkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $checkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $graphics.DrawLine($checkPen, 27.5, 32.5, 30.8, 35.8)
  $graphics.DrawLine($checkPen, 30.8, 35.8, 37.1, 28.4)

  $graphics.Dispose()
  if (-not $foregroundOnly) { $bg.Dispose(); $bgBrush.Dispose() }
  $linePen.Dispose(); $paperBrush.Dispose(); $accentBrush.Dispose(); $checkPen.Dispose()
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
