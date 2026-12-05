# Independent Git ref backup and restore drill; no changes to the working clone.
param([string]$Destination=(Join-Path $HOME "WOR12D-backups"))
$ErrorActionPreference="Stop"
function Git-Checked { & git @args; if($LASTEXITCODE -ne 0){throw "git failed: $LASTEXITCODE"} }
$stamp=(Get-Date).ToString("yyyyMMdd-HHmmss")+"-"+[guid]::NewGuid().ToString("N").Substring(0,8)
$dir=Join-Path $Destination $stamp
New-Item -ItemType Directory -Path $dir | Out-Null
$mirror=Join-Path $dir "mirror.git"
$bundle=Join-Path $dir "vocab990.bundle"
$restored=Join-Path $dir "restore.git"
Git-Checked clone --mirror https://github.com/sowhatareyoudoing/vocab990.git $mirror
Git-Checked -C $mirror fsck --full
Git-Checked -C $mirror bundle create $bundle --all
Git-Checked -C $mirror bundle verify $bundle
Git-Checked clone --mirror $bundle $restored
Git-Checked -C $restored fsck --full
$before=@(Git-Checked -C $mirror for-each-ref '--format=%(refname) %(objectname)' refs/heads refs/tags | Sort-Object)
$after=@(Git-Checked -C $restored for-each-ref '--format=%(refname) %(objectname)' refs/heads refs/tags | Sort-Object)
if(Compare-Object $before $after){throw "Restored refs differ"}
$head=Git-Checked -C $restored rev-parse refs/heads/integration/wor12d-vertical-slice
$hash=(Get-FileHash -Algorithm SHA256 $bundle).Hash
$report=[ordered]@{result="PASS";branch="integration/wor12d-vertical-slice";restoredHead=$head;headsAndTags=$before.Count;bundleSha256=$hash;note="Git refs only; PR comments/CI artifacts/uncommitted local files not included"}
$report | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $dir "result.json")
$report | ConvertTo-Json
Write-Host "Keep the bundle and result in separate private backup storage. Do not publish the bundle."
