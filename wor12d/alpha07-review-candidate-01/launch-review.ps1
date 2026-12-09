$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$exe = Join-Path $root 'runtime\node.exe'
$base = 'http://127.0.0.1:18771/wor12d-alpha07-review/'
$commit = (Get-Content -LiteralPath (Join-Path $root 'COMMIT.txt') -Raw).Trim()
function Test-Ready {
  $web = New-Object Net.WebClient
  try {
    $web.Proxy = $null
    return ($web.DownloadString($base + 'build.txt').Trim() -eq $commit)
  } catch { return $false } finally { $web.Dispose() }
}
if (!(Test-Ready)) {
  $log = Join-Path $env:TEMP ('wor12d-review-' + [guid]::NewGuid() + '.log')
  $p = Start-Process -FilePath $exe -ArgumentList 'start-server.mjs' -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardError $log
  for ($i=0; $i -lt 60; $i++) {
    if (Test-Ready) { break }
    if ($p.HasExited) { break }
    Start-Sleep -Milliseconds 200
  }
  if (!(Test-Ready)) { throw ("Review server did not become ready. " + (Get-Content $log -Raw)) }
}
if ($env:WOR12D_CHECK_ONLY -ne '1') { Start-Process ($base + 'manual.html') }
Write-Output ($base + 'manual.html')
