$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$url='http://127.0.0.1:18772/'
function StreamHash([IO.Stream]$stream) {
 $sha=[Security.Cryptography.SHA256]::Create()
 try {return [BitConverter]::ToString($sha.ComputeHash($stream))} finally {$sha.Dispose()}
}
function FileHash([string]$path) {
 $stream=[IO.File]::OpenRead($path)
 try {return StreamHash $stream} finally {$stream.Dispose()}
}
$expected=FileHash "$root/app/sw.js"
function RunningBuild {
 try {
  $request=[Net.WebRequest]::Create($url+'sw.js')
  $request.Proxy=$null
  $request.Timeout=1500
  $request.ReadWriteTimeout=1500
  $request.AllowAutoRedirect=$false
  $response=$request.GetResponse()
  try {
   if([int]$response.StatusCode -ne 200 -or $response.ContentLength -gt 1048576){return $null}
   $stream=$response.GetResponseStream()
   $bytes=New-Object IO.MemoryStream
   $timer=[Diagnostics.Stopwatch]::StartNew()
   try {
    $buffer=New-Object byte[] 8192
    while(($received=$stream.Read($buffer,0,$buffer.Length)) -gt 0){
     if($bytes.Length+$received -gt 1048576 -or $timer.ElapsedMilliseconds -gt 3000){return $null}
     $bytes.Write($buffer,0,$received)
    }
    $bytes.Position=0
    return StreamHash $bytes
   } finally {$bytes.Dispose();$stream.Dispose()}
  } finally {$response.Dispose()}
 } catch {return $null}
}
function StopPreviousPackage([string]$servedBuild) {
 try {
  $owners=@(Get-NetTCPConnection -LocalAddress '127.0.0.1' -LocalPort 18772 -State Listen -ErrorAction Stop)
  if($owners.Count -ne 1){return $false}
  $ownerId=$owners[0].OwningProcess
  $process=Get-Process -Id $ownerId
  $null=$process.Handle
  $details=Get-CimInstance Win32_Process -Filter "ProcessId = $ownerId"
  $node=$details.ExecutablePath
  if(!$node -or $node -ne $process.Path -or (Split-Path $node -Leaf) -ne 'node.exe'){return $false}
  if($details.CommandLine -notmatch ('^"?'+[regex]::Escape($node)+'"?\s+server\.mjs\s*$')){return $false}
  $runtime=Split-Path $node -Parent
  if((Split-Path $runtime -Leaf) -ne 'runtime'){return $false}
  $package=Split-Path $runtime -Parent
  if((Get-Content -LiteralPath "$package/COMMIT.txt" -Raw).Trim() -notmatch '^[0-9a-f]{40}$'){return $false}
  if((FileHash "$package/server.mjs") -ne (FileHash "$root/server.mjs")){return $false}
  if((FileHash $node) -ne (FileHash "$root/runtime/node.exe")){return $false}
  if((FileHash "$package/app/sw.js") -ne $servedBuild -or (RunningBuild) -ne $servedBuild){return $false}
  $process.Kill()
  return $process.WaitForExit(2000)
 } catch {return $false}
}
$running=RunningBuild
if($running -ne $expected){
 if($running -and !(StopPreviousPackage $running)){throw 'This port is in use by a service the WOR12D launcher could not identify.'}
 $p=Start-Process "$root/runtime/node.exe" -ArgumentList 'server.mjs' -WorkingDirectory $root -WindowStyle Hidden -PassThru
 for($i=0;$i -lt 50;$i++){if((RunningBuild) -eq $expected){break};if($p.HasExited){break};Start-Sleep -Milliseconds 200}
 if((RunningBuild) -ne $expected){throw 'WOR12D review origin is unavailable.'}
}
$entry=$url+'manual.html?deck=beta'
if($env:WOR12D_CHECK_ONLY -ne '1'){Start-Process $entry}
Write-Output $entry
