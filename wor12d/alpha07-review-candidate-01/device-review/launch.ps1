$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$url='http://127.0.0.1:18772/'
$web=New-Object Net.WebClient
$web.Proxy=$null
$sha=[Security.Cryptography.SHA256]::Create()
$expected=[BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes("$root/app/sw.js")))
function Ready { try {return ([BitConverter]::ToString($sha.ComputeHash($web.DownloadData($url+'sw.js'))) -eq $expected)} catch {return $false} }
if(!(Ready)){
 $p=Start-Process "$root/runtime/node.exe" -ArgumentList 'server.mjs' -WorkingDirectory $root -WindowStyle Hidden -PassThru
 for($i=0;$i -lt 50;$i++){if(Ready){break};if($p.HasExited){break};Start-Sleep -Milliseconds 200}
 if(!(Ready)){throw 'WOR12D review origin is unavailable.'}
}
$entry=$url+'manual.html?deck=beta'
if($env:WOR12D_CHECK_ONLY -ne '1'){Start-Process $entry}
Write-Output $entry
