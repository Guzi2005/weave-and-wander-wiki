param(
  [Parameter(Mandatory=$true)][string]$BookId,
  [Parameter(Mandatory=$true)][string]$PdfPath,
  [string]$Lang = 'zh-Hans-CN',
  [int]$StartPage = 1,
  [int]$EndPage = 0,
  [int]$ScaleTo = 1400
)

$ErrorActionPreference = 'Stop'
$PopplerBin = 'C:\Users\16152\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\poppler\Library\bin'
$Pdftoppm = Join-Path $PopplerBin 'pdftoppm.exe'
$Pdfinfo = Join-Path $PopplerBin 'pdfinfo.exe'

$infoOut = & $Pdfinfo $PdfPath 2>&1 | Out-String
if ($infoOut -match 'Pages:\s+(\d+)') { $totalPages = [int]$Matches[1] } else { throw "Cannot read page count for $PdfPath" }
if ($EndPage -le 0 -or $EndPage -gt $totalPages) { $EndPage = $totalPages }

$outDir = Join-Path (Get-Location) ".local-development/book-ocr/$BookId"
[IO.Directory]::CreateDirectory($outDir) | Out-Null

# 1. Batch-render any missing pages via pdftoppm (fast!)
$missing = @()
for ($i = $StartPage; $i -le $EndPage; $i++) {
  $jpg = Join-Path $outDir ("{0}.jpg" -f $i)
  if (!(Test-Path $jpg)) { $missing += $i }
}
if ($missing.Count -gt 0) {
  $tmpPrefix = Join-Path $outDir '_render'
  & $Pdftoppm -q -f $StartPage -l $EndPage -scale-to $ScaleTo -jpeg $PdfPath $tmpPrefix
  Get-ChildItem -Path $outDir -Filter '_render-*.jpg' | ForEach-Object {
    if ($_.BaseName -match '_render-0*(\d+)$') {
      $pnum = [int]$Matches[1]
      $target = Join-Path $outDir ("{0}.jpg" -f $pnum)
      if (!(Test-Path $target)) { Move-Item $_.FullName $target } else { Remove-Item $_.FullName -Force }
    }
  }
}

# 2. Run WinRT OCR on any page missing its JSON
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() |
  Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } |
  Select-Object -First 1
function AwaitOp($op, $type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait()
  $task.Result
}

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Lang))
if ($null -eq $engine) { throw "WinRT OCR language unavailable: $Lang" }

$done = 0
for ($i = $StartPage; $i -le $EndPage; $i++) {
  $jpg = Join-Path $outDir ("{0}.jpg" -f $i)
  $jsonPath = Join-Path $outDir ("{0}.json" -f $i)
  if (!(Test-Path $jpg)) { continue }
  if (Test-Path $jsonPath) { $done++; continue }

  $f = AwaitOp ([Windows.Storage.StorageFile]::GetFileFromPathAsync($jpg)) ([Windows.Storage.StorageFile])
  $stream = AwaitOp ($f.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
  $decoder = AwaitOp ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bmp = AwaitOp ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $ocr = AwaitOp ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])

  $words = @()
  $lines = @()
  foreach ($line in $ocr.Lines) {
    $lines += $line.Text
    foreach ($w in $line.Words) {
      $r = $w.BoundingRect
      $words += ("{0}|{1}|{2}|{3}|{4}" -f $w.Text, [Math]::Round($r.X,1), [Math]::Round($r.Y,1), [Math]::Round($r.Width,1), [Math]::Round($r.Height,1))
    }
  }
  $payload = @{
    page = $i
    width = $bmp.PixelWidth
    height = $bmp.PixelHeight
    lines = $lines
    words = $words
  } | ConvertTo-Json -Compress
  [IO.File]::WriteAllText($jsonPath, $payload, [System.Text.UTF8Encoding]::new($false))
  $bmp.Dispose()
  $stream.Dispose()
  $done++
}

Write-Output ("OCR_DONE {0} lang={1} pages={2}/{3}" -f $BookId, $Lang, $done, $totalPages)
