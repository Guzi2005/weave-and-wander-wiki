param($key)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$m=[System.WindowsRuntimeSystemExtensions].GetMethods()|where {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'}|select -first 1
function Await($op,$type){$t=$m.MakeGenericMethod($type).Invoke($null,@($op));$t.Wait();$t.Result}
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('zh-Hans-CN'))
$dir=Join-Path (Get-Location) ".local-development/book-ocr/$key"
[IO.Directory]::CreateDirectory($dir)|out-null
$pdf=(ls "D:/Zotero Files/Zotero/storage/$key/*.pdf").FullName
$n=if($key -eq 'LS4ZNYKB'){210}else{123}
for($i=1;$i -le $n;$i++){
$base="$dir/$i"
if((Test-Path "$base.json") -and (Get-Content "$base.json" -Raw).Contains('"words"')){continue}
if(!(Test-Path "$base.jpg")){pdftoppm -q -f $i -l $i -scale-to 1550 -singlefile -jpeg $pdf $base}
$f=Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync("$base.jpg".Replace('/','\'))) ([Windows.Storage.StorageFile])
$stream=Await ($f.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
$d=Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$b=Await ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$r=Await ($engine.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult])
[IO.File]::WriteAllText("$base.json",(@{page=$i;words=@(foreach($line in $r.Lines){foreach($word in $line.Words){$rect=$word.BoundingRect;@($word.Text,$rect.X,$rect.Y,$rect.Width,$rect.Height) -join '|' }});lines=@($r.Lines|% {$_.Text})}|ConvertTo-Json -Compress))
$b.Dispose();$stream.Dispose()
}
