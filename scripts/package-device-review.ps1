param([Parameter(Mandatory)][string]$WindowsPackage,[Parameter(Mandatory)][string]$Destination,[string]$PrivateOrigin='')
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$win=(Resolve-Path $WindowsPackage).Path
$root=Split-Path $PSScriptRoot
$zip=[IO.Path]::GetFullPath($Destination)
if(Test-Path -LiteralPath $zip){throw 'Destination exists'}
if($PrivateOrigin -and $PrivateOrigin -notmatch '^https://[a-z0-9-]+(\.[a-z0-9-]+)+$'){throw 'Expected one HTTPS origin'}
$stage=New-Item -Type Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString()))
$before=$env:VITE_DEVICE_REVIEW_ORIGIN
Push-Location "$root/wor12d/alpha07-review-candidate-01"
try{
 $env:VITE_DEVICE_REVIEW_ORIGIN=if($PrivateOrigin){$PrivateOrigin}else{$null}
 if(!$PrivateOrigin){node ../lexicon/check-general-candidates.mjs}
 node ../arch-01/node_modules/vite/bin/vite.js build --mode device-review --config device-review/vite.mjs
 node device-review/package.mjs "$win/dist/models/candidate-research-l1-v3.glb"
 Copy-Item device-dist "$stage/app" -Recurse
 Copy-Item device-review/access-worker.mjs,"$root/WOR12D.md" $stage
 $config=Get-Content device-review/wrangler.toml.example -Raw
 if($PrivateOrigin){
   $config=$config.Replace('https://device-review.invalid',$PrivateOrigin)
 }
 [IO.File]::WriteAllText("$stage/wrangler.toml.example",$config)
 if(!$PrivateOrigin){
   Copy-Item device-review/server.mjs,device-review/START.cmd,device-review/launch.ps1 $stage
   Copy-Item "$win/runtime" "$stage/runtime" -Recurse
 }
 git rev-parse HEAD | Set-Content "$stage/COMMIT.txt" -Encoding ascii
 Compress-Archive "$stage/*" $zip
}finally{
 $env:VITE_DEVICE_REVIEW_ORIGIN=$before
 Pop-Location
}
