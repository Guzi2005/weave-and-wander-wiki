param([Parameter(Mandatory)][string]$Cache, [int]$Workers=10)
$ErrorActionPreference='Stop'
$queue=New-TemporaryFile
try {
    python (Join-Path $PSScriptRoot 'import-ich-photos.py') --cache $Cache --queue $queue.FullName
    if ($LASTEXITCODE) { throw 'Could not read UNESCO project pages.' }
    $destination=Join-Path $PSScriptRoot '../public/assets/ich-photos/images'
    $jobs=(Get-Content -Raw $queue.FullName | ConvertFrom-Json -AsHashtable).GetEnumerator()
    $failed=@($jobs | ForEach-Object -ThrottleLimit $Workers -Parallel {
        $id=$_.Key
        $url=$_.Value
        $file=Join-Path $using:destination ($id+'.webp')
        if (Test-Path -LiteralPath $file) { return }
        for ($try=1; $try -le 4; $try++) {
            try {
                $response=Invoke-WebRequest -Uri $url -TimeoutSec 40 -ErrorAction Stop
                $bytes=$response.Content
                if ($bytes -isnot [byte[]] -or $bytes.Length -lt 16 -or
                    [Text.Encoding]::ASCII.GetString($bytes,8,4) -ne 'WEBP') { throw 'Invalid WebP response' }
                [IO.File]::WriteAllBytes($file+'.part',$bytes)
                [IO.File]::Move($file+'.part',$file,$true)
                return
            } catch {
                if ($try -eq 4) { $id } else { Start-Sleep -Seconds $try }
            }
        }
    })
    if ($failed.Count) { throw ('Failed photo IDs: '+($failed -join ', ')) }
} finally { Remove-Item -LiteralPath $queue.FullName }
